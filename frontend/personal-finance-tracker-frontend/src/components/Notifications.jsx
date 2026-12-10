import { useCallback, useEffect, useState } from "react";
import { Badge, Button, Dropdown } from "react-bootstrap";
import * as api from "../api";

export default function Notifications() {
  const [data, setData] = useState({ items: [], unread: 0 });

  const load = useCallback(() => api.notifications.list().then(setData).catch(() => {}), []);
  useEffect(() => {
    load();
    const t = setInterval(load, 60_000);
    return () => clearInterval(t);
  }, [load]);

  const markAll = async () => {
    await api.notifications.readAll();
    load();
  };

  return (
    <Dropdown align="end" onToggle={(open) => open && load()}>
      <Dropdown.Toggle variant="outline-secondary" size="sm" className="position-relative" aria-label={`Notifications, ${data.unread} unread`}>
        <i className="bi bi-bell" />
        {data.unread > 0 && <Badge bg="danger" pill className="position-absolute top-0 start-100 translate-middle">{data.unread}</Badge>}
      </Dropdown.Toggle>
      <Dropdown.Menu style={{ minWidth: 300, maxHeight: 360, overflowY: "auto" }}>
        <div className="d-flex justify-content-between align-items-center px-3 py-1">
          <strong>Notifications</strong>
          {data.unread > 0 && <Button variant="link" size="sm" className="p-0" onClick={markAll}>Mark all read</Button>}
        </div>
        <Dropdown.Divider />
        {data.items.length === 0 && <div className="px-3 py-2 text-body-secondary small">You're all caught up.</div>}
        {data.items.slice(0, 8).map((n) => (
          <div key={n.id} className={`px-3 py-2 small border-bottom ${n.read ? "text-body-secondary" : ""}`}>
            <div className="fw-semibold">{!n.read && <i className="bi bi-circle-fill text-primary me-1" style={{ fontSize: 8 }} />}{n.title}</div>
            <div>{n.message}</div>
          </div>
        ))}
      </Dropdown.Menu>
    </Dropdown>
  );
}
