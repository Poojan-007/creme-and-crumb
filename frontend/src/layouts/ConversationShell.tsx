import { type ReactNode, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Mascot } from "../design-system/Illustrations";

/** Shared shell for the two AI-conversation ordering screens (public discovery
 * and QR table ordering) — mobile-first, sticky composer, scroll-anchored feed. */
export function ConversationShell({
  title, subtitle, backTo, children, composer, miniCart,
}: {
  title: string;
  subtitle?: string;
  backTo?: string;
  children: ReactNode;
  composer: ReactNode;
  miniCart?: ReactNode;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [children]);

  return (
    <div className="relative flex flex-col h-screen bg-cream overflow-hidden">
      {/* Ambient living background — slow-drifting warm blobs instead of a flat
          fill, so the AI conversation doesn't read as a bare chat widget. */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-24 -left-20 h-72 w-72 rounded-full bg-butter/30 blur-3xl animate-float-slow" />
        <div className="absolute top-1/3 -right-24 h-80 w-80 rounded-full bg-strawberry/20 blur-3xl animate-float-slow-reverse" />
        <div className="absolute -bottom-28 left-1/4 h-64 w-64 rounded-full bg-sage/20 blur-3xl animate-float-slow" />
      </div>

      <header className="relative z-10 shrink-0 flex items-center gap-3 border-b border-border bg-surface/80 backdrop-blur px-4 py-3">
        {backTo && (
          <Link to={backTo} aria-label="Go back" className="text-espresso">
            <ArrowLeft size={20} />
          </Link>
        )}
        <div className="h-9 w-9 rounded-full bg-butter/40 flex items-center justify-center shrink-0">
          <Mascot size={22} />
        </div>
        <div className="min-w-0">
          <p className="font-bold text-espresso text-sm leading-tight truncate">{title}</p>
          {subtitle && <p className="text-xs text-muted leading-tight truncate">{subtitle}</p>}
        </div>
      </header>

      <div ref={scrollRef} className="relative z-10 flex-1 min-h-0 overflow-y-auto px-4 py-4 flex flex-col gap-4 max-w-2xl w-full mx-auto">
        {children}
      </div>

      {miniCart}

      <div className="relative z-10 shrink-0 border-t border-border bg-surface px-3 py-3" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
        <div className="max-w-2xl mx-auto">{composer}</div>
      </div>
    </div>
  );
}
