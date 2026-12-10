import { Button, Modal } from "react-bootstrap";

export default function ConfirmModal({ show, title = "Are you sure?", children, confirmLabel = "Delete", busy, onConfirm, onCancel }) {
  return (
    <Modal show={show} onHide={onCancel} centered size="sm">
      <Modal.Header closeButton><Modal.Title as="h2" className="h5">{title}</Modal.Title></Modal.Header>
      <Modal.Body>{children}</Modal.Body>
      <Modal.Footer>
        <Button variant="outline-secondary" onClick={onCancel}>Cancel</Button>
        <Button variant="danger" onClick={onConfirm} disabled={busy}>{confirmLabel}</Button>
      </Modal.Footer>
    </Modal>
  );
}
