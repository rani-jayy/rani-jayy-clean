import { Router } from "express";
import { db } from "@workspace/db";
import { ordersTable, restaurantsTable, driversTable, orderEventsTable } from "@workspace/db";
import { eq, desc, and } from "drizzle-orm";
import { sseClients } from "../lib/sse";
import { CreateOrderBody, UpdateOrderStatusBody, AssignDriverBody, ListOrdersQueryParams } from "@workspace/api-zod";
import { nanoid } from "nanoid";

const router = Router();

function generateOrderId(): string {
  return "RJ" + nanoid(6).toUpperCase();
}

async function logEvent(orderId: string, event: string, note?: string) {
  try {
    await db.insert(orderEventsTable).values({ orderId, event, note: note ?? null });
  } catch {
  }
}

const orderSelectFields = {
  id: ordersTable.id,
  orderId: ordersTable.orderId,
  restaurantId: ordersTable.restaurantId,
  driverId: ordersTable.driverId,
  customerName: ordersTable.customerName,
  customerPhone: ordersTable.customerPhone,
  deliveryAddress: ordersTable.deliveryAddress,
  status: ordersTable.status,
  notes: ordersTable.notes,
  createdAt: ordersTable.createdAt,
  updatedAt: ordersTable.updatedAt,
  restaurant: {
    id: restaurantsTable.id,
    name: restaurantsTable.name,
    address: restaurantsTable.address,
    phone: restaurantsTable.phone,
    apiKey: restaurantsTable.apiKey,
    createdAt: restaurantsTable.createdAt,
  },
  driver: {
    id: driversTable.id,
    name: driversTable.name,
    phone: driversTable.phone,
    isActive: driversTable.isActive,
    currentLat: driversTable.currentLat,
    currentLng: driversTable.currentLng,
    lastSeenAt: driversTable.lastSeenAt,
    createdAt: driversTable.createdAt,
  },
};

router.get("/orders", async (req, res) => {
  try {
    const query = ListOrdersQueryParams.safeParse(req.query);
    const filters: ReturnType<typeof and>[] = [];

    if (query.success && query.data.restaurantId) {
      filters.push(eq(ordersTable.restaurantId, query.data.restaurantId));
    }
    if (query.success && query.data.status) {
      filters.push(eq(ordersTable.status, query.data.status));
    }

    const orders = await db
      .select(orderSelectFields)
      .from(ordersTable)
      .leftJoin(restaurantsTable, eq(ordersTable.restaurantId, restaurantsTable.id))
      .leftJoin(driversTable, eq(ordersTable.driverId, driversTable.id))
      .where(filters.length > 0 ? and(...filters) : undefined)
      .orderBy(desc(ordersTable.createdAt));

    res.json(orders);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to list orders" });
  }
});

router.post("/orders", async (req, res) => {
  try {
    const body = CreateOrderBody.parse(req.body);
    const orderId = generateOrderId();

    const [order] = await db
      .insert(ordersTable)
      .values({
        orderId,
        restaurantId: body.restaurantId ?? null,
        customerName: body.customerName,
        customerPhone: body.customerPhone ?? null,
        deliveryAddress: body.deliveryAddress,
        notes: body.notes ?? null,
        status: "pending",
      })
      .returning();

    await logEvent(orderId, "created", `Order created for ${body.customerName}`);

    res.status(201).json({ ...order, restaurant: null, driver: null });
  } catch (err) {
    req.log.error(err);
    res.status(400).json({ error: "Invalid order data" });
  }
});

router.get("/orders/:orderId", async (req, res) => {
  try {
    const [order] = await db
      .select(orderSelectFields)
      .from(ordersTable)
      .leftJoin(restaurantsTable, eq(ordersTable.restaurantId, restaurantsTable.id))
      .leftJoin(driversTable, eq(ordersTable.driverId, driversTable.id))
      .where(eq(ordersTable.orderId, req.params.orderId));

    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }
    return res.json(order);
  } catch (err) {
    req.log.error(err);
    return void res.status(500).json({ error: "Failed to get order" });
  }
});

router.get("/orders/:orderId/events", async (req, res) => {
  try {
    const events = await db
      .select()
      .from(orderEventsTable)
      .where(eq(orderEventsTable.orderId, req.params.orderId))
      .orderBy(desc(orderEventsTable.createdAt));

    return res.json(events);
  } catch (err) {
    req.log.error(err);
    return void res.status(500).json({ error: "Failed to get order events" });
  }
});

router.patch("/orders/:orderId/status", async (req, res) => {
  try {
    const body = UpdateOrderStatusBody.parse(req.body);

    const [order] = await db
      .update(ordersTable)
      .set({ status: body.status, updatedAt: new Date() })
      .where(eq(ordersTable.orderId, req.params.orderId))
      .returning();

    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    const statusLabels: Record<string, string> = {
      pending: "Pending",
      assigned: "Driver Assigned",
      in_transit: "In Transit",
      delivered: "Delivered",
      cancelled: "Cancelled",
    };
    await logEvent(req.params.orderId, "status_change", `Status → ${statusLabels[body.status] ?? body.status}`);

    sseClients.broadcast(req.params.orderId, { type: "status", status: body.status });

    return res.json({ ...order, restaurant: null, driver: null });
  } catch (err) {
    req.log.error(err);
    return void res.status(400).json({ error: "Invalid status data" });
  }
});

router.patch("/orders/:orderId/assign", async (req, res) => {
  try {
    const body = AssignDriverBody.parse(req.body);

    const [[order], [driver]] = await Promise.all([
      db
        .update(ordersTable)
        .set({ driverId: body.driverId, status: "assigned", updatedAt: new Date() })
        .where(eq(ordersTable.orderId, req.params.orderId))
        .returning(),
      db.select({ name: driversTable.name }).from(driversTable).where(eq(driversTable.id, body.driverId)),
    ]);

    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    await logEvent(req.params.orderId, "driver_assigned", `Driver assigned: ${driver?.name ?? `#${body.driverId}`}`);

    sseClients.broadcast(req.params.orderId, { type: "status", status: "assigned", driverId: body.driverId });

    return res.json({ ...order, restaurant: null, driver: null });
  } catch (err) {
    req.log.error(err);
    return void res.status(400).json({ error: "Invalid assign data" });
  }
});

router.delete("/orders/:orderId", async (req, res) => {
  try {
    const [order] = await db
      .select({ id: ordersTable.id })
      .from(ordersTable)
      .where(eq(ordersTable.orderId, req.params.orderId))
      .limit(1);

    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    await db.delete(orderEventsTable).where(eq(orderEventsTable.orderId, req.params.orderId));
    await db.delete(ordersTable).where(eq(ordersTable.orderId, req.params.orderId));

    req.log.info({ orderId: req.params.orderId }, "Order deleted");
    return void res.status(204).send();
  } catch (err) {
    req.log.error(err);
    return void res.status(500).json({ error: "Failed to delete order" });
  }
});

export default router;
