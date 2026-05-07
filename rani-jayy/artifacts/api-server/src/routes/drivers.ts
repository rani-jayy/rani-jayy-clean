import { Router } from "express";
import { db } from "@workspace/db";
import { driversTable, locationsTable, orderEventsTable, ordersTable } from "@workspace/db";
import { CreateDriverBody, UpdateDriverLocationBody } from "@workspace/api-zod";
import { eq, desc } from "drizzle-orm";
import { locationLimiter } from "../middlewares/rateLimiter";
import { sseClients } from "../lib/sse";

const router = Router();
const gustoDriverSeed = {
  name: "GOSTO DRIVER",
  phone: "+213000000001",
} as const;

function generatePin(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

async function ensureGustoDriver() {
  const [driver] = await db
    .select()
    .from(driversTable)
    .where(eq(driversTable.phone, gustoDriverSeed.phone))
    .limit(1);

  if (driver) return driver;

  const pin = generatePin();
  const [created] = await db
    .insert(driversTable)
    .values({
      name: gustoDriverSeed.name,
      phone: gustoDriverSeed.phone,
      pin,
      isActive: true,
    })
    .returning();

  return created;
}

router.get("/drivers", async (req, res) => {
  try {
    await ensureGustoDriver();
    const drivers = await db.select().from(driversTable).orderBy(desc(driversTable.createdAt));
    res.json(drivers);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to list drivers" });
  }
});

router.post("/drivers", async (req, res) => {
  try {
    const body = CreateDriverBody.parse(req.body);
    const pin = generatePin();

    const [driver] = await db
      .insert(driversTable)
      .values({
        name: body.name,
        phone: body.phone ?? null,
        pin,
        isActive: true,
      })
      .returning();

    res.status(201).json({ ...driver, pin });
  } catch (err) {
    req.log.error(err);
    res.status(400).json({ error: "Invalid driver data" });
  }
});

router.delete("/drivers/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: "معرّف غير صحيح" });

    const [deleted] = await db
      .delete(driversTable)
      .where(eq(driversTable.id, id))
      .returning();

    if (!deleted) return res.status(404).json({ error: "السائق غير موجود" });

    req.log.info({ driverId: id, name: deleted.name }, "Driver deleted");
    return res.json({ ok: true, id: deleted.id });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "فشل حذف السائق" });
  }
});

router.post("/driver/location", locationLimiter, async (req, res): Promise<void> => {
  try {
    const body = UpdateDriverLocationBody.parse(req.body);

    const [order] = await db
      .select({ status: ordersTable.status })
      .from(ordersTable)
      .where(eq(ordersTable.orderId, body.orderId))
      .limit(1);

    if (order && (order.status === "delivered" || order.status === "cancelled")) {
      res.status(409).json({ error: "Order already completed. Stop sending location." });
      return;
    }

    await db.insert(locationsTable).values({
      orderId: body.orderId,
      driverId: body.driverId ?? null,
      lat: body.lat,
      lng: body.lng,
      updatedAt: new Date(),
    });

    if (body.driverId) {
      await db
        .update(driversTable)
        .set({
          currentLat: body.lat,
          currentLng: body.lng,
          lastSeenAt: new Date(),
        })
        .where(eq(driversTable.id, body.driverId));
    }

    sseClients.broadcast(body.orderId, {
      type: "location",
      lat: body.lat,
      lng: body.lng,
      updatedAt: new Date().toISOString(),
    });

    res.json({ orderId: body.orderId, lat: body.lat, lng: body.lng, updatedAt: new Date().toISOString() });
  } catch (err) {
    req.log.error(err);
    res.status(400).json({ error: "Invalid location data" });
    return;
  }
});

void ensureGustoDriver().catch(() => {});

export default router;
