# Personal Finance Tracker

Track income and spending, stay inside monthly budgets, and save towards goals.

- **Backend**: Node.js 22, Express 5, MongoDB (Mongoose 9), JWT auth, Zod validation
- **Frontend**: React 19, Vite, Bootstrap 5.3 (react-bootstrap), Chart.js, light/dark mode

## Features

- Accounts with hashed passwords, JWT sessions, login rate limiting
- Transactions: add / edit / delete, search, filter by type, category and date, sort, pagination
- Categories: sensible defaults on sign-up, add / rename / delete your own
- Budgets: monthly limit per expense category, live progress, alerts at 80% and 100%
- Savings goals: target, optional deadline, add or withdraw money
- Dashboard: income, expenses, net, savings rate, change vs the previous period, monthly trend and spending breakdown
- Forecasting: expected income and expenses for this month and the next few, expected spend per category, and a month-end projection on every budget ("on track to exceed")
- Export: CSV of transactions and a PDF summary
- Per-user currency (display only) and a Bootstrap-based responsive, accessible UI

## Quick start

Prerequisites: Node.js 22.13+, and MongoDB (`docker compose up -d` starts one on `127.0.0.1:27017`).

```bash
# 1. API
cd backend
cp .env.example .env        # then set JWT_SECRET (see the comment inside)
npm install
npm run dev                 # http://localhost:3001

# 2. Web app (second terminal)
cd frontend/personal-finance-tracker-frontend
npm install
npm run dev                 # http://localhost:5173 (proxies /api to the API)
```

The API refuses to start without `JWT_SECRET` and `MONGO_URL`.

### Environment variables (backend)

| Variable | Default | Notes |
| --- | --- | --- |
| `MONGO_URL` | none, required | e.g. `mongodb://127.0.0.1:27017/personal_finance_tracker` |
| `JWT_SECRET` | none, required | long random string |
| `JWT_EXPIRES_IN` | `1d` | |
| `PORT` | `3001` | |
| `CORS_ORIGINS` | `http://localhost:5173` | comma-separated; only needed when the web app is served from another origin |

For a production build of the frontend, set `VITE_API_URL` (e.g. `https://api.example.com/api`) before `npm run build`.

## Tests

```bash
cd backend
npm test                    # unit + HTTP-layer tests (no database needed)
MONGO_URL_TEST=mongodb://127.0.0.1:27017/pft_test npm run test:integration   # full API tests; drops that database!

cd frontend/personal-finance-tracker-frontend
npm test && npm run lint && npm run build
```

Use a throwaway database name for `MONGO_URL_TEST`: the integration suite drops it.

## API overview

All routes are under `/api`. Everything except register/login needs `Authorization: Bearer <token>`.

| Area | Endpoints |
| --- | --- |
| Auth | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` |
| Profile | `GET/PUT /user/profile`, `PUT /user/password` |
| Transactions | `GET /transactions?page&limit&type&category&search&startDate&endDate&sort&order`, `POST /transactions`, `PUT/DELETE /transactions/:id` |
| Categories | `GET/POST /categories`, `PUT/DELETE /categories/:id` |
| Budgets | `GET /budgets?month=YYYY-MM`, `POST /budgets` (create or update by category), `DELETE /budgets/:id` |
| Goals | `GET/POST /goals`, `PUT/DELETE /goals/:id`, `POST /goals/:id/contribute` (negative amount withdraws) |
| Reports | `GET /reports/summary?startDate&endDate`, `GET /reports/forecast?months=1-6`, `GET /reports/export?format=csv\|pdf&startDate&endDate` |
| Notifications | `GET /notifications`, `POST /notifications/read-all`, `POST /notifications/:id/read`, `DELETE /notifications/:id` |

Errors are JSON: `{ "message": "...", "details": [...] }`.

## Project layout

```
backend/src
  app.js, server.js        app factory / entry point
  config/                  env + database connection
  middlewares/             auth, validation, error handling
  schemas.js               Zod request schemas
  models/                  Mongoose models
  controllers/, routes/    HTTP layer
  services/                budget alerts, report aggregation, forecasting
frontend/personal-finance-tracker-frontend/src
  api/                     axios client + endpoint functions
  context/                 auth, theme, toasts
  components/, pages/      UI
```

## How forecasting works

Forecasts run on **monthly totals** from your last 12 complete months (the current, partial month is never used as history). Personal data is short and noisy, so the methods are deliberately simple and explainable:

- **Under 3 months of history:** no forecast. The API returns `sufficient: false` and the UI shows how much history you have.
- **3-5 months:** the average of the last 3 months.
- **6+ months:** damped-trend exponential smoothing, so a recent rise or fall fades instead of being extrapolated forever.
- Each projection has an 80% likely range based on how much past months varied; it widens further into the future and never drops below zero.
- Months with no transactions count as zero.
- A budget's **projected month-end spend** is the larger of what you've already spent and your typical month for that category. With too little history it falls back to your daily pace once a week of the month has passed.

These are estimates from past behaviour, not financial advice or guarantees.

## Notes

- Amounts are stored as JSON numbers rounded to 2 decimals; fine for personal use, but use integer minor units if this ever handles real settlement.
- Changing the currency in Settings only changes how amounts are displayed; nothing is converted.
