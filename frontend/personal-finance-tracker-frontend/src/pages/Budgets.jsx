import { useCallback, useState } from "react";
import { Alert, Badge, Button, Card, Col, Form, InputGroup, Modal, ProgressBar, Row } from "react-bootstrap";
import * as api from "../api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useAsync } from "../hooks";
import { currentMonth, formatMoney, progressVariant } from "../utils/format";
import ConfirmModal from "../components/ConfirmModal";
import { CardSkeleton, EmptyState, ErrorAlert } from "../components/Feedback";
import PageHeader from "../components/PageHeader";

function BudgetModal({ categories, existing, onClose, onSaved }) {
  const { user } = useAuth();
  const [category, setCategory] = useState(existing?.category || "");
  const [limit, setLimit] = useState(existing?.limit ?? "");
  const [error, setError] = useState(null);
  const [validated, setValidated] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setValidated(true);
    if (!e.currentTarget.checkValidity()) return;
    try {
      await api.budgets.save({ category, limit: Number(limit) });
      onSaved();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Modal show onHide={onClose} centered>
      <Form noValidate validated={validated} onSubmit={submit}>
        <Modal.Header closeButton><Modal.Title as="h2" className="h5">{existing ? "Edit budget" : "New budget"}</Modal.Title></Modal.Header>
        <Modal.Body className="d-grid gap-3">
          {error && <Alert variant="danger" className="mb-0">{error}</Alert>}
          <Form.Group controlId="b-cat">
            <Form.Label>Category</Form.Label>
            <Form.Select required disabled={Boolean(existing)} value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">Choose…</option>
              {categories.map((c) => <option key={c.id}>{c.name}</option>)}
            </Form.Select>
          </Form.Group>
          <Form.Group controlId="b-limit">
            <Form.Label>Monthly limit</Form.Label>
            <InputGroup hasValidation>
              <InputGroup.Text>{user.currency}</InputGroup.Text>
              <Form.Control type="number" step="0.01" min="0.01" required value={limit} onChange={(e) => setLimit(e.target.value)} />
              <Form.Control.Feedback type="invalid">Enter a limit above zero.</Form.Control.Feedback>
            </InputGroup>
          </Form.Group>
        </Modal.Body>
        <Modal.Footer><Button variant="outline-secondary" onClick={onClose}>Cancel</Button><Button type="submit">Save</Button></Modal.Footer>
      </Form>
    </Modal>
  );
}

export default function Budgets() {
  const { user } = useAuth();
  const notify = useToast();
  const [month, setMonth] = useState(currentMonth());
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const money = (n) => formatMoney(n, user.currency);

  const fetchData = useCallback(async () => {
    const [budgets, categories] = await Promise.all([api.budgets.list(month), api.categories.list()]);
    return { budgets: budgets.items, categories: categories.filter((c) => c.type === "expense") };
  }, [month]);
  const { data, loading, error, reload } = useAsync(fetchData);

  const totals = data?.budgets.reduce((a, b) => ({ limit: a.limit + b.limit, spent: a.spent + b.spent }), { limit: 0, spent: 0 });
  const over = data?.budgets.filter((b) => b.percent >= 100) ?? [];
  const atRisk = data?.budgets.filter((b) => b.atRisk && b.percent < 100) ?? [];

  async function confirmDelete() {
    try {
      await api.budgets.remove(deleting.id);
      notify("Budget removed");
      setDeleting(null);
      reload();
    } catch (e) {
      notify(e.message, "danger");
    }
  }

  return (
    <>
      <PageHeader title="Budgets" subtitle="Monthly spending limits by category">
        <Form.Control type="month" aria-label="Month" value={month} max={currentMonth()} onChange={(e) => e.target.value && setMonth(e.target.value)} style={{ width: "auto" }} />
        <Button onClick={() => setEditing({})}><i className="bi bi-plus-lg me-1" />New budget</Button>
      </PageHeader>
      <ErrorAlert error={error} onRetry={reload} />
      {loading && !data && <CardSkeleton lines={5} />}

      {data && over.length > 0 && <Alert variant="danger"><i className="bi bi-exclamation-octagon me-2" />Over budget: <strong>{over.map((b) => b.category).join(", ")}</strong></Alert>}

      {data && atRisk.length > 0 && <Alert variant="warning"><i className="bi bi-graph-up-arrow me-2" />Projected to exceed by month end: <strong>{atRisk.map((b) => b.category).join(", ")}</strong></Alert>}

      {data && data.budgets.length === 0 && <Card body><EmptyState icon="pie-chart" title="No budgets yet">Pick an expense category and set a monthly limit.</EmptyState></Card>}

      {data && data.budgets.length > 0 && (
        <>
          <Card className="mb-3 shadow-sm"><Card.Body>
            <div className="d-flex justify-content-between"><span className="fw-semibold">Total</span><span>{money(totals.spent)} of {money(totals.limit)}</span></div>
            <ProgressBar className="mt-2" now={Math.min(100, (totals.spent / totals.limit) * 100)} variant={progressVariant((totals.spent / totals.limit) * 100)} aria-label="Total budget used" />
          </Card.Body></Card>
          <Row xs={1} md={2} xl={3} className="g-3">
            {data.budgets.map((b) => (
              <Col key={b.id}>
                <Card className="h-100 shadow-sm card-hover">
                  <Card.Body>
                    <div className="d-flex justify-content-between align-items-start">
                      <Card.Title as="h2" className="h6">{b.category}</Card.Title>
                      <div>
                        <Button variant="link" size="sm" className="p-0 me-2" aria-label={`Edit ${b.category} budget`} onClick={() => setEditing(b)}><i className="bi bi-pencil" /></Button>
                        <Button variant="link" size="sm" className="p-0 text-danger" aria-label={`Delete ${b.category} budget`} onClick={() => setDeleting(b)}><i className="bi bi-trash" /></Button>
                      </div>
                    </div>
                    <div className="fs-5">{money(b.spent)} <small className="text-body-secondary">/ {money(b.limit)}</small></div>
                    <ProgressBar className="my-2" now={Math.min(b.percent, 100)} variant={progressVariant(b.percent)} label={`${b.percent}%`} aria-label={`${b.category} budget used`} />
                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-1">
                      <small className={b.remaining < 0 ? "text-danger" : "text-body-secondary"}>{b.remaining < 0 ? `${money(-b.remaining)} over` : `${money(b.remaining)} left`}</small>
                      {b.atRisk && b.percent < 100 && <Badge bg="warning" text="dark"><i className="bi bi-graph-up-arrow me-1" />On track to exceed</Badge>}
                    </div>
                    {b.projected != null && <small className="text-body-secondary d-block">Projected by month end: {money(b.projected)}</small>}
                  </Card.Body>
                </Card>
              </Col>
            ))}
          </Row>
        </>
      )}

      {editing && <BudgetModal existing={editing.id ? editing : null} categories={data?.categories ?? []} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); notify("Budget saved"); reload(); }} />}
      <ConfirmModal show={Boolean(deleting)} title="Remove budget?" confirmLabel="Remove" onConfirm={confirmDelete} onCancel={() => setDeleting(null)}>
        {deleting && <>Stop tracking a limit for <strong>{deleting.category}</strong>? Your transactions are not affected.</>}
      </ConfirmModal>
    </>
  );
}
