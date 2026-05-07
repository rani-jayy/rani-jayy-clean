import { Router } from "express";
import { db } from "@workspace/db";
import { restaurantsTable, ordersTable } from "@workspace/db";
import { eq, count, and, sql } from "drizzle-orm";
import { authLimiter } from "../middlewares/rateLimiter";
import { nanoid } from "nanoid";

function generateApiKey(): string {
  return "rj_" + nanoid(24);
}

const router = Router();

function ownerAuth(req: import("express").Request, res: import("express").Response, next: import("express").NextFunction) {
  const secret = req.headers["x-owner-secret"] as string | undefined;
  const expected = process.env.OWNER_SECRET;
  if (!expected || !secret || secret !== expected) {
    return void res.status(401).json({ error: "Unauthorized" });
  }
  return void next();
}

router.post("/owner/auth", authLimiter, (req, res) => {
  const { secret } = req.body as { secret?: string };
  const expected = process.env.OWNER_SECRET;
  if (!expected || !secret || secret.trim() !== expected) {
    req.log.warn({ ip: req.ip }, "Owner auth failed");
    return res.status(401).json({ error: "Invalid owner secret" });
  }
  req.log.info("Owner authenticated");
  return void res.json({ ok: true });
});

router.post("/owner/restaurants", ownerAuth, async (req, res) => {
  try {
    const { name, address, phone } = req.body as {
      name?: string;
      address?: string | null;
      phone?: string | null;
    };

    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: "اسم المطعم مطلوب" });
    }

    const apiKey = generateApiKey();

    const [restaurant] = await db
      .insert(restaurantsTable)
      .values({
        name: String(name).trim(),
        address: address ? String(address).trim() : null,
        phone: phone ? String(phone).trim() : null,
        apiKey,
        isActive: true,
      })
      .returning();

    req.log.info({ restaurantId: restaurant.id, name: restaurant.name }, "New restaurant created by owner");

    return res.status(201).json({
      id: restaurant.id,
      name: restaurant.name,
      address: restaurant.address ?? null,
      phone: restaurant.phone ?? null,
      apiKey: restaurant.apiKey,
      isActive: restaurant.isActive,
      subscriptionPlan: null,
      subscriptionStart: null,
      subscriptionEnd: null,
      subscriptionStatus: "none",
      totalOrders: 0,
      activeOrders: 0,
      createdAt: restaurant.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "فشل إنشاء المطعم" });
  }
});

router.get("/owner/restaurants", ownerAuth, async (req, res) => {
  try {
    const restaurants = await db.select().from(restaurantsTable).orderBy(restaurantsTable.createdAt);

    const withStats = await Promise.all(
      restaurants.map(async (r) => {
        const [{ total }] = await db
          .select({ total: count() })
          .from(ordersTable)
          .where(eq(ordersTable.restaurantId, r.id));

        const [{ active }] = await db
          .select({ active: count() })
          .from(ordersTable)
          .where(
            and(
              eq(ordersTable.restaurantId, r.id),
              sql`${ordersTable.status} IN ('pending','assigned','in_transit')`
            )
          );

        const now = new Date();
        const subStart = r.subscriptionStart;
        const subEnd = r.subscriptionEnd;
        const subscriptionStatus =
          !subStart || !subEnd
            ? "none"
            : now < subStart
            ? "upcoming"
            : now > subEnd
            ? "expired"
            : "active";

        return {
          id: r.id,
          name: r.name,
          address: r.address ?? null,
          phone: r.phone ?? null,
          apiKey: r.apiKey,
          isActive: r.isActive,
          subscriptionPlan: r.subscriptionPlan ?? null,
          subscriptionStart: r.subscriptionStart?.toISOString() ?? null,
          subscriptionEnd: r.subscriptionEnd?.toISOString() ?? null,
          subscriptionStatus,
          totalOrders: Number(total),
          activeOrders: Number(active),
          createdAt: r.createdAt.toISOString(),
        };
      })
    );

    res.json(withStats);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to list restaurants" });
  }
});

router.delete("/owner/restaurants/:id", ownerAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: "معرّف غير صحيح" });

    const [deleted] = await db
      .delete(restaurantsTable)
      .where(eq(restaurantsTable.id, id))
      .returning();

    if (!deleted) return res.status(404).json({ error: "المطعم غير موجود" });

    req.log.info({ restaurantId: id, name: deleted.name }, "Restaurant deleted by owner");
    return res.json({ ok: true, id: deleted.id, name: deleted.name });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "فشل حذف المطعم" });
  }
});

router.patch("/owner/restaurants/:id", ownerAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: "Invalid id" });

    const { isActive, subscriptionStart, subscriptionEnd, subscriptionPlan } = req.body as {
      isActive?: boolean;
      subscriptionStart?: string | null;
      subscriptionEnd?: string | null;
      subscriptionPlan?: string | null;
    };

    const updateData: Partial<typeof restaurantsTable.$inferInsert> = {};

    if (typeof isActive === "boolean") updateData.isActive = isActive;
    if (subscriptionPlan !== undefined) updateData.subscriptionPlan = subscriptionPlan;
    if (subscriptionStart !== undefined)
      updateData.subscriptionStart = subscriptionStart ? new Date(subscriptionStart) : null;
    if (subscriptionEnd !== undefined)
      updateData.subscriptionEnd = subscriptionEnd ? new Date(subscriptionEnd) : null;

    const [updated] = await db
      .update(restaurantsTable)
      .set(updateData)
      .where(eq(restaurantsTable.id, id))
      .returning();

    if (!updated) return res.status(404).json({ error: "Restaurant not found" });

    const now = new Date();
    const subStart = updated.subscriptionStart;
    const subEnd = updated.subscriptionEnd;
    const subscriptionStatus =
      !subStart || !subEnd
        ? "none"
        : now < subStart
        ? "upcoming"
        : now > subEnd
        ? "expired"
        : "active";

    return void res.json({
      id: updated.id,
      name: updated.name,
      address: updated.address ?? null,
      phone: updated.phone ?? null,
      apiKey: updated.apiKey,
      isActive: updated.isActive,
      subscriptionPlan: updated.subscriptionPlan ?? null,
      subscriptionStart: updated.subscriptionStart?.toISOString() ?? null,
      subscriptionEnd: updated.subscriptionEnd?.toISOString() ?? null,
      subscriptionStatus,
      createdAt: updated.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error(err);
    return void res.status(500).json({ error: "Failed to update restaurant" });
  }
});

export default router;
