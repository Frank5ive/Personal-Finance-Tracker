const request = require("supertest");
const jwt = require("jsonwebtoken");
const { createApp } = require("../src/app");
const { toCsv } = require("../src/utils/csv");
const { generateToken, verifyToken } = require("../src/utils/tokenService");
const { monthRange, monthKey } = require("../src/utils/dates");
const { round2 } = require("../src/utils/money");
const schemas = require("../src/schemas");

const app = createApp();
const token = generateToken({ _id: "64b7f0c2a1b2c3d4e5f60718" });
const auth = { Authorization: `Bearer ${token}` };

describe("csv", () => {
  test("quotes commas, quotes and newlines", () => {
    const out = toCsv([{ key: "a", label: "A" }], [{ a: 'x,"y"' }, { a: "line\nbreak" }]);
    expect(out).toBe('A\r\n"x,""y"""\r\n"line\nbreak"');
  });
  test("neutralises spreadsheet formulas", () => {
    expect(toCsv([{ key: "a", label: "A" }], [{ a: "=HYPERLINK(1)" }])).toBe("A\r\n'=HYPERLINK(1)");
  });
});

describe("tokens", () => {
  test("round-trips only the user id (no password hash or profile data)", () => {
    const payload = verifyToken(token);
    expect(payload.id).toBe("64b7f0c2a1b2c3d4e5f60718");
    expect(Object.keys(payload).sort()).toEqual(["exp", "iat", "id"]);
  });
  test("rejects tokens signed with another secret", () => {
    expect(() => verifyToken(jwt.sign({ id: "x" }, "other"))).toThrow();
  });
});

describe("helpers", () => {
  test("round2 avoids float drift", () => expect(round2(0.1 + 0.2)).toBe(0.3));
  test("monthRange is [start, end)", () => {
    const { start, end } = monthRange("2026-12");
    expect(start.toISOString()).toBe("2026-12-01T00:00:00.000Z");
    expect(end.toISOString()).toBe("2027-01-01T00:00:00.000Z");
    expect(monthKey(start)).toBe("2026-12");
  });
});

describe("schemas", () => {
  test("transaction rejects negative or zero amounts and bad types", () => {
    expect(schemas.transaction.safeParse({ type: "expense", amount: -5, category: "Food" }).success).toBe(false);
    expect(schemas.transaction.safeParse({ type: "gift", amount: 5, category: "Food" }).success).toBe(false);
  });
  test("transaction coerces string amount and defaults date", () => {
    const r = schemas.transaction.parse({ type: "income", amount: "12.5", category: "Salary" });
    expect(r.amount).toBe(12.5);
    expect(r.date).toBeInstanceOf(Date);
  });
  test("register enforces password length and normalises email", () => {
    expect(schemas.register.safeParse({ username: "ab", email: "a@b.co", password: "short" }).success).toBe(false);
    expect(schemas.register.parse({ username: "ab", email: "A@B.CO", password: "longenough1" }).email).toBe("a@b.co");
  });
});

describe("http layer (no database needed)", () => {
  test("health", async () => {
    expect((await request(app).get("/health")).body).toEqual({ status: "ok" });
  });
  test("unknown route -> 404", async () => {
    expect((await request(app).get("/api/nope").set(auth)).status).toBe(404);
  });
  test.each([
    ["get", "/api/transactions"],
    ["get", "/api/budgets"],
    ["get", "/api/goals"],
    ["get", "/api/reports/summary"],
    ["get", "/api/notifications"],
    ["get", "/api/user/profile"],
  ])("%s %s requires auth", async (method, url) => {
    expect((await request(app)[method](url)).status).toBe(401);
  });
  test("garbage token -> 401", async () => {
    expect((await request(app).get("/api/goals").set("Authorization", "Bearer abc")).status).toBe(401);
  });
  test("invalid body -> 400 with field details", async () => {
    const res = await request(app).post("/api/transactions").set(auth).send({ type: "expense", amount: -1, category: "" });
    expect(res.status).toBe(400);
    expect(res.body.details.length).toBeGreaterThan(0);
  });
  test("invalid id param -> 400", async () => {
    expect((await request(app).delete("/api/transactions/not-an-id").set(auth)).status).toBe(400);
  });
  test("malformed JSON -> 400", async () => {
    const res = await request(app).post("/api/auth/login").set("Content-Type", "application/json").send("{bad");
    expect(res.status).toBe(400);
  });
  test("old insecure endpoint is gone", async () => {
    expect((await request(app).get("/api/transaction/user/abc").set(auth)).status).toBe(404);
  });
});
