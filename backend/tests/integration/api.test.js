// Full-stack tests against a real MongoDB, using Node's built-in runner
// (Jest's VM sandbox is incompatible with the MongoDB driver). Run with:
//   MONGO_URL_TEST=mongodb://127.0.0.1:27018/pft_test npm run test:integration
const { describe, test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const request = require("supertest");

const url = process.env.MONGO_URL_TEST;

// Assert that `actual` contains every key/value in `subset`.
const has = (actual, subset) => {
  for (const [k, v] of Object.entries(subset)) assert.deepEqual(actual[k], v, `field "${k}"`);
};

describe("API integration", { skip: !url && "set MONGO_URL_TEST to run" }, () => {
  let app;
  before(async () => {
    process.env.NODE_ENV = "test";
    await mongoose.connect(url);
    await mongoose.connection.dropDatabase();
    app = require("../../src/app").createApp();
    await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  });
  after(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  const signup = async (name) => {
    const res = await request(app).post("/api/auth/register").send({ username: name, email: `${name}@example.com`, password: "password123" });
    return { res, auth: { Authorization: `Bearer ${res.body.token}` } };
  };

  test("register seeds categories, never leaks password hash, login works", async () => {
    const { res, auth } = await signup("alice");
    assert.equal(res.status, 201);
    assert.doesNotMatch(JSON.stringify(res.body), /password/i);
    assert.ok((await request(app).get("/api/categories").set(auth)).body.length > 5);

    const dup = await request(app).post("/api/auth/register").send({ username: "alice", email: "alice@example.com", password: "password123" });
    assert.equal(dup.status, 409);
    assert.equal((await request(app).post("/api/auth/login").send({ email: "alice@example.com", password: "wrong-pass" })).status, 401);
    assert.equal((await request(app).post("/api/auth/login").send({ email: "nobody@example.com", password: "password123" })).status, 401);
    assert.equal((await request(app).post("/api/auth/login").send({ email: "alice@example.com", password: "password123" })).status, 200);
  });

  test("transactions: CRUD, filtering, pagination, per-user isolation", async () => {
    const { auth } = await signup("bob");
    const { auth: other } = await signup("mallory");
    const mk = (b) => request(app).post("/api/transactions").set(auth).send(b);

    await mk({ type: "income", amount: 1000, category: "Salary", date: "2026-12-01" });
    const food = await mk({ type: "expense", amount: 40.5, category: "Food", description: "Lunch (pizza)", date: "2026-12-02" });
    await mk({ type: "expense", amount: 10, category: "Transport", date: "2026-12-03" });
    assert.equal(food.status, 201);

    assert.equal((await request(app).get("/api/transactions?limit=2&type=expense").set(auth)).body.total, 2);
    assert.equal((await request(app).get("/api/transactions?search=pizza").set(auth)).body.total, 1);
    assert.equal((await request(app).get("/api/transactions?search=.*").set(auth)).body.total, 0, "regex input must be escaped");
    assert.equal((await request(app).get("/api/transactions?limit=1&page=2").set(auth)).body.items.length, 1);

    const id = food.body.id;
    assert.equal((await request(app).put(`/api/transactions/${id}`).set(other).send({ type: "expense", amount: 1, category: "Food" })).status, 404);
    assert.equal((await request(app).delete(`/api/transactions/${id}`).set(other)).status, 404);
    assert.equal((await request(app).get("/api/transactions").set(other)).body.total, 0);

    const upd = await request(app).put(`/api/transactions/${id}`).set(auth).send({ type: "expense", amount: 45, category: "Food", date: "2026-12-02" });
    assert.equal(upd.body.amount, 45);
    assert.equal((await request(app).delete(`/api/transactions/${id}`).set(auth)).status, 200);
    assert.equal((await request(app).get("/api/transactions").set(auth)).body.total, 2);
  });

  test("budgets: progress and one alert per threshold", async () => {
    const { auth } = await signup("carol");
    assert.equal((await request(app).post("/api/budgets").set(auth).send({ category: "Nope", limit: 100 })).status, 400);
    assert.equal((await request(app).post("/api/budgets").set(auth).send({ category: "Food", limit: 100 })).status, 201);

    const today = new Date().toISOString();
    for (const amount of [50, 35, 20]) {
      await request(app).post("/api/transactions").set(auth).send({ type: "expense", amount, category: "Food", date: today });
    }
    const b = await request(app).get("/api/budgets").set(auth);
    has(b.body.items[0], { category: "Food", spent: 105, remaining: -5, percent: 105 });

    const n = await request(app).get("/api/notifications").set(auth);
    assert.equal(n.body.items.length, 2, "80% and 100% alerts, each exactly once");
    assert.equal((await request(app).post("/api/notifications/read-all").set(auth)).status, 200);
    assert.equal((await request(app).get("/api/notifications").set(auth)).body.unread, 0);
  });

  test("categories: rename cascades, delete blocked when in use", async () => {
    const { auth } = await signup("dave");
    await request(app).post("/api/transactions").set(auth).send({ type: "expense", amount: 5, category: "Food" });
    const food = (await request(app).get("/api/categories").set(auth)).body.find((c) => c.name === "Food");
    assert.equal((await request(app).delete(`/api/categories/${food.id}`).set(auth)).status, 409);
    await request(app).put(`/api/categories/${food.id}`).set(auth).send({ name: "Groceries", type: "expense" });
    assert.equal((await request(app).get("/api/transactions?category=Groceries").set(auth)).body.total, 1);
  });

  test("goals: contribute and guard against overdraw", async () => {
    const { auth } = await signup("erin");
    const g = (await request(app).post("/api/goals").set(auth).send({ name: "Laptop", targetAmount: 500 })).body;
    assert.equal((await request(app).post(`/api/goals/${g.id}/contribute`).set(auth).send({ amount: 120.1 })).body.savedAmount, 120.1);
    assert.equal((await request(app).post(`/api/goals/${g.id}/contribute`).set(auth).send({ amount: -200 })).status, 400);
  });

  test("reports: summary numbers and CSV/PDF export", async () => {
    const { auth } = await signup("frank");
    const post = (b) => request(app).post("/api/transactions").set(auth).send(b);
    await post({ type: "income", amount: 2000, category: "Salary", date: "2026-11-05" });
    await post({ type: "expense", amount: 500, category: "Housing", date: "2026-11-06" });
    await post({ type: "expense", amount: 100, category: "Food", date: "2026-11-07" });

    const s = (await request(app).get("/api/reports/summary?startDate=2026-11-01&endDate=2026-11-30").set(auth)).body;
    has(s, { income: 2000, expenses: 600, net: 1400, savingsRate: 70 });
    has(s.byCategory.find((c) => c.type === "expense"), { category: "Housing", total: 500 });

    const csv = await request(app).get("/api/reports/export?format=csv&startDate=2026-11-01&endDate=2026-11-30").set(auth);
    assert.match(csv.headers["content-type"], /text\/csv/);
    assert.equal(csv.text.split("\r\n").length, 4);
    const pdf = await request(app).get("/api/reports/export?format=pdf&startDate=2026-11-01&endDate=2026-11-30").set(auth);
    assert.match(pdf.headers["content-type"], /pdf/);
  });

  // Date in the middle of a month `back` months before now (UTC).
  const monthsAgo = (back) => {
    const n = new Date();
    return new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth() - back, 15)).toISOString();
  };

  test("forecast: insufficient history is reported, enough history is projected", async () => {
    const { auth: fresh } = await signup("gina");
    const none = (await request(app).get("/api/reports/forecast").set(fresh)).body;
    has(none, { sufficient: false, monthsOfHistory: 0 });

    const { auth: short } = await signup("henry-short");
    for (const back of [2, 1]) await request(app).post("/api/transactions").set(short).send({ type: "expense", amount: 100, category: "Food", date: monthsAgo(back) });
    has((await request(app).get("/api/reports/forecast").set(short)).body, { sufficient: false, monthsOfHistory: 2 });

    const { auth } = await signup("henry");
    const post = (b) => request(app).post("/api/transactions").set(auth).send(b);

    for (const back of [4, 3, 2, 1]) {
      await post({ type: "income", amount: 3000, category: "Salary", date: monthsAgo(back) });
      await post({ type: "expense", amount: 1000, category: "Housing", date: monthsAgo(back) });
      await post({ type: "expense", amount: 400, category: "Food", date: monthsAgo(back) });
    }
    const f = (await request(app).get("/api/reports/forecast?months=2").set(auth)).body;
    assert.equal(f.sufficient, true);
    assert.equal(f.forecast.length, 2);
    assert.equal(f.forecast[0].month, new Date().toISOString().slice(0, 7));
    assert.equal(f.forecast[0].income.value, 3000);
    assert.equal(f.forecast[0].expenses.value, 1400);
    assert.equal(f.categories[0].category, "Housing");
    assert.equal((await request(app).get("/api/reports/forecast?months=99").set(auth)).status, 400);
    assert.equal((await request(app).get("/api/reports/forecast")).status, 401);
  });

  test("budgets: projected month-end spend and at-risk flag", async () => {
    const { auth } = await signup("irene");
    const post = (b) => request(app).post("/api/transactions").set(auth).send(b);
    for (const back of [3, 2, 1]) await post({ type: "expense", amount: 400, category: "Food", date: monthsAgo(back) });
    await request(app).post("/api/budgets").set(auth).send({ category: "Food", limit: 300 });
    await request(app).post("/api/budgets").set(auth).send({ category: "Transport", limit: 300 });

    const items = (await request(app).get("/api/budgets").set(auth)).body.items;
    const food = items.find((b) => b.category === "Food");
    const transport = items.find((b) => b.category === "Transport");
    assert.equal(food.projected, 400, "typical month (400) beats the 0 spent so far");
    assert.equal(food.atRisk, true);
    assert.equal(food.percent, 0, "not over budget yet, only projected to be");
    assert.equal(transport.atRisk, false);

    const past = (await request(app).get(`/api/budgets?month=${monthsAgo(1).slice(0, 7)}`).set(auth)).body.items[0];
    assert.equal(past.projected, undefined, "no projection for past months");
  });
});
