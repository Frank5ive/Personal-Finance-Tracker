import { useState } from "react";
import { Alert, Button, Form, InputGroup, Modal, ToggleButton, ToggleButtonGroup } from "react-bootstrap";
import * as api from "../api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { toInputDate } from "../utils/format";

// Mount only while open (key it per transaction) so form state is fresh each time.
export default function TransactionModal({ transaction, categories, onClose, onSaved }) {
  const { user } = useAuth();
  const notify = useToast();
  const editing = Boolean(transaction?.id);
  const [form, setForm] = useState({
    type: transaction?.type || "expense",
    amount: transaction?.amount ?? "",
    category: transaction?.category || "",
    description: transaction?.description || "",
    date: toInputDate(transaction?.date),
  });
  const [validated, setValidated] = useState(false);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const options = categories.filter((c) => c.type === form.type);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setValidated(true);
    if (!e.currentTarget.checkValidity()) return;
    setBusy(true);
    setError(null);
    try {
      const body = { ...form, amount: Number(form.amount) };
      if (editing) await api.transactions.update(transaction.id, body);
      else await api.transactions.create(body);
      notify(editing ? "Transaction updated" : "Transaction added");
      onSaved();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Modal show onHide={onClose} centered>
      <Form noValidate validated={validated} onSubmit={submit}>
        <Modal.Header closeButton><Modal.Title as="h2" className="h5">{editing ? "Edit transaction" : "New transaction"}</Modal.Title></Modal.Header>
        <Modal.Body className="d-grid gap-3">
          {error && <Alert variant="danger" className="mb-0">{error}</Alert>}
          <ToggleButtonGroup type="radio" name="type" value={form.type} onChange={(type) => setForm((f) => ({ ...f, type, category: "" }))} className="w-100">
            <ToggleButton id="t-exp" value="expense" variant="outline-danger"><i className="bi bi-arrow-down-circle me-1" />Expense</ToggleButton>
            <ToggleButton id="t-inc" value="income" variant="outline-success"><i className="bi bi-arrow-up-circle me-1" />Income</ToggleButton>
          </ToggleButtonGroup>

          <Form.Group controlId="tx-amount">
            <Form.Label>Amount</Form.Label>
            <InputGroup hasValidation>
              <InputGroup.Text>{user.currency}</InputGroup.Text>
              <Form.Control type="number" inputMode="decimal" step="0.01" min="0.01" required autoFocus value={form.amount} onChange={set("amount")} />
              <Form.Control.Feedback type="invalid">Enter an amount above zero.</Form.Control.Feedback>
            </InputGroup>
          </Form.Group>

          <Form.Group controlId="tx-category">
            <Form.Label>Category</Form.Label>
            <Form.Select required value={form.category} onChange={set("category")}>
              <option value="">Choose…</option>
              {options.map((c) => <option key={c.id}>{c.name}</option>)}
            </Form.Select>
            <Form.Control.Feedback type="invalid">Pick a category (add more in Settings).</Form.Control.Feedback>
          </Form.Group>

          <Form.Group controlId="tx-date">
            <Form.Label>Date</Form.Label>
            <Form.Control type="date" required value={form.date} onChange={set("date")} />
          </Form.Group>

          <Form.Group controlId="tx-desc">
            <Form.Label>Note <span className="text-body-secondary">(optional)</span></Form.Label>
            <Form.Control maxLength={200} value={form.description} onChange={set("description")} />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save"}</Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}
