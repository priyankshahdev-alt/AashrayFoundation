import { useEffect, useRef, useState } from "react";

export const BRAND = {
  name: "Ashray for Life",
  fullName: "Ashray for Life Foundation",
  studio: "Content Studio",
  email: "ashray@admin.com",
  logo: "https://res.cloudinary.com/dtd7q0yi/image/upload/f_auto,q_auto,w_160/ashray/Ashray-Foundation-logo.png",
};

export function Icon({ name, className = "", filled = false, style }) {
  return (
    <span
      className={`material-symbols-outlined ${className}`}
      style={{
        ...(filled ? { fontVariationSettings: "'FILL' 1, 'wght' 500, 'GRAD' 0, 'opsz' 24" } : null),
        ...style,
      }}
      aria-hidden="true"
    >
      {name}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* Toasts                                                                     */
/* -------------------------------------------------------------------------- */

export function toast(message, tone = "success") {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("studio:toast", { detail: { message, tone } }));
}

export function ToastHost() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    const handler = (event) => {
      const id = `${Date.now()}-${Math.random()}`;
      setItems((current) => [...current, { id, ...event.detail }]);
      setTimeout(() => {
        setItems((current) => current.filter((item) => item.id !== id));
      }, 3600);
    };
    window.addEventListener("studio:toast", handler);
    return () => window.removeEventListener("studio:toast", handler);
  }, []);

  return (
    <div className="fixed bottom-5 right-5 z-[2000] flex flex-col gap-2">
      {items.map((item) => (
        <div
          key={item.id}
          className={`s-toast flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-[12.5px] font-medium shadow-card ${
            item.tone === "error"
              ? "border-dangerLine bg-dangerBg text-danger"
              : "border-line bg-white text-ink"
          }`}
        >
          <span
            className={`flex h-5 w-5 items-center justify-center rounded-full ${
              item.tone === "error" ? "bg-danger/10 text-danger" : "bg-successBg text-successDot"
            }`}
          >
            <Icon
              name={item.tone === "error" ? "error" : "check"}
              style={{ fontSize: 14 }}
            />
          </span>
          {item.message}
        </div>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Modal + confirm                                                            */
/* -------------------------------------------------------------------------- */

export function Modal({ title, subtitle, children, onClose, width = 560 }) {
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[1500] flex items-center justify-center bg-[#141233]/60 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="max-h-[88vh] w-full overflow-hidden rounded-[24px] border border-line bg-white shadow-card"
        style={{ maxWidth: width }}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
          <div>
            <h2 className="s-title text-[20px]">{title}</h2>
            {subtitle ? <p className="s-help mt-1">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-muted hover:bg-soft"
            aria-label="Close"
          >
            <Icon name="close" style={{ fontSize: 18 }} />
          </button>
        </div>
        <div className="max-h-[72vh] overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmModal({
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}) {
  return (
    <Modal title={title} onClose={busy ? undefined : onCancel} width={460}>
      <p className="text-[13.5px] leading-relaxed text-textmid">{message}</p>
      <div className="mt-6 flex justify-end gap-2.5">
        <button type="button" className="s-btn" onClick={onCancel} disabled={busy}>
          {cancelLabel}
        </button>
        <button
          type="button"
          className={`s-btn ${danger ? "s-btn-danger" : "s-btn-primary"}`}
          onClick={onConfirm}
          disabled={busy}
        >
          {busy ? "Working…" : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

/* -------------------------------------------------------------------------- */
/* Small presentational helpers                                               */
/* -------------------------------------------------------------------------- */

export function Skeleton({ className = "" }) {
  return <div className={`s-skeleton ${className}`} />;
}

export function EmptyState({ icon = "inbox", title, text, children, dashed = true }) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-[18px] px-6 py-10 text-center ${
        dashed ? "border border-dashed border-lineStrong bg-paper/60" : ""
      }`}
    >
      <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-line bg-white text-indigo shadow-soft">
        <Icon name={icon} style={{ fontSize: 22 }} />
      </span>
      <p className="s-font text-[14px] font-semibold text-ink">{title}</p>
      {text ? <p className="s-help mt-1 max-w-[360px]">{text}</p> : null}
      {children ? <div className="mt-4">{children}</div> : null}
    </div>
  );
}

export function formatRelative(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  const diff = Date.now() - date.getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? "" : "s"} ago`;
  return date.toLocaleDateString();
}

export function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function useOnClickOutside(ref, handler) {
  useEffect(() => {
    const listener = (event) => {
      if (!ref.current || ref.current.contains(event.target)) return;
      handler(event);
    };
    document.addEventListener("mousedown", listener);
    return () => document.removeEventListener("mousedown", listener);
  }, [ref, handler]);
}

export function Spinner({ className = "" }) {
  return (
    <span
      className={`inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent ${className}`}
    />
  );
}

export function usePrevious(value) {
  const ref = useRef();
  useEffect(() => {
    ref.current = value;
  }, [value]);
  return ref.current;
}
