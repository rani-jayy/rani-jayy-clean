import { Router } from "express";
import { db } from "@workspace/db";
import { ordersTable, orderEventsTable } from "@workspace/db";
import { nanoid } from "nanoid";
import { logger } from "../lib/logger";
import { getFirestoreDb } from "../lib/firebase";

const router = Router();

const GOSTO_FOOD_RESTAURANT_ID = 1;

function generateOrderId(): string {
  return "RJ" + nanoid(6).toUpperCase();
}

async function logEvent(orderId: string, event: string, note?: string) {
  try {
    await db.insert(orderEventsTable).values({ orderId, event, note: note ?? null });
  } catch {}
}

router.post("/gosto/order", async (req, res) => {
  try {
    const { customerName, customerPhone, deliveryAddress, notes, items, totalAmount } = req.body;

    if (!customerName || !deliveryAddress) {
      return res.status(400).json({ error: "customerName and deliveryAddress are required" });
    }

    const orderId = generateOrderId();

    // Build notes string from items
    let combinedNotes = notes ?? null;
    if (Array.isArray(items) && items.length > 0) {
      const itemList = items
        .map((item: Record<string, unknown>) => {
          const qty = item["qty"] ?? item["quantity"] ?? 1;
          const name = item["name"] ?? "Item";
          const price = item["price"] ?? "";
          return `${qty}x ${name}${price ? ` (${price} DA)` : ""}`;
        })
        .join(", ");
      combinedNotes = combinedNotes
        ? `${combinedNotes} | Items: ${itemList}`
        : `Items: ${itemList}`;
    }

    if (totalAmount) {
      combinedNotes = combinedNotes
        ? `${combinedNotes} | Total: ${totalAmount} DA`
        : `Total: ${totalAmount} DA`;
    }

    // Insert order directly into DB
    const [order] = await db
      .insert(ordersTable)
      .values({
        orderId,
        restaurantId: GOSTO_FOOD_RESTAURANT_ID,
        customerName: String(customerName).trim(),
        customerPhone: customerPhone ? String(customerPhone).trim() : null,
        deliveryAddress: String(deliveryAddress).trim(),
        notes: combinedNotes,
        status: "pending",
      })
      .returning();

    await logEvent(orderId, "created", `Order via GOSTO FOOD from ${customerName}`);

    // Also write to Firestore if available (best effort, non-blocking)
    try {
      const firestoreDb = getFirestoreDb();
      await firestoreDb.collection("orders").add({
        customerName: String(customerName).trim(),
        customerPhone: customerPhone ? String(customerPhone).trim() : null,
        deliveryAddress: String(deliveryAddress).trim(),
        notes: notes ?? null,
        items: items ?? [],
        totalAmount: totalAmount ?? null,
        source: "gosto-food-website",
        rjOrderId: orderId,
        rjStatus: "pending",
        rjSyncedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      });
    } catch (fsErr) {
      logger.warn({ fsErr }, "Could not write to Firestore (non-fatal) — order already created in DB");
    }

    logger.info({ orderId, customerName }, "GOSTO FOOD order created");

    return res.status(201).json({
      orderId,
      status: order.status,
      message: "Order placed successfully",
    });
  } catch (err) {
    logger.error({ err }, "Failed to create GOSTO FOOD order");
    return res.status(500).json({ error: "Failed to place order. Please try again." });
  }
});

export default router;
