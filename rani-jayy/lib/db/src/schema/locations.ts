import { pgTable, text, serial, timestamp, doublePrecision, integer } from "drizzle-orm/pg-core";
import { driversTable } from "./drivers";

export const locationsTable = pgTable("locations", {
  id: serial("id").primaryKey(),
  orderId: text("order_id").notNull(),
  driverId: integer("driver_id").references(() => driversTable.id),
  lat: doublePrecision("lat").notNull(),
  lng: doublePrecision("lng").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type Location = typeof locationsTable.$inferSelect;
