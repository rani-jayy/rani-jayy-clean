import { Router } from "express";
import { db } from "@workspace/db";
import { restaurantsTable, ordersTable, orderEventsTable } from "@workspace/db";
import { CreateRestaurantBody } from "@workspace/api-zod";
import { nanoid } from "nanoid";
import { eq } from "drizzle-orm";

const router = Router();
const gustoSeed = {
  name: "GOSTO FOOD",
  address: "Algeria",
  phone: null,
} as const;

async function ensureGostoFood() {
  const [restaurant] = await db
    .select()
    .from(restaurantsTable)
    .where(eq(restaurantsTable.name, gustoSeed.name))
    .limit(1);

  if (restaurant) return restaurant;

  const apiKey = `rj_${nanoid(24)}`;
  const [created] = await db
    .insert(restaurantsTable)
    .values({
      ...gustoSeed,
      apiKey,
    })
    .returning();

  return created;
}

router.get("/restaurants", async (req, res) => {
  try {
    const restaurant = await ensureGostoFood();
    res.json([restaurant]);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to list restaurants" });
  }
});

router.post("/restaurants", async (req, res) => {
  try {
    const body = CreateRestaurantBody.parse(req.body);
    const apiKey = "rj_" + nanoid(24);

    const [restaurant] = await db
      .insert(restaurantsTable)
      .values({
        name: body.name,
        address: body.address ?? null,
        phone: body.phone ?? null,
        apiKey,
      })
      .returning();

    res.status(201).json(restaurant);
  } catch (err) {
    req.log.error(err);
    res.status(400).json({ error: "Invalid restaurant data" });
  }
});

router.delete("/restaurants/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: "Invalid restaurant id" });
    }

    const [restaurant] = await db
      .select({ id: restaurantsTable.id, name: restaurantsTable.name })
      .from(restaurantsTable)
      .where(eq(restaurantsTable.id, id))
      .limit(1);

    if (!restaurant) {
      return res.status(404).json({ error: "Restaurant not found" });
    }

    const orders = await db
      .select({ orderId: ordersTable.orderId })
      .from(ordersTable)
      .where(eq(ordersTable.restaurantId, id));

    for (const order of orders) {
      await db.delete(orderEventsTable).where(eq(orderEventsTable.orderId, order.orderId));
    }

    await db.delete(ordersTable).where(eq(ordersTable.restaurantId, id));
    await db.delete(restaurantsTable).where(eq(restaurantsTable.id, id));

    return res.status(204).send();
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Failed to delete restaurant" });
  }
});

void ensureGostoFood().catch(() => {});

export default router;
