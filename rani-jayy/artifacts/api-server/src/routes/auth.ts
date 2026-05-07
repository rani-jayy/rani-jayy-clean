import { Router } from "express";
import { db } from "@workspace/db";
import { restaurantsTable, driversTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { authLimiter } from "../middlewares/rateLimiter";

const router = Router();
const gustoDriverSeed = {
  name: "GOSTO DRIVER",
  phone: "+213000000001",
  pin: "123456",
} as const;

async function ensureGustoDriver() {
  const [driver] = await db
    .select()
    .from(driversTable)
    .where(eq(driversTable.phone, gustoDriverSeed.phone))
    .limit(1);

  if (driver) return driver;

  const [created] = await db
    .insert(driversTable)
    .values({
      name: gustoDriverSeed.name,
      phone: gustoDriverSeed.phone,
      pin: gustoDriverSeed.pin,
      isActive: true,
    })
    .returning();

  return created;
}

async function upsertGustoDriver() {
  const [driver] = await db
    .select()
    .from(driversTable)
    .where(eq(driversTable.phone, gustoDriverSeed.phone))
    .limit(1);

  if (!driver) {
    await db.insert(driversTable).values({
      name: gustoDriverSeed.name,
      phone: gustoDriverSeed.phone,
      pin: gustoDriverSeed.pin,
      isActive: true,
    });
    return;
  }

  await db
    .update(driversTable)
    .set({
      name: gustoDriverSeed.name,
      pin: gustoDriverSeed.pin,
      isActive: true,
    })
    .where(eq(driversTable.phone, gustoDriverSeed.phone));
}

router.post("/auth/restaurant", authLimiter, async (req, res) => {
  const { apiKey } = req.body as { apiKey?: string };

  if (!apiKey || typeof apiKey !== "string" || !apiKey.trim()) {
    res.status(400).json({ error: "apiKey is required" });
    return;
  }

  try {
    const [restaurant] = await db
      .select()
      .from(restaurantsTable)
      .where(eq(restaurantsTable.apiKey, apiKey.trim()))
      .limit(1);

    if (!restaurant) {
      req.log.warn({ ip: req.ip, path: req.path }, "Failed restaurant auth attempt");
      res.status(401).json({ error: "Invalid API key" });
      return;
    }

    req.log.info({ restaurantId: restaurant.id, name: restaurant.name }, "Restaurant authenticated");

    res.json({
      id: restaurant.id,
      name: restaurant.name,
      address: restaurant.address,
      phone: restaurant.phone,
      apiKey: restaurant.apiKey,
      createdAt: restaurant.createdAt,
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal error" });
    return;
  }
});

router.post("/auth/driver", authLimiter, async (req, res) => {
  const { phone, pin } = req.body as { phone?: string; pin?: string };

  if (!phone || typeof phone !== "string" || !phone.trim()) {
    res.status(400).json({ error: "phone is required" });
    return;
  }

  if (!pin || typeof pin !== "string" || !pin.trim()) {
    res.status(400).json({ error: "PIN is required" });
    return;
  }

  try {
    await upsertGustoDriver();
    const [driver] = await db
      .select()
      .from(driversTable)
      .where(eq(driversTable.phone, phone.trim()))
      .limit(1);

    if (!driver) {
      req.log.warn({ ip: req.ip, phone }, "Driver auth: phone not found");
      res.status(404).json({ error: "Driver not found. Contact your administrator." });
      return;
    }

    if (!driver.isActive) {
      res.status(403).json({ error: "Driver account is inactive" });
      return;
    }

    if (!driver.pin) {
      req.log.warn({ driverId: driver.id }, "Driver has no PIN set");
      res.status(403).json({ error: "PIN not configured. Contact your administrator." });
      return;
    }

    if (driver.pin !== pin.trim()) {
      req.log.warn({ ip: req.ip, driverId: driver.id }, "Driver auth: wrong PIN");
      res.status(401).json({ error: "Incorrect PIN" });
      return;
    }

    req.log.info({ driverId: driver.id, name: driver.name }, "Driver authenticated");

    res.json({
      id: driver.id,
      name: driver.name,
      phone: driver.phone,
      isActive: driver.isActive,
      createdAt: driver.createdAt,
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal error" });
    return;
  }
});

void upsertGustoDriver().catch(() => {});

export default router;
