import { Badge, Card, Col, ProgressBar, Row, Table } from "react-bootstrap";
import { useAuth } from "../context/AuthContext";
import { formatMoney, monthLabel } from "../utils/format";
import { ForecastChart } from "./charts";
import { EmptyState } from "./Feedback";

const METHODS = {
  average: "Based on the average of your last 3 months.",
  "damped-trend": "Based on your recent trend, which is assumed to fade over time.",
};

export default function Outlook({ data }) {
  const { user } = useAuth();
  const money = (n) => formatMoney(n, user.currency);
  if (!data) return null;

  if (!data.sufficient) {
    const have = data.monthsOfHistory;
    return (
      <Card className="shadow-sm mb-4">
        <Card.Header className="bg-transparent fw-semibold"><i className="bi bi-graph-up me-2" />Outlook</Card.Header>
        <Card.Body>
          <EmptyState icon="hourglass-split" title="Not enough history to forecast yet">
            Projections need at least {data.minMonths} full months of transactions. You have {have}.
          </EmptyState>
          <ProgressBar className="mx-auto" style={{ maxWidth: 320 }} now={(Math.min(have, data.minMonths) / data.minMonths) * 100} label={`${Math.min(have, data.minMonths)} / ${data.minMonths}`} aria-label="Months of history" />
        </Card.Body>
      </Card>
    );
  }

  const watch = data.categories.filter((c) => c.value > 0).slice(0, 5);
  return (
    <Card className="shadow-sm mb-4">
      <Card.Header className="bg-transparent d-flex justify-content-between align-items-center">
        <span className="fw-semibold"><i className="bi bi-graph-up me-2" />Outlook</span>
        <small className="text-body-secondary">80% likely range shown in tooltips</small>
      </Card.Header>
      <Card.Body>
        <Row className="g-4">
          <Col xl={7}><ForecastChart history={data.history} forecast={data.forecast} /></Col>
          <Col xl={5}>
            <Table size="sm" responsive className="mb-3 align-middle">
              <thead><tr><th>Month (est.)</th><th className="text-end">Income</th><th className="text-end">Expenses</th><th className="text-end">Net</th></tr></thead>
              <tbody>
                {data.forecast.map((f) => (
                  <tr key={f.month}>
                    <td>{monthLabel(f.month)}</td>
                    <td className="text-end">{money(f.income.value)}</td>
                    <td className="text-end">{money(f.expenses.value)}</td>
                    <td className={`text-end fw-semibold ${f.net.value >= 0 ? "text-success" : "text-danger"}`}>{money(f.net.value)}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
            {watch.length > 0 && (
              <>
                <div className="small text-body-secondary mb-1">Biggest expected expenses this month</div>
                <div className="d-flex flex-wrap gap-2 mb-3">
                  {watch.map((c) => <Badge key={c.category} bg="secondary-subtle" text="secondary-emphasis" className="fw-normal">{c.category} · {money(c.value)}</Badge>)}
                </div>
              </>
            )}
            <small className="text-body-secondary">{METHODS[data.method]} Estimates, not guarantees.</small>
          </Col>
        </Row>
      </Card.Body>
    </Card>
  );
}
