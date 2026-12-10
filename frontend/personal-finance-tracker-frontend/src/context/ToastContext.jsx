import { createContext, useCallback, useContext, useState } from "react";
import { Toast, ToastContainer } from "react-bootstrap";

const ToastContext = createContext(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const notify = useCallback((message, variant = "success") => {
    const id = crypto.randomUUID();
    setToasts((t) => [...t, { id, message, variant }]);
  }, []);
  const dismiss = (id) => setToasts((t) => t.filter((x) => x.id !== id));

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <ToastContainer position="bottom-end" className="p-3" style={{ zIndex: 1090 }}>
        {toasts.map((t) => (
          <Toast key={t.id} bg={t.variant} autohide delay={4000} onClose={() => dismiss(t.id)} role="status">
            <Toast.Body className={t.variant === "warning" ? "" : "text-white"}>{t.message}</Toast.Body>
          </Toast>
        ))}
      </ToastContainer>
    </ToastContext.Provider>
  );
}
