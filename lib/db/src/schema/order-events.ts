import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { ordersTable } from "./orders";

export const orderEventsTable = pgTable("order_events", {
  id: serial("id").primaryKey(),
  orderId: text("order_id").notNull().references(() => ordersTable.orderId),
  event: text("event").notNull(),
  note: text("note"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type OrderEvent = typeof orderEventsTable.$inferSelect;
