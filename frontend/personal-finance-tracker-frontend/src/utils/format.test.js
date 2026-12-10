import { formatMoney, formatDate, progressVariant, toInputDate, monthLabel } from "./format";

test("formatMoney handles valid and invalid currency codes", () => {
  expect(formatMoney(1234.5, "USD")).toMatch(/1,234\.50/);
  expect(formatMoney(5, "NOPE!")).toBe("NOPE! 5.00");
  expect(formatMoney(48500, "USD")).toMatch(/48,500$/);
  expect(formatMoney(40.5, "USD")).toMatch(/40\.50$/);
});

test("progressVariant thresholds", () => {
  expect([progressVariant(10), progressVariant(80), progressVariant(100)]).toEqual(["success", "warning", "danger"]);
});

test("date helpers", () => {
  expect(toInputDate("2026-12-05T10:00:00Z")).toBe("2026-12-05");
  expect(monthLabel("2026-12")).toMatch(/Dec/);
});

test("formatDate omits the current year only", () => {
  const thisYear = `${new Date().getUTCFullYear()}-03-05T00:00:00Z`;
  expect(formatDate(thisYear)).not.toMatch(/20\d\d/);
  expect(formatDate("2001-03-05T00:00:00Z")).toMatch(/2001/);
});
