# Workspace — Personal Finance Tracker (Telegram Bot + Mini App)

## Overview

A production-ready personal finance tracker with a Telegram bot and Telegram Mini App.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Telegram Bot**: Telegraf
- **Frontend**: React + Vite + Tailwind CSS + Recharts + Framer Motion

## Environment Variables Required

- `TELEGRAM_BOT_TOKEN` — from @BotFather on Telegram (add to enable the bot)
- `DATABASE_URL` — auto-provisioned by Replit

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/           # Express API server + Telegram bot (Telegraf)
│   │   └── src/
│   │       ├── lib/bot.ts    # Telegram bot logic (handlers, menus)
│   │       └── routes/       # REST API routes
│   └── mini-app/             # Telegram Mini App (React + Vite)
│       └── src/
│           ├── pages/        # Dashboard, History, AddTransaction
│           ├── components/   # BottomNav, UI components
│           └── hooks/        # use-telegram, use-finance
├── lib/
│   ├── api-spec/openapi.yaml # OpenAPI spec (source of truth)
│   ├── api-client-react/     # Generated React Query hooks
│   ├── api-zod/              # Generated Zod schemas
│   └── db/src/schema/        # Drizzle schema tables
│       ├── users.ts
│       ├── transactions.ts
│       ├── receipts.ts
│       ├── premium.ts
│       ├── categories.ts
│       └── settings.ts
└── scripts/
```

## Bot Features

- `/start` — registers user, asks for phone number (only once)
- Main menu buttons: How to use, Premium, Daily Expense, Monthly Expense, Delete Last Entry
- Text parsing: `coffee 15000` auto-detects income/expense type and category
- Photo receipts: send photo → bot asks for `Description Amount Category`
- Premium flow: choose plan → admin approves → access unlocked

## Mini App Pages

1. **Dashboard** — Balance, income/expense totals, category pie chart, monthly bar chart. Paywalled for free users.
2. **History** — Transaction list with month/year filters
3. **Add Transaction** — Manual entry with category, amount, description, date

## Admin Features (via API)

- `GET /api/admin/users` — list all users
- `GET /api/admin/subscriptions` — list all subscriptions
- `POST /api/admin/subscriptions/:id/approve` — approve a premium subscription
- `PATCH /api/admin/settings` — update pricing

## Adding the Bot Token

1. Message @BotFather on Telegram
2. Create a bot with `/newbot`
3. Copy the token
4. Add `TELEGRAM_BOT_TOKEN=your_token` as an environment secret
5. Restart the API Server workflow
