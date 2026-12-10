import { useCallback, useState } from "react";
import { Alert, Badge, Button, Card, Col, Form, InputGroup, Modal, ProgressBar, Row } from "react-bootstrap";
import * as api from "../api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useAsync } from "../hooks";
import { daysUntil, formatDate, formatMoney, toInputDate } from "../utils/format";
import ConfirmModal from "../components/ConfirmModal";
import { CardSkeleton, EmptyState, ErrorAlert } from "../components/Feedback";
import PageHeader from "../components/PageHeader";

function GoalModal({ goal, onClose, onSaved }) {
  const { user } = useAuth();
  const [form, setForm] = useState({ name: goal?.name || "", targetAmount: goal?.targetAmount ?? "", deadline: goal?.deadline ? toInputDate(goal.deadline) : "" });
  const [validated, setValidated] = useState(false);
  const [error, setError] = useState(null);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setValidated(true);
    if (!e.currentTarget.checkValidity()) return;
    const body = { name: form.name, targetAmount: Number(form.targetAmount), ...(form.deadline && { deadline: form.deadline }) };
    try {
      await (goal ? api.goals.update(goal.id, body) : api.goals.create(body));
      onSaved();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Modal show onHide={onClose} centered>
      <Form noValidate validated={validated} onSubmit={submit}>
        <Modal.Header closeButton><Modal.Title as="h2" className="h5">{goal ? "Edit goal" : "New goal"}</Modal.Title></Modal.Header>
        <Modal.Body className="d-grid gap-3">
          {error && <Alert variant="danger" className="mb-0">{error}</Alert>}
          <Form.Group controlId="g-name"><Form.Label>Name</Form.Label><Form.Control required maxLength={80} placeholder="e.g. Emergency fund" value={form.name} onChange={set("name")} /></Form.Group>
          <Form.Group controlId="g-target">
            <Form.Label>Target</Form.Label>
            <InputGroup hasValidation><InputGroup.Text>{user.currency}</InputGroup.Text>
              <Form.Control type="number" step="0.01" min="0.01" required value={form.targetAmount} onChange={set("targetAmount")} />
              <Form.Control.Feedback type="invalid">Enter a target above zero.</Form.Control.Feedback></InputGroup>
          </Form.Group>
          <Form.Group controlId="g-deadline"><Form.Label>Deadline <span className="text-body-secondary">(optional)</span></Form.Label><Form.Control type="date" value={form.deadline} onChange={set("deadline")} /></Form.Group>
        </Modal.Body>
        <Modal.Footer><Button variant="outline-secondary" onClick={onClose}>Cancel</Button><Button type="submit">Save</Button></Modal.Footer>
      </Form>
    </Modal>
  );
}

