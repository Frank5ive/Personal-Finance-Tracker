import { useCallback, useState } from "react";
import { Alert, Button, Card, Col, Form, InputGroup, ListGroup, Row, Tab, Tabs } from "react-bootstrap";
import * as api from "../api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useAsync } from "../hooks";
import ConfirmModal from "../components/ConfirmModal";
import { ErrorAlert } from "../components/Feedback";
import PageHeader from "../components/PageHeader";

const CURRENCIES = ["MWK", "USD", "EUR", "GBP", "ZAR", "KES", "TZS", "ZMW", "NGN", "INR"];

function Profile() {
  const { user, setUser } = useAuth();
  const notify = useToast();
  const [form, setForm] = useState({ username: user.username, email: user.email, currency: user.currency, notifications: user.notifications });
  const [error, setError] = useState(null);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setError(null);
    try {
      const res = await api.user.update(form);
      setUser(res.user);
      notify("Profile saved");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Form onSubmit={submit} className="d-grid gap-3" style={{ maxWidth: 480 }}>
      {error && <Alert variant="danger" className="mb-0">{error}</Alert>}
      <Form.Group controlId="p-name"><Form.Label>Name</Form.Label><Form.Control required minLength={2} value={form.username} onChange={set("username")} /></Form.Group>
      <Form.Group controlId="p-email"><Form.Label>Email</Form.Label><Form.Control type="email" required value={form.email} onChange={set("email")} /></Form.Group>
      <Form.Group controlId="p-cur"><Form.Label>Currency</Form.Label>
        <Form.Select value={form.currency} onChange={set("currency")}>{[...new Set([form.currency, ...CURRENCIES])].map((c) => <option key={c}>{c}</option>)}</Form.Select>
        <Form.Text>Changes how amounts are displayed. Existing amounts are not converted.</Form.Text></Form.Group>
      <Form.Check type="switch" id="p-notif" label="Budget alerts (at 80% and 100%)" checked={form.notifications} onChange={set("notifications")} />
      <div><Button type="submit">Save changes</Button></div>
    </Form>
  );
}

function Password() {
  const notify = useToast();
  const [form, setForm] = useState({ currentPassword: "", newPassword: "" });
  const [error, setError] = useState(null);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setError(null);
    try {
      await api.user.changePassword(form);
      setForm({ currentPassword: "", newPassword: "" });
      notify("Password updated");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Form onSubmit={submit} className="d-grid gap-3" style={{ maxWidth: 480 }}>
      {error && <Alert variant="danger" className="mb-0">{error}</Alert>}
      <Form.Group controlId="pw-cur"><Form.Label>Current password</Form.Label><Form.Control type="password" required autoComplete="current-password" value={form.currentPassword} onChange={set("currentPassword")} /></Form.Group>
      <Form.Group controlId="pw-new"><Form.Label>New password</Form.Label><Form.Control type="password" required minLength={8} autoComplete="new-password" value={form.newPassword} onChange={set("newPassword")} /><Form.Text>At least 8 characters.</Form.Text></Form.Group>
      <div><Button type="submit">Update password</Button></div>
    </Form>
  );
}

function Categories() {
  const notify = useToast();
  const fetchCats = useCallback(() => api.categories.list(), []);
  const { data, error, reload } = useAsync(fetchCats);
  const [form, setForm] = useState({ name: "", type: "expense" });
  const [deleting, setDeleting] = useState(null);

  async function add(e) {
    e.preventDefault();
    try {
      await api.categories.create(form);
      setForm((f) => ({ ...f, name: "" }));
      reload();
    } catch (err) {
      notify(err.message, "danger");
    }
  }

  async function confirmDelete() {
    try {
      await api.categories.remove(deleting.id);
      notify("Category deleted");
      reload();
    } catch (err) {
      notify(err.message, "warning");
    }
    setDeleting(null);
  }

  return (
    <>
      <ErrorAlert error={error} onRetry={reload} />
      <Form onSubmit={add} className="mb-4" style={{ maxWidth: 520 }}>
        <InputGroup>
          <Form.Control required maxLength={60} placeholder="New category name" aria-label="Category name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Form.Select aria-label="Category type" style={{ maxWidth: 130 }} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="expense">Expense</option><option value="income">Income</option></Form.Select>
          <Button type="submit"><i className="bi bi-plus-lg" /><span className="visually-hidden">Add</span></Button>
        </InputGroup>
      </Form>
      <Row className="g-3">
        {["expense", "income"].map((type) => (
          <Col md={6} key={type}>
            <Card>
              <Card.Header className="bg-transparent fw-semibold text-capitalize">{type} categories</Card.Header>
              <ListGroup variant="flush">
                {data?.filter((c) => c.type === type).map((c) => (
                  <ListGroup.Item key={c.id} className="d-flex justify-content-between align-items-center">
                    {c.name}
                    <Button variant="link" size="sm" className="text-danger p-0" aria-label={`Delete ${c.name}`} onClick={() => setDeleting(c)}><i className="bi bi-trash" /></Button>
                  </ListGroup.Item>
                ))}
              </ListGroup>
            </Card>
          </Col>
        ))}
      </Row>
      <ConfirmModal show={Boolean(deleting)} title="Delete category?" onConfirm={confirmDelete} onCancel={() => setDeleting(null)}>
        {deleting && <>Delete <strong>{deleting.name}</strong>? Categories that still have transactions can't be deleted.</>}
      </ConfirmModal>
    </>
  );
}

export default function Settings() {
  return (
    <>
      <PageHeader title="Settings" />
      <Tabs defaultActiveKey="profile" className="mb-4" mountOnEnter>
        <Tab eventKey="profile" title={<><i className="bi bi-person me-1" />Profile</>}><Profile /></Tab>
        <Tab eventKey="categories" title={<><i className="bi bi-tags me-1" />Categories</>}><Categories /></Tab>
        <Tab eventKey="security" title={<><i className="bi bi-shield-lock me-1" />Password</>}><Password /></Tab>
      </Tabs>
    </>
  );
}
