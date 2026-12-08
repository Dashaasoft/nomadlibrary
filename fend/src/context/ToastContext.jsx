import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
} from "lucide-react";

const ToastContext = createContext(null);

export const useToast = () => useContext(ToastContext);

const ICONS = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
};

// Мэдэгдлийн хугацаа (ms)
const DURATIONS = { success: 3600, error: 5200, info: 4200 };

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [confirmState, setConfirmState] = useState(null);
  const timers = useRef(new Map());
  const resolver = useRef(null);
  const counter = useRef(0);

  const dismiss = useCallback((id) => {
    const timer = timers.current.get(id);

    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }

    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const push = useCallback(
    (type, message, options = {}) => {
      if (!message) return null;

      const id = ++counter.current;
      const duration = options.duration ?? DURATIONS[type] ?? 4000;

      setToasts((prev) => [
        ...prev.slice(-3),
        { id, type, message, duration },
      ]);

      const timer = setTimeout(() => {
        timers.current.delete(id);
        setToasts((prev) => prev.filter((toast) => toast.id !== id));
      }, duration);

      timers.current.set(id, timer);

      return id;
    },
    [],
  );

  const notify = useMemo(
    () => ({
      success: (message, options) => push("success", message, options),
      error: (message, options) => push("error", message, options),
      info: (message, options) => push("info", message, options),
    }),
    [push],
  );

  // Promise буцаадаг баталгаажуулах цонх
  const confirm = useCallback(
    (options = {}) =>
      new Promise((resolve) => {
        resolver.current = resolve;
        setConfirmState({
          title: "Батлах",
          message: options.message || "",
          confirmText: options.confirmText || "Тийм",
          cancelText: options.cancelText || "Болих",
          danger: options.danger ?? true,
        });
      }),
    [],
  );

  const settleConfirm = useCallback((answer) => {
    const resolve = resolver.current;
    resolver.current = null;
    setConfirmState(null);
    if (resolve) resolve(answer);
  }, []);

  // Escape товчоор хаах
  useEffect(() => {
    if (!confirmState) return;

    const onKeyDown = (event) => {
      if (event.key === "Escape") settleConfirm(false);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmState, settleConfirm]);

  // Component устахад таймеруудыг цэвэрлэнэ
  useEffect(
    () => () => {
      timers.current.forEach((timer) => clearTimeout(timer));
      timers.current.clear();
    },
    [],
  );

  return (
    <ToastContext.Provider value={{ notify, confirm }}>
      {children}

      <div className="toast-stack" aria-live="polite" aria-atomic="false">
        {toasts.map((toast) => {
          const Icon = ICONS[toast.type] || Info;

          return (
            <div
              key={toast.id}
              className={`toast toast-${toast.type}`}
              role={toast.type === "error" ? "alert" : "status"}
            >
              <span className="toast-icon">
                <Icon size={17} />
              </span>
              <p className="toast-message">{toast.message}</p>
              <button
                type="button"
                className="toast-close"
                onClick={() => dismiss(toast.id)}
                aria-label="Хаах"
              >
                <X size={14} />
              </button>
              <span
                className="toast-timer"
                style={{ animationDuration: `${toast.duration}ms` }}
              />
            </div>
          );
        })}
      </div>

      {confirmState && (
        <div
          className="confirm-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) settleConfirm(false);
          }}
        >
          <div
            className="confirm-box"
            role="alertdialog"
            aria-modal="true"
            aria-label={confirmState.title}
          >
            <span
              className={
                confirmState.danger
                  ? "confirm-icon danger"
                  : "confirm-icon"
              }
            >
              <AlertTriangle size={19} />
            </span>
            <h3>{confirmState.title}</h3>
            <p>{confirmState.message}</p>
            <div className="confirm-actions">
              <button
                type="button"
                className="button button-outline button-small"
                autoFocus
                onClick={() => settleConfirm(false)}
              >
                {confirmState.cancelText}
              </button>
              <button
                type="button"
                className={
                  confirmState.danger
                    ? "button button-danger button-small"
                    : "button button-dark button-small"
                }
                onClick={() => settleConfirm(true)}
              >
                {confirmState.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
}
