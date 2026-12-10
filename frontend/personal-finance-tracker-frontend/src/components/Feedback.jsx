import { Alert, Button, Card, Placeholder, Spinner } from "react-bootstrap";

export const PageSpinner = () => (
  <div className="d-flex justify-content-center align-items-center" style={{ minHeight: "60vh" }}>
    <Spinner animation="border" role="status" variant="primary">
      <span className="visually-hidden">Loading…</span>
    </Spinner>
  </div>
);

export const CardSkeleton = ({ lines = 4 }) => (
  <Card body aria-busy="true">
    <Placeholder as="div" animation="glow">
      {Array.from({ length: lines }, (_, i) => (
        <Placeholder key={i} xs={i % 2 ? 8 : 12} className="d-block mb-2" />
      ))}
    </Placeholder>
  </Card>
);

export const ErrorAlert = ({ error, onRetry }) =>
  error ? (
    <Alert variant="danger" className="d-flex justify-content-between align-items-center">
      <span><i className="bi bi-exclamation-triangle me-2" />{error}</span>
      {onRetry && <Button size="sm" variant="outline-danger" onClick={onRetry}>Retry</Button>}
    </Alert>
  ) : null;

export const EmptyState = ({ icon = "inbox", title, children }) => (
  <div className="text-center text-body-secondary py-5">
    <i className={`bi bi-${icon} display-4 d-block mb-2`} />
    <h2 className="h5">{title}</h2>
    <div>{children}</div>
  </div>
);
