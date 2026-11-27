import { type ReactNode, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { IconButton } from "./Button";
import { cn } from "../lib/utils";

function useFocusTrapAndEsc(active: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!active) return;
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handler);
      document.body.style.overflow = "";
      prev?.focus();
    };
  }, [active, onClose]);
  return ref;
}

export function Modal({
  open, onClose, title, children, footer, size = "md",
}: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; size?: "sm" | "md" | "lg" }) {
  const ref = useFocusTrapAndEsc(open, onClose);
  if (!open) return null;
  const widths = { sm: "max-w-sm", md: "max-w-lg", lg: "max-w-2xl" };
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-espresso/40 backdrop-blur-sm animate-fade-up" role="presentation" onClick={onClose}>
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className={cn("w-full bg-surface rounded-xl2 shadow-pop p-6 outline-none animate-pop-in", widths[size])}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 id="modal-title" className="font-extrabold text-lg text-espresso">{title}</h2>
          <IconButton icon={<X size={18} />} aria-label="Close dialog" variant="ghost" onClick={onClose} />
        </div>
        <div>{children}</div>
        {footer && <div className="mt-6 flex justify-end gap-3">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}

export function ConfirmDialog({
  open, onClose, onConfirm, title, description, confirmLabel = "Confirm", danger,
}: { open: boolean; onClose: () => void; onConfirm: () => void; title: string; description: string; confirmLabel?: string; danger?: boolean }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <button onClick={onClose} className="px-4 py-2 text-sm font-semibold text-muted hover:text-espresso">Cancel</button>
          <button
            onClick={() => { onConfirm(); onClose(); }}
            className={cn("px-4 py-2 rounded-pill text-sm font-bold text-white", danger ? "bg-error hover:bg-error/90" : "bg-terracotta hover:bg-terracotta-dark")}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-sm text-muted">{description}</p>
    </Modal>
  );
}

export function Drawer({
  open, onClose, title, children, widthClass = "max-w-md",
}: { open: boolean; onClose: () => void; title: string; children: ReactNode; widthClass?: string }) {
  const ref = useFocusTrapAndEsc(open, onClose);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-end bg-espresso/40 backdrop-blur-sm" role="presentation" onClick={onClose}>
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        className={cn("w-full bg-surface h-full shadow-pop p-6 overflow-y-auto outline-none", widthClass)}
        style={{ animation: "fade-up 0.25s ease-out" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-extrabold text-lg text-espresso">{title}</h2>
          <IconButton icon={<X size={18} />} aria-label="Close panel" variant="ghost" onClick={onClose} />
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}
