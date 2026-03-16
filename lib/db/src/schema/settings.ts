import { pgTable, text, serial, numeric, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const settingsTable = pgTable("settings", {
  id: serial("id").primaryKey(),
  price1Month: numeric("price_1_month", { precision: 15, scale: 2 }).notNull().default("9.99"),
  price3Months: numeric("price_3_months", { precision: 15, scale: 2 }).notNull().default("24.99"),
  price1Year: numeric("price_1_year", { precision: 15, scale: 2 }).notNull().default("79.99"),
  pricePerDay: numeric("price_per_day", { precision: 15, scale: 2 }).notNull().default("0.50"),
  currency: text("currency").notNull().default("USD"),
  adminTelegramIds: text("admin_telegram_ids").notNull().default(""),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertSettingsSchema = createInsertSchema(settingsTable).omit({ id: true });
export type InsertSettings = z.infer<typeof insertSettingsSchema>;
export type Settings = typeof settingsTable.$inferSelect;
