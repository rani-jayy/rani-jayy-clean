import { Router } from "express";
import { db } from "@workspace/db";
import { ordersTable, driversTable, restaurantsTable } from "@workspace/db";
import { sql, eq, and, gte } from "drizzle-orm";

const router = Router();

router.get("/stats/dashboard", async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [totalOrders] = await db.select({ count: sql<number>`count(*)::int` }).from(ordersTable);
    const [activeDeliveries] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(ordersTable)
      .where(eq(ordersTable.status, "in_transit"));
    const [deliveredToday] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(ordersTable)
      .where(and(eq(ordersTable.status, "delivered"), gte(ordersTable.updatedAt, today)));
    const [totalDrivers] = await db.select({ count: sql<number>`count(*)::int` }).from(driversTable);
    const [totalRestaurants] = await db.select({ count: sql<number>`count(*)::int` }).from(restaurantsTable);
    const [pendingOrders] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(ordersTable)
      .where(eq(ordersTable.status, "pending"));

    res.json({
      totalOrders: totalOrders?.count ?? 0,
      activeDeliveries: activeDeliveries?.count ?? 0,
      deliveredToday: deliveredToday?.count ?? 0,
      totalDrivers: totalDrivers?.count ?? 0,
      totalRestaurants: totalRestaurants?.count ?? 0,
      pendingOrders: pendingOrders?.count ?? 0,
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to get dashboard stats" });
  }
});

router.get("/stats/orders-by-status", async (req, res) => {
  try {
    const result = await db
      .select({
        status: ordersTable.status,
        count: sql<number>`count(*)::int`,
      })
      .from(ordersTable)
      .groupBy(ordersTable.status);

    res.json(result);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to get orders by status" });
  }
});

export default router;
