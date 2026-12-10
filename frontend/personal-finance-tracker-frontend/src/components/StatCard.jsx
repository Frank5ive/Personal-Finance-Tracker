import { Badge, Card } from "react-bootstrap";

// change: percent vs previous period (null = no data). invert: a rise is bad (expenses).
export default function StatCard({ label, value, icon, variant = "primary", change, invert = false, hint }) {
  const good = change == null ? null : invert ? change <= 0 : change >= 0;
  return (
    <Card className="h-100 shadow-sm">
      <Card.Body className="d-flex align-items-center gap-3">
        <span className={`stat-icon bg-${variant}-subtle text-${variant}-emphasis`}><i className={`bi bi-${icon}`} /></span>
        <div className="min-w-0">
          <div className="text-body-secondary small">{label}</div>
          <div className="fs-4 fw-semibold text-truncate">{value}</div>
          {change != null && (
            <Badge bg={good ? "success" : "danger"} pill>
              <i className={`bi bi-arrow-${change >= 0 ? "up" : "down"}-short`} />{Math.abs(change)}% vs prev.
            </Badge>
          )}
          {hint && <div className="small text-body-secondary">{hint}</div>}
        </div>
      </Card.Body>
    </Card>
  );
}
