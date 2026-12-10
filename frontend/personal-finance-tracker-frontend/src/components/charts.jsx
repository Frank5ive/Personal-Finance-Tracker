import { ArcElement, BarElement, CategoryScale, Chart as ChartJS, Legend, LinearScale, Tooltip } from "chart.js";
import { Bar, Doughnut } from "react-chartjs-2";
import { useTheme } from "../context/ThemeContext";
import { monthLabel } from "../utils/format";

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Legend, Tooltip);

const PALETTE = ["#0d6efd", "#20c997", "#ffc107", "#dc3545", "#6f42c1", "#fd7e14", "#0dcaf0", "#198754", "#d63384", "#6c757d"];

function useColors() {
  const { theme } = useTheme();
  return theme === "dark" ? { text: "#dee2e6", grid: "rgba(255,255,255,.1)" } : { text: "#495057", grid: "rgba(0,0,0,.08)" };
}

export function MonthlyChart({ monthly }) {
  const c = useColors();
  const data = {
    labels: monthly.map((m) => monthLabel(m.month)),
    datasets: [
      { label: "Income", data: monthly.map((m) => m.income), backgroundColor: "#198754", borderRadius: 4 },
      { label: "Expenses", data: monthly.map((m) => m.expenses), backgroundColor: "#dc3545", borderRadius: 4 },
    ],
  };
  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { labels: { color: c.text } } },
    scales: { x: { ticks: { color: c.text }, grid: { display: false } }, y: { beginAtZero: true, ticks: { color: c.text }, grid: { color: c.grid } } },
  };
  return <div className="chart-box"><Bar data={data} options={options} aria-label="Monthly income and expenses" role="img" /></div>;
}

export function CategoryChart({ items }) {
  const c = useColors();
  const data = {
    labels: items.map((i) => i.category),
    datasets: [{ data: items.map((i) => i.total), backgroundColor: items.map((_, i) => PALETTE[i % PALETTE.length]), borderWidth: 0 }],
  };
  const options = { responsive: true, maintainAspectRatio: false, cutout: "62%", plugins: { legend: { position: "bottom", labels: { color: c.text, boxWidth: 12 } } } };
  return <div className="chart-box"><Doughnut data={data} options={options} aria-label="Spending by category" role="img" /></div>;
}

// Last months of actuals plus projected months. Projections are drawn faded with a dashed outline,
// and the tooltip shows the 80% range.
export function ForecastChart({ history, forecast }) {
  const c = useColors();
  const past = history.slice(-5);
  const labels = [...past.map((h) => monthLabel(h.month)), ...forecast.map((f) => `${monthLabel(f.month)} (est.)`)];
  const pad = (arr) => [...Array(past.length).fill(null), ...arr];
  const actual = (key) => [...past.map((h) => h[key]), ...Array(forecast.length).fill(null)];
  const dashed = (color) => ({ borderColor: color, borderWidth: 2, borderDash: [5, 4], borderRadius: 4 });

  const data = {
    labels,
    datasets: [
      { label: "Income", data: actual("income"), backgroundColor: "#198754", borderRadius: 4, stack: "inc" },
      { label: "Income (projected)", data: pad(forecast.map((f) => f.income.value)), backgroundColor: "#19875466", ...dashed("#198754"), stack: "inc", _range: forecast.map((f) => f.income) },
      { label: "Expenses", data: actual("expenses"), backgroundColor: "#dc3545", borderRadius: 4, stack: "exp" },
      { label: "Expenses (projected)", data: pad(forecast.map((f) => f.expenses.value)), backgroundColor: "#dc354566", ...dashed("#dc3545"), stack: "exp", _range: forecast.map((f) => f.expenses) },
    ],
  };
  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { labels: { color: c.text, filter: (item) => !item.text.includes("(projected)") } },
      tooltip: {
        callbacks: {
          afterLabel: (ctx) => {
            const r = ctx.dataset._range?.[ctx.dataIndex - past.length];
            return r ? `Likely range: ${r.low.toLocaleString()} – ${r.high.toLocaleString()}` : "";
          },
        },
      },
    },
    scales: { x: { stacked: true, ticks: { color: c.text }, grid: { display: false } }, y: { beginAtZero: true, ticks: { color: c.text }, grid: { color: c.grid } } },
  };
  return <div className="chart-box"><Bar data={data} options={options} aria-label="Recent months and projected income and expenses" role="img" /></div>;
}
