const { z } = require("zod");

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
const type = z.enum(["income", "expense"]);
const amount = z.coerce.number().positive().max(1e12);
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use YYYY-MM");
const date = z.coerce.date();
const currency = z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/, "Use a 3-letter currency code");

const idParams = z.object({ id: objectId });

module.exports = {
  idParams,
  register: z.object({
    username: z.string().trim().min(2).max(50),
    email: z.email().toLowerCase(),
    password: z.string().min(8).max(128),
  }),
  login: z.object({ email: z.email().toLowerCase(), password: z.string().min(1) }),
  profile: z.object({
    username: z.string().trim().min(2).max(50).optional(),
    email: z.email().toLowerCase().optional(),
    currency: currency.optional(),
    notifications: z.boolean().optional(),
  }),
  password: z.object({ currentPassword: z.string().min(1), newPassword: z.string().min(8).max(128) }),
  transaction: z.object({
    type,
    amount,
    category: z.string().trim().min(1).max(60),
    description: z.string().trim().max(200).default(""),
    date: date.default(() => new Date()),
  }),
  transactionQuery: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    type: type.optional(),
    category: z.string().trim().optional(),
    search: z.string().trim().max(100).optional(),
    startDate: date.optional(),
    endDate: date.optional(),
    sort: z.enum(["date", "amount"]).default("date"),
    order: z.enum(["asc", "desc"]).default("desc"),
  }),
  category: z.object({ name: z.string().trim().min(1).max(60), type }),
  budget: z.object({ category: z.string().trim().min(1).max(60), limit: amount }),
  budgetQuery: z.object({ month: month.optional() }),
  goal: z.object({
    name: z.string().trim().min(1).max(80),
    targetAmount: amount,
    deadline: date.optional(),
  }),
  contribution: z.object({ amount: z.coerce.number().min(-1e12).max(1e12).refine((n) => n !== 0, "Cannot be zero") }),
  forecastQuery: z.object({ months: z.coerce.number().int().min(1).max(6).default(3) }),
  periodQuery: z.object({ startDate: date.optional(), endDate: date.optional() }),
  exportQuery: z.object({
    startDate: date.optional(),
    endDate: date.optional(),
    format: z.enum(["csv", "pdf"]).default("csv"),
  }),
};
