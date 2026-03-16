import { Telegraf, Markup, Context } from "telegraf";
import { eq, desc } from "drizzle-orm";
import { db, usersTable, transactionsTable, receiptsTable, premiumSubscriptionsTable, settingsTable } from "@workspace/db";

const EXPENSE_KEYWORDS = [
  "food", "coffee", "tea", "lunch", "dinner", "breakfast", "snack",
  "taxi", "transport", "metro", "bus", "uber", "lyft",
  "shopping", "clothes", "shoes", "grocery", "groceries",
  "rent", "electricity", "water", "gas", "internet", "phone", "bill",
  "medicine", "doctor", "hospital", "health",
  "entertainment", "movie", "cinema", "book",
  "restaurant", "cafe", "bar",
  "repair", "maintenance", "cleaning",
  "subscription", "netflix", "spotify",
  "gift", "flowers",
];

const INCOME_KEYWORDS = [
  "salary", "wage", "paycheck",
  "bonus", "tip", "reward",
  "income", "revenue", "earnings",
  "freelance", "contract",
  "dividend", "interest", "profit",
  "refund", "cashback",
  "transfer_in",
];

function detectType(text: string): "income" | "expense" {
  const lower = text.toLowerCase();
  for (const kw of INCOME_KEYWORDS) {
    if (lower.includes(kw)) return "income";
  }
  return "expense";
}

function detectCategory(text: string): string {
  const lower = text.toLowerCase();
  if (lower.includes("food") || lower.includes("lunch") || lower.includes("dinner") || lower.includes("breakfast") || lower.includes("restaurant") || lower.includes("cafe")) return "food";
  if (lower.includes("coffee") || lower.includes("tea")) return "coffee";
  if (lower.includes("taxi") || lower.includes("transport") || lower.includes("metro") || lower.includes("bus") || lower.includes("uber")) return "transport";
  if (lower.includes("shopping") || lower.includes("clothes") || lower.includes("shoes")) return "shopping";
  if (lower.includes("rent")) return "rent";
  if (lower.includes("internet") || lower.includes("phone") || lower.includes("electricity")) return "utilities";
  if (lower.includes("salary") || lower.includes("wage") || lower.includes("paycheck")) return "salary";
  if (lower.includes("bonus")) return "bonus";
  if (lower.includes("freelance") || lower.includes("contract")) return "freelance";
  return "other";
}

const pendingPhotoUsers = new Map<string, boolean>();

