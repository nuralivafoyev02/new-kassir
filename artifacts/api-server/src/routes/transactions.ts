import { Router, type IRouter } from "express";
import { eq, and, sql, desc } from "drizzle-orm";
import { db, transactionsTable } from "@workspace/db";
import {
  ListTransactionsQueryParams,
  ListTransactionsResponse,
  CreateTransactionBody,
  DeleteTransactionParams,
  GetTransactionSummaryQueryParams,
  GetTransactionSummaryResponse,
  GetCategoryBreakdownQueryParams,
  GetCategoryBreakdownResponse,
  GetMonthlyStatsQueryParams,
  GetMonthlyStatsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/transactions/summary", async (req, res): Promise<void> => {
  const params = GetTransactionSummaryQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const { telegramId, month, year } = params.data;
  const conditions = [eq(transactionsTable.telegramId, telegramId)];

  if (month != null && year != null) {
    conditions.push(sql`EXTRACT(MONTH FROM ${transactionsTable.date}) = ${month}`);
    conditions.push(sql`EXTRACT(YEAR FROM ${transactionsTable.date}) = ${year}`);
  } else if (year != null) {
    conditions.push(sql`EXTRACT(YEAR FROM ${transactionsTable.date}) = ${year}`);
  }

  const rows = await db
    .select()
    .from(transactionsTable)
    .where(and(...conditions));

  let totalIncome = 0;
  let totalExpense = 0;
  for (const row of rows) {
    const amount = parseFloat(row.amount);
    if (row.type === "income") totalIncome += amount;
    else totalExpense += amount;
  }

  res.json(GetTransactionSummaryResponse.parse({
    totalIncome,
    totalExpense,
    balance: totalIncome - totalExpense,
  }));
});

router.get("/transactions/categories", async (req, res): Promise<void> => {
  const params = GetCategoryBreakdownQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const { telegramId, month, year } = params.data;
  const conditions = [
    eq(transactionsTable.telegramId, telegramId),
    eq(transactionsTable.type, "expense"),
  ];

  if (month != null && year != null) {
    conditions.push(sql`EXTRACT(MONTH FROM ${transactionsTable.date}) = ${month}`);
    conditions.push(sql`EXTRACT(YEAR FROM ${transactionsTable.date}) = ${year}`);
  } else if (year != null) {
    conditions.push(sql`EXTRACT(YEAR FROM ${transactionsTable.date}) = ${year}`);
  }

  const rows = await db
    .select({
      category: transactionsTable.category,
      total: sql<number>`SUM(${transactionsTable.amount}::numeric)`,
      count: sql<number>`COUNT(*)`,
    })
    .from(transactionsTable)
    .where(and(...conditions))
    .groupBy(transactionsTable.category)
    .orderBy(sql`SUM(${transactionsTable.amount}::numeric) DESC`);

  res.json(GetCategoryBreakdownResponse.parse(rows.map(r => ({
    category: r.category,
    total: Number(r.total),
    count: Number(r.count),
  }))));
});

router.get("/transactions/monthly", async (req, res): Promise<void> => {
  const params = GetMonthlyStatsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const { telegramId } = params.data;

  const rows = await db
    .select({
      month: sql<string>`TO_CHAR(${transactionsTable.date}, 'YYYY-MM')`,
      type: transactionsTable.type,
      total: sql<number>`SUM(${transactionsTable.amount}::numeric)`,
    })
    .from(transactionsTable)
    .where(and(
      eq(transactionsTable.telegramId, telegramId),
      sql`${transactionsTable.date} >= NOW() - INTERVAL '6 months'`,
    ))
    .groupBy(sql`TO_CHAR(${transactionsTable.date}, 'YYYY-MM')`, transactionsTable.type)
    .orderBy(sql`TO_CHAR(${transactionsTable.date}, 'YYYY-MM')`);

  const monthMap: Record<string, { income: number; expense: number }> = {};
  for (const row of rows) {
    if (!monthMap[row.month]) monthMap[row.month] = { income: 0, expense: 0 };
    if (row.type === "income") monthMap[row.month].income = Number(row.total);
    else monthMap[row.month].expense = Number(row.total);
  }

  const stats = Object.entries(monthMap).map(([month, vals]) => ({
    month,
    income: vals.income,
    expense: vals.expense,
  }));

  res.json(GetMonthlyStatsResponse.parse(stats));
});

router.get("/transactions", async (req, res): Promise<void> => {
  const params = ListTransactionsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const { telegramId, month, year, type } = params.data;
  const conditions = [eq(transactionsTable.telegramId, telegramId)];

  if (month != null && year != null) {
    conditions.push(sql`EXTRACT(MONTH FROM ${transactionsTable.date}) = ${month}`);
    conditions.push(sql`EXTRACT(YEAR FROM ${transactionsTable.date}) = ${year}`);
  } else if (year != null) {
    conditions.push(sql`EXTRACT(YEAR FROM ${transactionsTable.date}) = ${year}`);
  }

  if (type != null) {
    conditions.push(eq(transactionsTable.type, type as "income" | "expense"));
  }

  const rows = await db
    .select()
    .from(transactionsTable)
    .where(and(...conditions))
    .orderBy(desc(transactionsTable.date));

  res.json(ListTransactionsResponse.parse(rows.map(r => ({
    ...r,
    amount: parseFloat(r.amount),
    date: r.date.toISOString(),
    createdAt: r.createdAt.toISOString(),
  }))));
});

router.post("/transactions", async (req, res): Promise<void> => {
  const parsed = CreateTransactionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { telegramId, amount, category, type, description, date } = parsed.data;

  const [transaction] = await db
    .insert(transactionsTable)
    .values({
      telegramId,
      amount: String(amount),
      category,
      type,
      description: description ?? null,
      date: date ? new Date(date) : new Date(),
    })
    .returning();

  res.status(201).json({
    ...transaction,
    amount: parseFloat(transaction.amount),
    date: transaction.date.toISOString(),
    createdAt: transaction.createdAt.toISOString(),
  });
});

router.delete("/transactions/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = DeleteTransactionParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(transactionsTable)
    .where(eq(transactionsTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Transaction not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
