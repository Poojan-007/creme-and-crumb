import { createPortal } from "react-dom";
import { useToastStore } from "../store/toastStore";
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from "lucide-react";
import { cn } from "../lib/utils";

const icons = { success: CheckCircle2, error: XCircle, warning: AlertTriangle, info: Info };
const toneClasses = {
  success: "border-success/30 text-success",
  error: "border-error/30 text-error",
  warning: "border-warning/30 text-warning",
  info: "border-terracotta/30 text-terracotta-dark",
};

export function ToastHost() {
  const { toasts, dismiss } = useToastStore();
  if (toasts.length === 0) return null;
  return createPortal(
    // Several screens (Cart, Checkout, Customization, Dish Details) pin a
    // primary action bar to the viewport bottom — bottom-24 keeps toasts
    // clear of it instead of covering the one button the user needs next.
    <div className="fixed bottom-24 right-4 z-[100] flex flex-col gap-2 w-[min(360px,calc(100vw-2rem))]" role="status" aria-live="polite">
      {toasts.map((t) => {
        const Icon = icons[t.variant];
        return (
          <div
            key={t.id}
            className={cn("flex items-start gap-2.5 bg-surface border rounded-xl2 shadow-pop px-4 py-3 animate-pop-in", toneClasses[t.variant])}
          >
            <Icon size={18} className="shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-espresso">{t.title}</p>
              {t.description && <p className="text-xs text-muted mt-0.5">{t.description}</p>}
            </div>
            <button onClick={() => dismiss(t.id)} aria-label="Dismiss notification" className="text-muted hover:text-espresso">
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>,
    document.body
  );
}