export function createBot(token: string): Telegraf {
  const bot = new Telegraf(token);

  bot.start(async (ctx) => {
    const telegramId = String(ctx.from.id);
    const firstName = ctx.from.first_name;
    const lastName = ctx.from.last_name ?? null;
    const username = ctx.from.username ?? null;

    const [existing] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.telegramId, telegramId));

    if (existing) {
      await ctx.reply(
        `Welcome back, ${firstName}! 👋\n\nWhat would you like to do?`,
        mainMenuKeyboard()
      );
      return;
    }

    await db.insert(usersTable).values({
      telegramId,
      firstName,
      lastName,
      username,
    });

    await ctx.reply(
      `Hi ${firstName}! 👋 Welcome to your personal Finance Tracker!\n\nPlease share your phone number to complete registration:`,
      Markup.keyboard([
        [Markup.button.contactRequest("📱 Share Phone Number")],
      ]).resize()
    );
  });

  bot.on("contact", async (ctx) => {
    const telegramId = String(ctx.from.id);
    const phone = ctx.message.contact.phone_number;

    await db
      .update(usersTable)
      .set({ phoneNumber: phone })
      .where(eq(usersTable.telegramId, telegramId));

    await ctx.reply(
      "✅ Registration complete!\n\nYou can now track your finances. Send me transactions like:\n\n`coffee 15000`\n`salary 3000000`\n`taxi 20000`",
      mainMenuKeyboard()
    );
  });

  bot.hears("❓ How to use the bot?", async (ctx) => {
    await ctx.reply(
      `📖 *How to use Finance Tracker Bot*\n\n` +
      `*Logging transactions:*\n` +
      `Simply send a message in this format:\n` +
      "`[description] [amount]`\n\n" +
      `Examples:\n` +
      "`coffee 15000`\n" +
      "`salary 3000000`\n" +
      "`taxi 20000`\n" +
      "`groceries 150000`\n\n" +
      `*Photo receipts:*\n` +
      `Send a photo of your receipt and I'll ask for details.\n\n` +
      `*Main buttons:*\n` +
      `📊 Daily Expense — Today's spending\n` +
      `📅 Monthly Expense — This month's overview\n` +
      `🗑️ Delete Last Entry — Remove your last transaction\n` +
      `💎 Premium — Unlock dashboard & advanced analytics`,
      { parse_mode: "Markdown", ...mainMenuKeyboard() }
    );
  });

  bot.hears("💎 Premium", async (ctx) => {
    const telegramId = String(ctx.from.id);
    const [settings] = await db.select().from(settingsTable).limit(1);
    const currency = settings?.currency ?? "USD";
    const p1m = parseFloat(settings?.price1Month ?? "9.99");
    const p3m = parseFloat(settings?.price3Months ?? "24.99");
    const p1y = parseFloat(settings?.price1Year ?? "79.99");
    const ppd = parseFloat(settings?.pricePerDay ?? "0.50");

    await ctx.reply(
      `💎 *Premium Plans*\n\n` +
      `Unlock the full dashboard, advanced analytics, and category charts!\n\n` +
      `Choose a plan:\n\n` +
      `1️⃣ 1 Month — ${p1m} ${currency}\n` +
      `2️⃣ 3 Months — ${p3m} ${currency} (save ${Math.round((1 - p3m / (p1m * 3)) * 100)}%)\n` +
      `3️⃣ 1 Year — ${p1y} ${currency} (save ${Math.round((1 - p1y / (p1m * 12)) * 100)}%)\n` +
      `4️⃣ Custom (1–29 days) — ${ppd} ${currency}/day`,
      {
        parse_mode: "Markdown",
        ...Markup.inlineKeyboard([
          [Markup.button.callback("1 Month", "premium_1month")],
          [Markup.button.callback("3 Months", "premium_3months")],
          [Markup.button.callback("1 Year", "premium_1year")],
          [Markup.button.callback("Custom Plan", "premium_custom")],
        ])
      }
    );
  });

  bot.action("premium_1month", async (ctx) => {
    await handlePremiumRequest(ctx, "1month");
  });

  bot.action("premium_3months", async (ctx) => {
    await handlePremiumRequest(ctx, "3months");
  });

  bot.action("premium_1year", async (ctx) => {
    await handlePremiumRequest(ctx, "1year");
  });

  bot.action("premium_custom", async (ctx) => {
    await ctx.answerCbQuery();
    await ctx.reply(
      "📅 Enter number of days (1–29):",
      Markup.forceReply()
    );
  });

  bot.hears("📊 Daily Expense", async (ctx) => {
    const telegramId = String(ctx.from.id);
    const today = new Date();
    const todayStr = today.toISOString().split("T")[0];

    const rows = await db
      .select()
      .from(transactionsTable)
      .where(eq(transactionsTable.telegramId, telegramId));

    const todayExpenses = rows.filter(r => {
      const d = r.date.toISOString().split("T")[0];
      return d === todayStr && r.type === "expense";
    });

    if (todayExpenses.length === 0) {
      await ctx.reply("📊 No expenses today yet!", mainMenuKeyboard());
      return;
    }

    const total = todayExpenses.reduce((sum, r) => sum + parseFloat(r.amount), 0);
    const lines = todayExpenses.map(r =>
      `• ${r.description || r.category}: ${Number(r.amount).toLocaleString()}`
    ).join("\n");

    await ctx.reply(
      `📊 *Today's Expenses*\n\n${lines}\n\n💰 Total: ${total.toLocaleString()}`,
      { parse_mode: "Markdown", ...mainMenuKeyboard() }
    );
  });

  bot.hears("📅 Monthly Expense", async (ctx) => {
    const telegramId = String(ctx.from.id);
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();

    const rows = await db
      .select()
      .from(transactionsTable)
      .where(eq(transactionsTable.telegramId, telegramId));

    const monthRows = rows.filter(r => {
      const d = r.date;
      return d.getMonth() + 1 === month && d.getFullYear() === year;
    });

    const income = monthRows.filter(r => r.type === "income").reduce((s, r) => s + parseFloat(r.amount), 0);
    const expense = monthRows.filter(r => r.type === "expense").reduce((s, r) => s + parseFloat(r.amount), 0);

    await ctx.reply(
      `📅 *Monthly Summary (${now.toLocaleString("default", { month: "long" })})*\n\n` +
      `💚 Income: ${income.toLocaleString()}\n` +
      `❤️ Expenses: ${expense.toLocaleString()}\n` +
      `📊 Balance: ${(income - expense).toLocaleString()}\n\n` +
      `Total transactions: ${monthRows.length}`,
      { parse_mode: "Markdown", ...mainMenuKeyboard() }
    );
  });

  bot.hears("🗑️ Delete Last Entry", async (ctx) => {
    const telegramId = String(ctx.from.id);

    const [last] = await db
      .select()
      .from(transactionsTable)
      .where(eq(transactionsTable.telegramId, telegramId))
      .orderBy(desc(transactionsTable.createdAt))
      .limit(1);

    if (!last) {
      await ctx.reply("No transactions found to delete.", mainMenuKeyboard());
      return;
    }

    await db.delete(transactionsTable).where(eq(transactionsTable.id, last.id));

    await ctx.reply(
      `🗑️ Deleted: *${last.description || last.category}* — ${Number(last.amount).toLocaleString()}`,
      { parse_mode: "Markdown", ...mainMenuKeyboard() }
    );
  });

  bot.on("photo", async (ctx) => {
    const telegramId = String(ctx.from.id);
    pendingPhotoUsers.set(telegramId, true);

    await ctx.reply(
      "📸 Receipt received!\n\nPlease send description, amount, and category in this format:\n\n`Lunch 35000 food`"
    );
  });

  bot.on("text", async (ctx) => {
    const telegramId = String(ctx.from.id);
    const text = ctx.message.text.trim();

    if (text.startsWith("/")) return;

    const menuTexts = ["❓ How to use the bot?", "💎 Premium", "📊 Daily Expense", "📅 Monthly Expense", "🗑️ Delete Last Entry"];
    if (menuTexts.includes(text)) return;

    if (pendingPhotoUsers.get(telegramId)) {
      pendingPhotoUsers.delete(telegramId);
      const parts = text.trim().split(/\s+/);
      if (parts.length < 2) {
        await ctx.reply("❌ Please use format: `Description Amount Category`\nExample: `Lunch 35000 food`", { parse_mode: "Markdown" });
        return;
      }
      const description = parts[0];
      const amount = parseFloat(parts[1]);
      const category = parts[2] ?? "other";

      if (isNaN(amount)) {
        await ctx.reply("❌ Invalid amount. Please try again.");
        return;
      }

      await db.insert(receiptsTable).values({
        telegramId,
        amount: String(amount),
        category,
        description,
        date: new Date(),
      });

      await db.insert(transactionsTable).values({
        telegramId,
        amount: String(amount),
        category,
        type: "expense",
        description,
        date: new Date(),
      });

      await ctx.reply(
        `✅ Receipt saved!\n\n📝 ${description}\n💰 Amount: ${amount.toLocaleString()}\n🏷️ Category: ${category}`,
        mainMenuKeyboard()
      );
      return;
    }

    const parts = text.trim().split(/\s+/);
    if (parts.length < 2) {
      await ctx.reply(
        "I didn't understand that. Send transactions like:\n`coffee 15000`\n`salary 3000000`",
        { parse_mode: "Markdown" }
      );
      return;
    }

    const description = parts.slice(0, -1).join(" ");
    const amount = parseFloat(parts[parts.length - 1]);

    if (isNaN(amount)) {
      await ctx.reply(
        "❌ Couldn't parse amount. Use format: `coffee 15000`",
        { parse_mode: "Markdown" }
      );
      return;
    }

    const type = detectType(description);
    const category = detectCategory(description);

    await db.insert(transactionsTable).values({
      telegramId,
      amount: String(amount),
      category,
      type,
      description,
      date: new Date(),
    });

    const emoji = type === "income" ? "💚" : "❤️";
    await ctx.reply(
      `${emoji} *${type === "income" ? "Income" : "Expense"} saved!*\n\n` +
      `📝 ${description}\n` +
      `💰 Amount: ${amount.toLocaleString()}\n` +
      `🏷️ Category: ${category}`,
      { parse_mode: "Markdown", ...mainMenuKeyboard() }
    );
  });

  return bot;
}

