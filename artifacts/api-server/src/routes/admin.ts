import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable, premiumSubscriptionsTable, settingsTable } from "@workspace/db";
import {
  AdminListUsersResponse,
  AdminListSubscriptionsResponse,
  AdminApproveSubscriptionParams,
  AdminApproveSubscriptionResponse,
  AdminUpdateSettingsBody,
  AdminUpdateSettingsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/admin/users", async (_req, res): Promise<void> => {
  const rows = await db.select().from(usersTable);
  res.json(AdminListUsersResponse.parse(rows.map(u => ({
    ...u,
    createdAt: u.createdAt.toISOString(),
    premiumExpiresAt: u.premiumExpiresAt?.toISOString() ?? null,
  }))));
});

router.get("/admin/subscriptions", async (_req, res): Promise<void> => {
  const rows = await db.select().from(premiumSubscriptionsTable);
  res.json(AdminListSubscriptionsResponse.parse(rows.map(s => ({
    ...s,
    priceAmount: parseFloat(s.priceAmount),
    startsAt: s.startsAt?.toISOString() ?? null,
    expiresAt: s.expiresAt?.toISOString() ?? null,
    createdAt: s.createdAt.toISOString(),
  }))));
});

router.post("/admin/subscriptions/:id/approve", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = AdminApproveSubscriptionParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [sub] = await db
    .select()
    .from(premiumSubscriptionsTable)
    .where(eq(premiumSubscriptionsTable.id, params.data.id));

  if (!sub) {
    res.status(404).json({ error: "Subscription not found" });
    return;
  }

  const now = new Date();
  const expiresAt = new Date(now);
  expiresAt.setDate(expiresAt.getDate() + sub.durationDays);

  const [updated] = await db
    .update(premiumSubscriptionsTable)
    .set({ status: "approved", startsAt: now, expiresAt })
    .where(eq(premiumSubscriptionsTable.id, params.data.id))
    .returning();

  await db
    .update(usersTable)
    .set({ isPremium: true, premiumExpiresAt: expiresAt })
    .where(eq(usersTable.telegramId, sub.telegramId));

  res.json(AdminApproveSubscriptionResponse.parse({
    ...updated,
    priceAmount: parseFloat(updated.priceAmount),
    startsAt: updated.startsAt?.toISOString() ?? null,
    expiresAt: updated.expiresAt?.toISOString() ?? null,
    createdAt: updated.createdAt.toISOString(),
  }));
});

router.patch("/admin/settings", async (req, res): Promise<void> => {
  const parsed = AdminUpdateSettingsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  let [existing] = await db.select().from(settingsTable).limit(1);
  if (!existing) {
    [existing] = await db.insert(settingsTable).values({}).returning();
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.price1Month != null) updateData.price1Month = String(parsed.data.price1Month);
  if (parsed.data.price3Months != null) updateData.price3Months = String(parsed.data.price3Months);
  if (parsed.data.price1Year != null) updateData.price1Year = String(parsed.data.price1Year);
  if (parsed.data.pricePerDay != null) updateData.pricePerDay = String(parsed.data.pricePerDay);
  if (parsed.data.currency != null) updateData.currency = parsed.data.currency;
  if (parsed.data.adminTelegramIds != null) updateData.adminTelegramIds = parsed.data.adminTelegramIds;

  const [updated] = await db
    .update(settingsTable)
    .set(updateData as any)
    .where(eq(settingsTable.id, existing.id))
    .returning();

  res.json(AdminUpdateSettingsResponse.parse({
    price1Month: parseFloat(updated.price1Month),
    price3Months: parseFloat(updated.price3Months),
    price1Year: parseFloat(updated.price1Year),
    pricePerDay: parseFloat(updated.pricePerDay),
    currency: updated.currency,
    adminTelegramIds: updated.adminTelegramIds,
  }));
});

export default router;
