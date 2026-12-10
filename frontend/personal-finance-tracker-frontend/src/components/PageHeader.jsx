export default function PageHeader({ title, subtitle, children }) {
  return (
    <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-4">
      <div>
        <h1 className="h3 mb-0">{title}</h1>
        {subtitle && <p className="text-body-secondary mb-0">{subtitle}</p>}
      </div>
      <div className="d-flex flex-wrap gap-2">{children}</div>
    </div>
  );
}
