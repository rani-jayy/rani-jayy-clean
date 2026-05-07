import { Router } from "express";
import { db } from "@workspace/db";
import { ordersTable, driversTable, locationsTable, restaurantsTable, orderEventsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { sseClients } from "../lib/sse";

const router = Router();

router.get("/track/:orderId", async (req, res) => {
  try {
    const [order] = await db
      .select({
        id: ordersTable.id,
        orderId: ordersTable.orderId,
        status: ordersTable.status,
        customerName: ordersTable.customerName,
        customerPhone: ordersTable.customerPhone,
        deliveryAddress: ordersTable.deliveryAddress,
        notes: ordersTable.notes,
        createdAt: ordersTable.createdAt,
        updatedAt: ordersTable.updatedAt,
        driverName: driversTable.name,
        driverPhone: driversTable.phone,
        driverLat: driversTable.currentLat,
        driverLng: driversTable.currentLng,
        restaurantName: restaurantsTable.name,
        restaurantPhone: restaurantsTable.phone,
      })
      .from(ordersTable)
      .leftJoin(driversTable, eq(ordersTable.driverId, driversTable.id))
      .leftJoin(restaurantsTable, eq(ordersTable.restaurantId, restaurantsTable.id))
      .where(eq(ordersTable.orderId, req.params.orderId));

    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    const [latestLocation] = await db
      .select()
      .from(locationsTable)
      .where(eq(locationsTable.orderId, req.params.orderId))
      .orderBy(desc(locationsTable.updatedAt))
      .limit(1);

    const events = await db
      .select()
      .from(orderEventsTable)
      .where(eq(orderEventsTable.orderId, req.params.orderId))
      .orderBy(desc(orderEventsTable.createdAt));

    const lat = latestLocation?.lat ?? order.driverLat ?? null;
    const lng = latestLocation?.lng ?? order.driverLng ?? null;

    let eta: string | null = null;
    if (lat && lng && order.status === "in_transit") {
      eta = "15-25 دقيقة";
    }

    return void res.json({
      orderId: order.orderId,
      status: order.status,
      customerName: order.customerName,
      customerPhone: order.customerPhone ?? null,
      deliveryAddress: order.deliveryAddress,
      notes: order.notes ?? null,
      restaurantName: order.restaurantName ?? null,
      restaurantPhone: order.restaurantPhone ?? null,
      driverName: order.driverName ?? null,
      driverPhone: order.driverPhone ?? null,
      lat,
      lng,
      eta,
      events: events.map(e => ({
        id: e.id,
        event: e.event,
        note: e.note ?? null,
        createdAt: e.createdAt.toISOString(),
      })),
      createdAt: order.createdAt.toISOString(),
      updatedAt: order.updatedAt.toISOString(),
    });
  } catch (err) {
    req.log.error(err);
    return void res.status(500).json({ error: "Failed to get tracking info" });
  }
});

router.get("/track/:orderId/stream", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.flushHeaders();

  const clientId = sseClients.add(req.params.orderId, res);

  req.on("close", () => {
    sseClients.remove(clientId);
  });
});

export default router;
