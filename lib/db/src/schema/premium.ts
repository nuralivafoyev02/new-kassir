import { pgTable, text, serial, timestamp, numeric, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const premiumSubscriptionsTable = pgTable("premium_subscriptions", {
  id: serial("id").primaryKey(),
  telegramId: text("telegram_id").notNull(),
  plan: text("plan", { enum: ["1month", "3months", "1year", "custom"] }).notNull(),
  durationDays: integer("duration_days").notNull(),
  priceAmount: numeric("price_amount", { precision: 15, scale: 2 }).notNull(),
  status: text("status", { enum: ["pending", "approved", "rejected", "expired"] }).notNull().default("pending"),
  startsAt: timestamp("starts_at", { withTimezone: true }),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertPremiumSubscriptionSchema = createInsertSchema(premiumSubscriptionsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertPremiumSubscription = z.infer<typeof insertPremiumSubscriptionSchema>;
export type PremiumSubscription = typeof premiumSubscriptionsTable.$inferSelect;
