import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, receiptsTable } from "@workspace/db";
import { ListReceiptsQueryParams, ListReceiptsResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/receipts", async (req, res): Promise<void> => {
  const params = ListReceiptsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const rows = await db
    .select()
    .from(receiptsTable)
    .where(eq(receiptsTable.telegramId, params.data.telegramId))
    .orderBy(desc(receiptsTable.date));

  res.json(ListReceiptsResponse.parse(rows.map(r => ({
    ...r,
    amount: parseFloat(r.amount),
    date: r.date.toISOString(),
    createdAt: r.createdAt.toISOString(),
  }))));
});

export default router;
