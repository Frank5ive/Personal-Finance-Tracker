import { useCallback, useMemo, useState } from "react";
import { Badge, Button, ButtonGroup, Card, Col, ListGroup, ProgressBar, Row } from "react-bootstrap";
import { Link } from "react-router-dom";
import * as api from "../api";
import { useAuth } from "../context/AuthContext";
import { useAsync } from "../hooks";
import { formatDate, formatMoney, progressVariant, toInputDate } from "../utils/format";
import { CategoryChart, MonthlyChart } from "../components/charts";
import { CardSkeleton, EmptyState, ErrorAlert } from "../components/Feedback";
import Outlook from "../components/Outlook";
import PageHeader from "../components/PageHeader";
import StatCard from "../components/StatCard";
import TransactionModal from "../components/TransactionModal";

const PERIODS = {
  month: ["This month", () => { const n = new Date(); return new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), 1)); }],
  "30d": ["Last 30 days", () => new Date(Date.now() - 30 * 864e5)],
  year: ["This year", () => new Date(Date.UTC(new Date().getUTCFullYear(), 0, 1))],
};

export default function Dashboard() {
  const { user } = useAuth();
  const [period, setPeriod] = useState("month");
  const [adding, setAdding] = useState(false);
  const money = (n) => formatMoney(n, user.currency);

  const fetchAll = useCallback(async () => {
    const [summary, recent, budgets, categories, forecast] = await Promise.all([
      api.reports.summary({ startDate: toInputDate(PERIODS[period][1]()) }),
      api.transactions.list({ limit: 6 }),
      api.budgets.list(),
      api.categories.list(),
      api.reports.forecast(3),
    ]);
    return { summary, recent: recent.items, budgets: budgets.items, categories, forecast };
  }, [period]);
  const { data, loading, error, reload } = useAsync(fetchAll);

  const spending = useMemo(() => data?.summary.byCategory.filter((c) => c.type === "expense").slice(0, 8) ?? [], [data]);
  const s = data?.summary;

  return (
    <>
      <PageHeader title={`Hello, ${user.username}`} subtitle="Here's how your money is doing.">
        <ButtonGroup aria-label="Period">
          {Object.entries(PERIODS).map(([key, [label]]) => (
            <Button key={key} variant={period === key ? "primary" : "outline-primary"} size="sm" onClick={() => setPeriod(key)}>{label}</Button>
          ))}
        </ButtonGroup>
        <Button onClick={() => setAdding(true)}><i className="bi bi-plus-lg me-1" />Add transaction</Button>
      </PageHeader>

      <ErrorAlert error={error} onRetry={reload} />

      <Row xs={1} sm={2} xl={4} className="g-3 mb-4">
        {loading && !data ? Array.from({ length: 4 }, (_, i) => <Col key={i}><CardSkeleton lines={2} /></Col>) : s && (
          <>
            <Col><StatCard label="Net balance" icon="wallet2" variant={s.net >= 0 ? "primary" : "danger"} value={money(s.net)} /></Col>
            <Col><StatCard label="Income" icon="arrow-up-circle" variant="success" value={money(s.income)} change={s.changes.income} /></Col>
            <Col><StatCard label="Expenses" icon="arrow-down-circle" variant="danger" value={money(s.expenses)} change={s.changes.expenses} invert /></Col>
            <Col><StatCard label="Savings rate" icon="piggy-bank" variant="info" value={s.savingsRate == null ? "–" : `${s.savingsRate}%`} hint={s.savingsRate == null ? "Add income to see this" : "of income kept"} /></Col>
          </>
        )}
      </Row>

      {data && (
        <>
          <Row className="g-3 mb-4">
            <Col lg={7}>
              <Card className="h-100 shadow-sm">
                <Card.Header className="bg-transparent fw-semibold">Income vs expenses</Card.Header>
                <Card.Body>{s.monthly.length ? <MonthlyChart monthly={s.monthly} /> : <EmptyState icon="bar-chart" title="No data yet">Add a transaction to see your trend.</EmptyState>}</Card.Body>
              </Card>
            </Col>
            <Col lg={5}>
              <Card className="h-100 shadow-sm">
                <Card.Header className="bg-transparent fw-semibold">Where it went</Card.Header>
                <Card.Body>{spending.length ? <CategoryChart items={spending} /> : <EmptyState icon="pie-chart" title="No expenses in this period" />}</Card.Body>
              </Card>
            </Col>
          </Row>

          <Outlook data={data.forecast} />

          <Row className="g-3">
            <Col lg={6}>
              <Card className="h-100 shadow-sm">
                <Card.Header className="bg-transparent d-flex justify-content-between"><span className="fw-semibold">Budgets this month</span><Link to="/budgets">Manage</Link></Card.Header>
                <Card.Body>
                  {data.budgets.length === 0 && <EmptyState icon="pie-chart" title="No budgets yet"><Link to="/budgets">Set your first budget</Link></EmptyState>}
                  {data.budgets.map((b) => (
                    <div key={b.id} className="mb-3">
                      <div className="d-flex justify-content-between small"><span>{b.category}</span><span>{money(b.spent)} / {money(b.limit)}</span></div>
                      <ProgressBar now={Math.min(b.percent, 100)} variant={progressVariant(b.percent)} label={`${b.percent}%`} aria-label={`${b.category} budget used`} />
                    </div>
                  ))}
                </Card.Body>
              </Card>
            </Col>
            <Col lg={6}>
              <Card className="h-100 shadow-sm">
                <Card.Header className="bg-transparent d-flex justify-content-between"><span className="fw-semibold">Recent transactions</span><Link to="/transactions">View all</Link></Card.Header>
                {data.recent.length === 0 ? <Card.Body><EmptyState icon="receipt" title="No transactions yet" /></Card.Body> : (
                  <ListGroup variant="flush">
                    {data.recent.map((t) => (
                      <ListGroup.Item key={t.id} className="d-flex justify-content-between align-items-center">
                        <div>
                          <div>{t.description || t.category} <Badge bg="secondary-subtle" text="secondary-emphasis" className="ms-1">{t.category}</Badge></div>
                          <small className="text-body-secondary">{formatDate(t.date)}</small>
                        </div>
                        <strong className={t.type === "income" ? "text-success" : "text-danger"}>{t.type === "income" ? "+" : "−"}{money(t.amount)}</strong>
                      </ListGroup.Item>
                    ))}
                  </ListGroup>
                )}
              </Card>
            </Col>
          </Row>
        </>
      )}

      {adding && <TransactionModal categories={data?.categories ?? []} onClose={() => setAdding(false)} onSaved={() => { setAdding(false); reload(); }} />}
    </>
  );
}
