const PDFDocument = require("pdfkit");
const Transaction = require("../models/Transaction");
const User = require("../models/User");
const { buildSummary, resolvePeriod } = require("../services/reportService");
const { buildForecast } = require("../services/forecastService");
const { toCsv } = require("../utils/csv");

exports.summary = async (req, res) => {
  res.json(await buildSummary(req.user.id, req.valid.query));
};

exports.forecast = async (req, res) => {
  res.json(await buildForecast(req.user.id, { months: req.valid.query.months }));
};

// Download transactions for a period as CSV, or a one-page PDF summary.
exports.exportReport = async (req, res) => {
  const { format, ...range } = req.valid.query;
  const { start, end } = resolvePeriod(range);
  const label = `${start.toISOString().slice(0, 10)}_to_${end.toISOString().slice(0, 10)}`;

  if (format === "csv") {
    const rows = await Transaction.find({ userId: req.user.id, date: { $gte: start, $lte: end } }).sort({ date: 1 }).lean();
    const csv = toCsv(
      [
        { key: "date", label: "Date" },
        { key: "type", label: "Type" },
        { key: "category", label: "Category" },
        { key: "description", label: "Description" },
        { key: "amount", label: "Amount" },
      ],
      rows
    );
    res.type("text/csv").attachment(`transactions_${label}.csv`).send(csv);
    return;
  }

  const [summary, user] = await Promise.all([buildSummary(req.user.id, range), User.findById(req.user.id)]);
  const money = (n) => `${user.currency} ${n.toLocaleString("en-US", { minimumFractionDigits: 2 })}`;

  res.type("application/pdf").attachment(`summary_${label}.pdf`);
  const doc = new PDFDocument({ margin: 50 });
  doc.pipe(res);
  doc.fontSize(20).text("Financial summary", { align: "center" });
  doc.fontSize(10).fillColor("#666").text(`${label.replace("_to_", " to ")}`, { align: "center" }).moveDown();
  doc.fillColor("#000").fontSize(12);
  doc.text(`Income: ${money(summary.income)}`).text(`Expenses: ${money(summary.expenses)}`).text(`Net: ${money(summary.net)}`);
  if (summary.savingsRate !== null) doc.text(`Savings rate: ${summary.savingsRate}%`);
  doc.moveDown().fontSize(14).text("Spending by category").fontSize(11).moveDown(0.5);
  const expenses = summary.byCategory.filter((c) => c.type === "expense");
  const max = Math.max(1, ...expenses.map((c) => c.total));
  for (const c of expenses) {
    const y = doc.y;
    doc.text(c.category, 50, y, { width: 140 });
    doc.rect(195, y + 2, Math.max(2, (c.total / max) * 200), 9).fill("#0d6efd");
    doc.fillColor("#000").text(money(c.total), 410, y, { width: 140, align: "right" });
    doc.y = y + 18;
  }
  doc.end();
};
