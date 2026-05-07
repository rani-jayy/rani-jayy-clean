import { Router } from "express";
import { db } from "@workspace/db";
import { restaurantsTable, ordersTable, orderEventsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { globalLimiter } from "../middlewares/rateLimiter";

const router = Router();

function generateOrderId(): string {
  return "RJ" + nanoid(6).toUpperCase();
}

async function logEvent(orderId: string, event: string, note?: string) {
  try {
    await db.insert(orderEventsTable).values({ orderId, event, note: note ?? null });
  } catch {}
}

router.post("/public/orders", globalLimiter, async (req, res) => {
  const apiKey = (req.headers["x-api-key"] as string | undefined)?.trim();

  if (!apiKey) {
    return res.status(401).json({ error: "Missing X-API-Key header" });
  }

  try {
    const [restaurant] = await db
      .select()
      .from(restaurantsTable)
      .where(eq(restaurantsTable.apiKey, apiKey))
      .limit(1);

    if (!restaurant) {
      req.log.warn({ ip: req.ip }, "Public order: invalid API key");
      return res.status(401).json({ error: "Invalid API key" });
    }

    const { customerName, customerPhone, deliveryAddress, notes } = req.body as {
      customerName?: string;
      customerPhone?: string;
      deliveryAddress?: string;
      notes?: string;
    };

    if (!customerName || typeof customerName !== "string" || !customerName.trim()) {
      return res.status(400).json({ error: "customerName is required" });
    }

    if (!deliveryAddress || typeof deliveryAddress !== "string" || !deliveryAddress.trim()) {
      return res.status(400).json({ error: "deliveryAddress is required" });
    }

    const orderId = generateOrderId();

    const [order] = await db
      .insert(ordersTable)
      .values({
        orderId,
        restaurantId: restaurant.id,
        customerName: customerName.trim(),
        customerPhone: customerPhone?.trim() ?? null,
        deliveryAddress: deliveryAddress.trim(),
        notes: notes?.trim() ?? null,
        status: "pending",
      })
      .returning();

    await logEvent(orderId, "created", `Order via API from ${restaurant.name}`);

    req.log.info({ orderId, restaurantId: restaurant.id }, "Public order created");

    return void res.status(201).json({
      orderId: order.orderId,
      status: order.status,
      customerName: order.customerName,
      deliveryAddress: order.deliveryAddress,
      createdAt: order.createdAt,
      trackingUrl: `https://${req.headers.host?.split(":")[0] ?? "your-domain.replit.app"}/track?orderId=${order.orderId}`,
    });
  } catch (err) {
    req.log.error(err);
    return void res.status(500).json({ error: "Failed to create order" });
  }
});

export default router;
