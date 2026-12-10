import { useCallback, useEffect, useState } from "react";
import { Badge, Button, Card, Col, Dropdown, Form, InputGroup, Pagination, Row, Table } from "react-bootstrap";
import * as api from "../api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useAsync } from "../hooks";
import { formatDate, formatMoney } from "../utils/format";
import ConfirmModal from "../components/ConfirmModal";
import { CardSkeleton, EmptyState, ErrorAlert } from "../components/Feedback";
import PageHeader from "../components/PageHeader";
import TransactionModal from "../components/TransactionModal";

const EMPTY = { search: "", type: "", category: "", startDate: "", endDate: "" };

export default function Transactions() {
  const { user } = useAuth();
  const notify = useToast();
  const [filters, setFilters] = useState(EMPTY);
  const [debounced, setDebounced] = useState(EMPTY);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState({ sort: "date", order: "desc" });
  const [editing, setEditing] = useState(null); // null | {} (new) | transaction
  const [deleting, setDeleting] = useState(null);

  // Debounce typing so we don't query on every keystroke.
  useEffect(() => {
    const t = setTimeout(() => { setDebounced(filters); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [filters]);

  const fetchData = useCallback(async () => {
    const [list, categories] = await Promise.all([api.transactions.list({ ...debounced, ...sort, page, limit: 15 }), api.categories.list()]);
    return { list, categories };
  }, [debounced, sort, page]);
  const { data, loading, error, reload } = useAsync(fetchData);

  const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }));
  const toggleSort = (key) => setSort((s) => ({ sort: key, order: s.sort === key && s.order === "desc" ? "asc" : "desc" }));
  const sortIcon = (key) => (sort.sort === key ? <i className={`bi bi-caret-${sort.order === "desc" ? "down" : "up"}-fill ms-1`} /> : null);
  const money = (n) => formatMoney(n, user.currency);
  const hasFilters = Object.values(filters).some(Boolean);

  async function confirmDelete() {
    try {
      await api.transactions.remove(deleting.id);
      notify("Transaction deleted");
      setDeleting(null);
      reload();
    } catch (e) {
      notify(e.message, "danger");
    }
  }

  const exportFile = (format) =>
    api.reports.download(format, { startDate: filters.startDate, endDate: filters.endDate }).catch((e) => notify(e.message, "danger"));

  const list = data?.list;
  return (
    <>
      <PageHeader title="Transactions" subtitle={list ? `${list.total} found` : " "}>
        <Dropdown align="end">
          <Dropdown.Toggle variant="outline-secondary"><i className="bi bi-download me-1" />Export</Dropdown.Toggle>
          <Dropdown.Menu>
            <Dropdown.Item onClick={() => exportFile("csv")}>CSV (spreadsheet)</Dropdown.Item>
            <Dropdown.Item onClick={() => exportFile("pdf")}>PDF summary</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
        <Button onClick={() => setEditing({})}><i className="bi bi-plus-lg me-1" />Add</Button>
      </PageHeader>

      <Card className="mb-3 shadow-sm">
        <Card.Body>
          <Row className="g-2">
            <Col md={12} lg={4}>
              <InputGroup><InputGroup.Text><i className="bi bi-search" /></InputGroup.Text>
                <Form.Control type="search" placeholder="Search notes" aria-label="Search notes" value={filters.search} onChange={set("search")} /></InputGroup>
            </Col>
            <Col xs={6} lg={2}>
              <Form.Select aria-label="Type" value={filters.type} onChange={set("type")}>
                <option value="">All types</option><option value="income">Income</option><option value="expense">Expense</option>
              </Form.Select>
            </Col>
            <Col xs={6} lg={2}>
              <Form.Select aria-label="Category" value={filters.category} onChange={set("category")}>
                <option value="">All categories</option>
                {[...new Set((data?.categories ?? []).map((c) => c.name))].map((n) => <option key={n}>{n}</option>)}
              </Form.Select>
            </Col>
            <Col xs={6} lg={2}><Form.Control type="date" aria-label="From date" value={filters.startDate} onChange={set("startDate")} /></Col>
            <Col xs={6} lg={2}><Form.Control type="date" aria-label="To date" value={filters.endDate} onChange={set("endDate")} /></Col>
          </Row>
          {hasFilters && <Button variant="link" size="sm" className="px-0 mt-2" onClick={() => setFilters(EMPTY)}>Clear filters</Button>}
        </Card.Body>
      </Card>

      <ErrorAlert error={error} onRetry={reload} />
      {loading && !data && <CardSkeleton lines={6} />}

      {list && (
        <Card className="shadow-sm">
          {list.items.length === 0 ? (
            <Card.Body><EmptyState icon="receipt" title={hasFilters ? "No matches" : "No transactions yet"}>{hasFilters ? "Try changing your filters." : "Add your first one to get started."}</EmptyState></Card.Body>
          ) : (
            <Table responsive hover size="sm" className="mb-0" aria-busy={loading}>
              <thead>
                <tr>
                  <th className="sortable text-nowrap" onClick={() => toggleSort("date")}>Date{sortIcon("date")}</th>
                  <th>Category</th>
                  <th className="d-none d-md-table-cell">Note</th>
                  <th className="sortable text-end" onClick={() => toggleSort("amount")}>Amount{sortIcon("amount")}</th>
                  <th className="text-end"><span className="visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {list.items.map((t) => (
                  <tr key={t.id}>
                    <td className="text-nowrap">{formatDate(t.date)}</td>
                    <td><Badge bg={t.type === "income" ? "success-subtle" : "danger-subtle"} text={t.type === "income" ? "success-emphasis" : "danger-emphasis"}>{t.category}</Badge></td>
                    <td className="d-none d-md-table-cell text-body-secondary">{t.description}</td>
                    <td className={`text-end text-nowrap fw-semibold ${t.type === "income" ? "text-success" : "text-danger"}`}>{t.type === "income" ? "+" : "−"}{money(t.amount)}</td>
                    <td className="text-end text-nowrap">
                      <Button variant="link" size="sm" className="px-1" aria-label="Edit" onClick={() => setEditing(t)}><i className="bi bi-pencil" /></Button>
                      <Button variant="link" size="sm" className="text-danger px-1" aria-label="Delete" onClick={() => setDeleting(t)}><i className="bi bi-trash" /></Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
          {list.pages > 1 && (
            <Card.Footer className="d-flex justify-content-center bg-transparent">
              <Pagination className="mb-0" size="sm">
                <Pagination.Prev disabled={page <= 1} onClick={() => setPage(page - 1)} />
                <Pagination.Item active>{page} / {list.pages}</Pagination.Item>
                <Pagination.Next disabled={page >= list.pages} onClick={() => setPage(page + 1)} />
              </Pagination>
            </Card.Footer>
          )}
        </Card>
      )}

      {editing && (
        <TransactionModal key={editing.id || "new"} transaction={editing} categories={data?.categories ?? []} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />
      )}
      <ConfirmModal show={Boolean(deleting)} title="Delete transaction?" onConfirm={confirmDelete} onCancel={() => setDeleting(null)}>
        {deleting && <>This removes <strong>{money(deleting.amount)}</strong> ({deleting.category}) permanently.</>}
      </ConfirmModal>
    </>
  );
}
