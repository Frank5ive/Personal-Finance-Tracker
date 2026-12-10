// Minimal RFC 4180 CSV writer with spreadsheet formula-injection protection.
function cell(value) {
  let s = value instanceof Date ? value.toISOString().slice(0, 10) : String(value ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function toCsv(columns, rows) {
  const header = columns.map((c) => cell(c.label)).join(",");
  const lines = rows.map((r) => columns.map((c) => cell(r[c.key])).join(","));
  return [header, ...lines].join("\r\n");
}

module.exports = { toCsv };
