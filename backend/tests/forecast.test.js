const { forecastSeries, forecastFromRows, projectCategory, addMonths, monthsBetween } = require("../src/services/forecastService");

const NOW = new Date("2026-12-10T12:00:00Z"); // current month 2026-12

describe("forecastSeries", () => {
  test("refuses to forecast from fewer than 3 months", () => {
    expect(forecastSeries([100, 200])).toBeNull();
  });
  test("short history uses the 3-month average", () => {
    const f = forecastSeries([10, 100, 200, 300], 2);
    expect(f.method).toBe("average");
    expect(f.points[0].value).toBe(200);
    expect(f.points).toHaveLength(2);
  });
  test("a constant series forecasts the constant with a zero-width range", () => {
    const f = forecastSeries(Array(8).fill(500), 3);
    expect(f.method).toBe("damped-trend");
    for (const p of f.points) expect(p).toEqual({ value: 500, low: 500, high: 500 });
  });
  test("a rising series projects above the last value, but damped (no runaway)", () => {
    const values = [100, 120, 140, 160, 180, 200, 220, 240];
    const f = forecastSeries(values, 12);
    expect(f.points[0].value).toBeGreaterThan(240);
    const steps = f.points.map((p) => p.value);
    expect(steps[11] - steps[10]).toBeLessThan(steps[1] - steps[0]); // growth slows
    expect(steps[11]).toBeLessThan(240 + 20 * 12); // far below straight-line extrapolation
  });
  test("range widens with horizon and never goes negative", () => {
    const f = forecastSeries([0, 900, 50, 700, 20, 800, 10], 4);
    const widths = f.points.map((p) => p.high - p.low);
    expect(widths[3]).toBeGreaterThan(widths[0]);
    for (const p of f.points) expect(p.low).toBeGreaterThanOrEqual(0);
  });
});

describe("month helpers", () => {
  test("addMonths crosses year boundaries both ways", () => {
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(addMonths("2026-01", -1)).toBe("2025-12");
  });
  test("monthsBetween is inclusive", () => {
    expect(monthsBetween("2026-10", "2027-01")).toEqual(["2026-10", "2026-11", "2026-12", "2027-01"]);
  });
});

describe("forecastFromRows", () => {
  const row = (month, type, category, total) => ({ month, type, category, total });

  test("no data -> insufficient, empty forecast", () => {
    const f = forecastFromRows([], NOW);
    expect(f).toMatchObject({ sufficient: false, monthsOfHistory: 0, forecast: [] });
  });
  test("two months of data -> insufficient but reports how much history exists", () => {
    const f = forecastFromRows([row("2026-10", "expense", "Food", 10), row("2026-11", "expense", "Food", 20)], NOW);
    expect(f).toMatchObject({ sufficient: false, monthsOfHistory: 2, minMonths: 3 });
  });
  test("forecast starts at the current month and continues forward", () => {
    const rows = ["2026-08", "2026-09", "2026-10", "2026-11"].flatMap((m) => [row(m, "income", "Salary", 1000), row(m, "expense", "Food", 400)]);
    const f = forecastFromRows(rows, NOW, 3);
    expect(f.sufficient).toBe(true);
    expect(f.forecast.map((x) => x.month)).toEqual(["2026-12", "2027-01", "2027-02"]);
    expect(f.forecast[0].income.value).toBe(1000);
    expect(f.forecast[0].net.value).toBe(600);
  });
  test("months with no activity count as zero, not as gaps", () => {
    const rows = [row("2026-08", "expense", "Food", 300), row("2026-11", "expense", "Food", 300)];
    const f = forecastFromRows(rows, NOW);
    expect(f.history.map((h) => h.expenses)).toEqual([300, 0, 0, 300]);
    expect(f.history).toHaveLength(4);
  });
  test("current (partial) month is never part of the history", () => {
    const rows = ["2026-09", "2026-10", "2026-11"].map((m) => row(m, "expense", "Food", 100));
    expect(forecastFromRows(rows, NOW).history.map((h) => h.month)).toEqual(["2026-09", "2026-10", "2026-11"]);
  });
  test("categories are ranked by expected spend", () => {
    const rows = ["2026-09", "2026-10", "2026-11"].flatMap((m) => [row(m, "expense", "Food", 100), row(m, "expense", "Housing", 900), row(m, "income", "Salary", 2000)]);
    const f = forecastFromRows(rows, NOW);
    expect(f.categories.map((c) => c.category)).toEqual(["Housing", "Food"]);
    expect(f.categories[0].value).toBe(900);
  });
});

describe("projectCategory", () => {
  test("never projects below what is already spent", () => {
    expect(projectCategory({ spent: 500, categoryForecast: { value: 300 }, now: NOW })).toBe(500);
    expect(projectCategory({ spent: 100, categoryForecast: { value: 300 }, now: NOW })).toBe(300);
  });
  test("without history, carries the daily pace to month end after a week of data", () => {
    expect(projectCategory({ spent: 100, categoryForecast: null, now: new Date("2026-12-10T00:00:00Z") })).toBe(310); // 100/10*31
    expect(projectCategory({ spent: 100, categoryForecast: null, now: new Date("2026-12-03T00:00:00Z") })).toBe(100); // too early to extrapolate
  });
});