async function handlePremiumRequest(ctx: Context, plan: "1month" | "3months" | "1year") {
  await ctx.answerCbQuery();
  const telegramId = String(ctx.from!.id);

  const [settings] = await db.select().from(settingsTable).limit(1);
  const currency = settings?.currency ?? "USD";
  const priceMap = {
    "1month": parseFloat(settings?.price1Month ?? "9.99"),
    "3months": parseFloat(settings?.price3Months ?? "24.99"),
    "1year": parseFloat(settings?.price1Year ?? "79.99"),
  };
  const daysMap = { "1month": 30, "3months": 90, "1year": 365 };

  await db.insert(premiumSubscriptionsTable).values({
    telegramId,
    plan,
    durationDays: daysMap[plan],
    priceAmount: String(priceMap[plan]),
    status: "pending",
  });

  await ctx.reply(
    `💎 *Premium Request Submitted*\n\n` +
    `Plan: ${plan}\n` +
    `Amount: ${priceMap[plan]} ${currency}\n\n` +
    `Please send payment to the admin and your subscription will be activated shortly.\n\n` +
    `An admin will approve your request and activate your premium access.`,
    { parse_mode: "Markdown" }
  );
}

function mainMenuKeyboard() {
  return Markup.keyboard([
    ["❓ How to use the bot?", "💎 Premium"],
    ["📊 Daily Expense", "📅 Monthly Expense"],
    ["🗑️ Delete Last Entry"],
  ]).resize();
}
