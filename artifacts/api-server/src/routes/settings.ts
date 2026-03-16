import { Router, type IRouter } from "express";
import { db, settingsTable } from "@workspace/db";
import { GetSettingsResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/settings", async (_req, res): Promise<void> => {
  let [settings] = await db.select().from(settingsTable).limit(1);

  if (!settings) {
    [settings] = await db.insert(settingsTable).values({}).returning();
  }

  res.json(GetSettingsResponse.parse({
    price1Month: parseFloat(settings.price1Month),
    price3Months: parseFloat(settings.price3Months),
    price1Year: parseFloat(settings.price1Year),
    pricePerDay: parseFloat(settings.pricePerDay),
    currency: settings.currency,
    adminTelegramIds: settings.adminTelegramIds,
  }));
});

export default router;