function ContributeModal({ goal, onClose, onSaved }) {
  const { user } = useAuth();
  const [mode, setMode] = useState("add");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState(null);

  async function submit(e) {
    e.preventDefault();
    if (!(Number(amount) > 0)) return setError("Enter an amount above zero.");
    try {
      await api.goals.contribute(goal.id, mode === "add" ? Number(amount) : -Number(amount));
      onSaved();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Modal show onHide={onClose} centered size="sm">
      <Form onSubmit={submit} noValidate>
        <Modal.Header closeButton><Modal.Title as="h2" className="h5">{goal.name}</Modal.Title></Modal.Header>
        <Modal.Body className="d-grid gap-3">
          {error && <Alert variant="danger" className="mb-0">{error}</Alert>}
          <Form.Select aria-label="Action" value={mode} onChange={(e) => setMode(e.target.value)}><option value="add">Add money</option><option value="withdraw">Withdraw money</option></Form.Select>
          <InputGroup><InputGroup.Text>{user.currency}</InputGroup.Text><Form.Control type="number" step="0.01" min="0.01" autoFocus aria-label="Amount" value={amount} onChange={(e) => setAmount(e.target.value)} /></InputGroup>
        </Modal.Body>
        <Modal.Footer><Button type="submit" className="w-100">Confirm</Button></Modal.Footer>
      </Form>
    </Modal>
  );
}

export default function Goals() {
  const { user } = useAuth();
  const notify = useToast();
  const [editing, setEditing] = useState(null);
  const [funding, setFunding] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const money = (n) => formatMoney(n, user.currency);
  const fetchGoals = useCallback(() => api.goals.list(), []);
  const { data: goals, loading, error, reload } = useAsync(fetchGoals);

  async function confirmDelete() {
    try {
      await api.goals.remove(deleting.id);
      notify("Goal deleted");
      setDeleting(null);
      reload();
    } catch (e) {
      notify(e.message, "danger");
    }
  }

  return (
    <>
      <PageHeader title="Savings goals" subtitle="Save towards something specific">
        <Button onClick={() => setEditing({})}><i className="bi bi-plus-lg me-1" />New goal</Button>
      </PageHeader>
      <ErrorAlert error={error} onRetry={reload} />
      {loading && !goals && <CardSkeleton lines={4} />}
      {goals?.length === 0 && <Card body><EmptyState icon="bullseye" title="No goals yet">A laptop, a trip, an emergency fund: set a target and start saving.</EmptyState></Card>}

      <Row xs={1} md={2} xl={3} className="g-3">
        {goals?.map((g) => {
          const pct = Math.min(100, Math.round((g.savedAmount / g.targetAmount) * 100));
          const done = g.savedAmount >= g.targetAmount;
          const days = g.deadline ? daysUntil(g.deadline) : null;
          return (
            <Col key={g.id}>
              <Card className="h-100 shadow-sm card-hover">
                <Card.Body>
                  <div className="d-flex justify-content-between align-items-start">
                    <Card.Title as="h2" className="h5">{g.name} {done && <Badge bg="success"><i className="bi bi-check-lg" /> Reached</Badge>}</Card.Title>
                    <div className="text-nowrap">
                      <Button variant="link" size="sm" className="p-0 me-2" aria-label={`Edit ${g.name}`} onClick={() => setEditing(g)}><i className="bi bi-pencil" /></Button>
                      <Button variant="link" size="sm" className="p-0 text-danger" aria-label={`Delete ${g.name}`} onClick={() => setDeleting(g)}><i className="bi bi-trash" /></Button>
                    </div>
                  </div>
                  <div className="fs-5">{money(g.savedAmount)} <small className="text-body-secondary">of {money(g.targetAmount)}</small></div>
                  <ProgressBar className="my-2" now={pct} variant={done ? "success" : "primary"} label={`${pct}%`} aria-label={`${g.name} progress`} />
                  {g.deadline && <small className={days < 0 && !done ? "text-danger" : "text-body-secondary"}><i className="bi bi-calendar-event me-1" />{formatDate(g.deadline)}{!done && (days >= 0 ? ` · ${days} days left` : " · overdue")}</small>}
                </Card.Body>
                <Card.Footer className="bg-transparent"><Button size="sm" variant="outline-primary" className="w-100" onClick={() => setFunding(g)}><i className="bi bi-piggy-bank me-1" />Add or withdraw</Button></Card.Footer>
              </Card>
            </Col>
          );
        })}
      </Row>

      {editing && <GoalModal goal={editing.id ? editing : null} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); notify("Goal saved"); reload(); }} />}
      {funding && <ContributeModal goal={funding} onClose={() => setFunding(null)} onSaved={() => { setFunding(null); notify("Savings updated"); reload(); }} />}
      <ConfirmModal show={Boolean(deleting)} title="Delete goal?" onConfirm={confirmDelete} onCancel={() => setDeleting(null)}>{deleting && <>Delete <strong>{deleting.name}</strong> and its progress?</>}</ConfirmModal>
    </>
  );
}
