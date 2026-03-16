import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, usersTable, premiumSubscriptionsTable, settingsTable } from "@workspace/db";
import {
  GetPremiumStatusQueryParams,
  GetPremiumStatusResponse,
  SubscribePremiumBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/premium/status", async (req, res): Promise<void> => {
  const params = GetPremiumStatusQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.telegramId, params.data.telegramId));

  if (!user) {
    res.json(GetPremiumStatusResponse.parse({ isPremium: false, expiresAt: null, plan: null }));
    return;
  }

  const now = new Date();
  const isPremium = user.isPremium && (!user.premiumExpiresAt || user.premiumExpiresAt > now);

  const [sub] = await db
    .select()
    .from(premiumSubscriptionsTable)
    .where(eq(premiumSubscriptionsTable.telegramId, params.data.telegramId))
    .orderBy(desc(premiumSubscriptionsTable.createdAt))
    .limit(1);

  res.json(GetPremiumStatusResponse.parse({
    isPremium,
    expiresAt: user.premiumExpiresAt?.toISOString() ?? null,
    plan: sub?.plan ?? null,
  }));
});

router.post("/premium/subscribe", async (req, res): Promise<void> => {
  const parsed = SubscribePremiumBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { telegramId, plan, durationDays } = parsed.data;

  const [settings] = await db.select().from(settingsTable).limit(1);
  const prices = settings ?? {
    price1Month: "9.99",
    price3Months: "24.99",
    price1Year: "79.99",
    pricePerDay: "0.50",
  };

  let duration = durationDays ?? 30;
  let price = 0;

  if (plan === "1month") {
    duration = 30;
    price = parseFloat(prices.price1Month);
  } else if (plan === "3months") {
    duration = 90;
    price = parseFloat(prices.price3Months);
  } else if (plan === "1year") {
    duration = 365;
    price = parseFloat(prices.price1Year);
  } else if (plan === "custom") {
    duration = durationDays ?? 1;
    price = parseFloat(prices.pricePerDay) * duration;
  }

  const [sub] = await db
    .insert(premiumSubscriptionsTable)
    .values({
      telegramId,
      plan,
      durationDays: duration,
      priceAmount: String(price),
      status: "pending",
    })
    .returning();

  res.status(201).json({
    ...sub,
    priceAmount: parseFloat(sub.priceAmount),
    startsAt: sub.startsAt?.toISOString() ?? null,
    expiresAt: sub.expiresAt?.toISOString() ?? null,
    createdAt: sub.createdAt.toISOString(),
  });
});

export default router;
