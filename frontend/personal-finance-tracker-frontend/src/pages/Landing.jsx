import { useState } from "react";
import { Alert, Button, Card, Col, Container, Form, Nav, Row } from "react-bootstrap";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

const features = [
  ["wallet2", "Track every kwacha", "Log income and spending in seconds, filter and search it later."],
  ["pie-chart", "Budgets that warn you", "Set monthly limits per category and get alerts at 80% and 100%."],
  ["bullseye", "Savings goals", "Name a goal, add money as you go and watch the bar fill."],
  ["file-earmark-arrow-down", "Reports & export", "Monthly trends, category breakdowns, CSV and PDF downloads."],
];

function AuthForm({ mode }) {
  const { login, register } = useAuth();
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [validated, setValidated] = useState(false);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const signup = mode === "signup";
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setValidated(true);
    if (!e.currentTarget.checkValidity()) return;
    setBusy(true);
    setError(null);
    try {
      await (signup ? register(form) : login({ email: form.email, password: form.password }));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Form noValidate validated={validated} onSubmit={submit} className="d-grid gap-3">
      {error && <Alert variant="danger" className="mb-0">{error}</Alert>}
      {signup && (
        <Form.Floating>
          <Form.Control id={`${mode}-name`} placeholder="Name" required minLength={2} autoComplete="name" value={form.username} onChange={set("username")} />
          <label htmlFor={`${mode}-name`}>Your name</label>
        </Form.Floating>
      )}
      <Form.Floating>
        <Form.Control id={`${mode}-email`} type="email" placeholder="Email" required autoComplete="email" value={form.email} onChange={set("email")} />
        <label htmlFor={`${mode}-email`}>Email</label>
      </Form.Floating>
      <Form.Floating>
        <Form.Control id={`${mode}-pw`} type="password" placeholder="Password" required minLength={signup ? 8 : 1} autoComplete={signup ? "new-password" : "current-password"} value={form.password} onChange={set("password")} />
        <label htmlFor={`${mode}-pw`}>Password{signup && " (8+ characters)"}</label>
        <Form.Control.Feedback type="invalid">{signup ? "Use at least 8 characters." : "Enter your password."}</Form.Control.Feedback>
      </Form.Floating>
      <Button type="submit" size="lg" disabled={busy}>{busy ? "Please wait…" : signup ? "Create account" : "Log in"}</Button>
    </Form>
  );
}

export default function Landing() {
  const [mode, setMode] = useState("login");
  const { theme, toggle } = useTheme();

  return (
    <>
      <header className="hero py-5">
        <Container>
          <div className="d-flex justify-content-between align-items-center mb-4">
            <span className="fs-5 fw-semibold"><i className="bi bi-graph-up-arrow me-2" />Finance Tracker</span>
            <Button variant="outline-light" size="sm" onClick={toggle} aria-label="Toggle dark mode"><i className={`bi bi-${theme === "dark" ? "sun" : "moon-stars"}`} /></Button>
          </div>
          <Row className="align-items-center g-5">
            <Col lg={7}>
              <h1 className="display-4 fw-bold">Know where your money goes.</h1>
              <p className="lead">A simple personal finance tracker: log transactions, stay within budget, reach your savings goals.</p>
            </Col>
            <Col lg={5}>
              <Card className="shadow text-body">
                <Card.Header className="bg-transparent">
                  <Nav variant="pills" fill activeKey={mode} onSelect={setMode}>
                    <Nav.Item><Nav.Link eventKey="login">Log in</Nav.Link></Nav.Item>
                    <Nav.Item><Nav.Link eventKey="signup">Sign up</Nav.Link></Nav.Item>
                  </Nav>
                </Card.Header>
                <Card.Body><AuthForm key={mode} mode={mode} /></Card.Body>
              </Card>
            </Col>
          </Row>
        </Container>
      </header>
      <Container className="py-5">
        <Row xs={1} sm={2} lg={4} className="g-4">
          {features.map(([icon, title, text]) => (
            <Col key={title}>
              <Card className="h-100 border-0 bg-body-tertiary card-hover">
                <Card.Body>
                  <i className={`bi bi-${icon} fs-2 text-primary`} />
                  <Card.Title as="h2" className="h5 mt-2">{title}</Card.Title>
                  <Card.Text className="text-body-secondary">{text}</Card.Text>
                </Card.Body>
              </Card>
            </Col>
          ))}
        </Row>
      </Container>
    </>
  );
}
