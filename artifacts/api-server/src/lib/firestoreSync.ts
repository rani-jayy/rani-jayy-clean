import { db, ordersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { getFirestoreDb } from "./firebase";
import { logger } from "./logger";

const GOSTO_FOOD_RESTAURANT_ID = 1;
const FIRESTORE_COLLECTION = process.env["GOSTO_FIRESTORE_COLLECTION"] ?? "orders";

function generateOrderId(): string {
  return "RJ" + nanoid(6).toUpperCase();
}

function extractField(doc: FirebaseFirestore.DocumentData, ...keys: string[]): string {
  for (const key of keys) {
    if (doc[key] && typeof doc[key] === "string" && doc[key].trim()) {
      return doc[key].trim();
    }
  }
  return "";
}

async function syncFirestoreOrder(docId: string, data: FirebaseFirestore.DocumentData): Promise<void> {
  const existing = await db
    .select({ id: ordersTable.id })
    .from(ordersTable)
    .where(eq(ordersTable.firestoreId, docId))
    .limit(1);

  if (existing.length > 0) {
    logger.debug({ firestoreId: docId }, "Order already synced, skipping");
    return;
  }

  const customerName =
    extractField(data, "customerName", "customer_name", "name", "userName", "user_name", "clientName") ||
    "GOSTO Customer";

  const customerPhone =
    extractField(data, "customerPhone", "customer_phone", "phone", "phoneNumber", "phone_number", "mobile") ||
    null;

  const deliveryAddress =
    extractField(data, "deliveryAddress", "delivery_address", "address", "location", "dropAddress", "drop_address") ||
    "Address not provided";

  const notes =
    extractField(data, "notes", "note", "instructions", "specialInstructions", "special_instructions", "comment") ||
    null;

  const items = data["items"] ?? data["orderItems"] ?? data["cart"];
  let itemsNote = "";
  if (Array.isArray(items) && items.length > 0) {
    const itemList = items
      .map((item: Record<string, unknown>) => {
        const qty = item["qty"] ?? item["quantity"] ?? item["count"] ?? 1;
        const name = item["name"] ?? item["productName"] ?? item["title"] ?? "Item";
        const price = item["price"] ?? item["unitPrice"] ?? "";
        return `${qty}x ${name}${price ? ` (${price} DA)` : ""}`;
      })
      .join(", ");
    itemsNote = `Items: ${itemList}`;
  }

  const combinedNotes = [notes, itemsNote].filter(Boolean).join(" | ") || null;

  const orderId = generateOrderId();

  try {
    await db.insert(ordersTable).values({
      orderId,
      restaurantId: GOSTO_FOOD_RESTAURANT_ID,
      customerName,
      customerPhone,
      deliveryAddress,
      notes: combinedNotes,
      firestoreId: docId,
      status: "pending",
    });

    // Write orderId back to Firestore so the customer can retrieve their tracking code
    try {
      await getFirestoreDb().collection(FIRESTORE_COLLECTION).doc(docId).update({
        rjOrderId: orderId,
        rjStatus: "pending",
        rjSyncedAt: new Date().toISOString(),
      });
    } catch (updateErr) {
      logger.warn({ updateErr, docId }, "Could not write orderId back to Firestore (non-fatal)");
    }

    logger.info({ orderId, firestoreId: docId, customerName }, "New GOSTO FOOD order synced from Firestore");
  } catch (err) {
    logger.error({ err, firestoreId: docId }, "Failed to insert Firestore order into DB");
  }
}

const RECONNECT_DELAY_MS = 5000;
const MAX_RECONNECT_DELAY_MS = 60000;

export function startFirestoreSync(): () => void {
  let firestoreDb: FirebaseFirestore.Firestore;

  try {
    firestoreDb = getFirestoreDb();
  } catch (err) {
    logger.error({ err }, "Firebase not initialized — Firestore sync disabled");
    return () => {};
  }

  let stopped = false;
  let currentUnsub: (() => void) | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let hasSyncedInitialSnapshot = false;

  function attach() {
    if (stopped) return;

    logger.info({ collection: FIRESTORE_COLLECTION }, "Starting Firestore order sync listener");

    currentUnsub = firestoreDb
      .collection(FIRESTORE_COLLECTION)
      .onSnapshot(
        (snapshot) => {
          hasSyncedInitialSnapshot = true;
          snapshot.docChanges().forEach((change) => {
            if (change.type === "added") {
              const docId = change.doc.id;
              const data = change.doc.data();
              syncFirestoreOrder(docId, data).catch((err) => {
                logger.error({ err, firestoreId: docId }, "Error syncing Firestore order");
              });
            }
          });
        },
        (err) => {
          if (!hasSyncedInitialSnapshot) {
            logger.warn({ err }, "Firestore listener unavailable; sync disabled until next restart");
            return;
          }

          logger.warn({ err }, "Firestore listener stopped");
          currentUnsub = null;
        },
      );
  }

  attach();

  return () => {
    stopped = true;
    if (reconnectTimer) clearTimeout(reconnectTimer);
    if (currentUnsub) currentUnsub();
  };
}
