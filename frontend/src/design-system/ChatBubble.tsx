import type { ReactNode } from "react";
import { cn } from "../lib/utils";
import { Mascot } from "./Illustrations";

export function AiBubble({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-2.5 animate-fade-up">
      <div className="shrink-0 h-8 w-8 rounded-full bg-butter/40 flex items-center justify-center">
        <Mascot size={20} />
      </div>
      <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-surface border border-border px-4 py-2.5 text-[0.9375rem] text-espresso shadow-soft">
        {children}
      </div>
    </div>
  );
}

export function UserBubble({ text }: { text: string }) {
  return (
    <div className="flex justify-end animate-fade-up">
      <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-terracotta text-white px-4 py-2.5 text-[0.9375rem]">
        {text}
      </div>
    </div>
  );
}

export function ThinkingBubble() {
  return (
    <div className="flex items-start gap-2.5 animate-fade-up">
      <div className="shrink-0 h-8 w-8 rounded-full bg-butter/40 flex items-center justify-center">
        <Mascot size={20} />
      </div>
      <div className={cn("rounded-2xl rounded-tl-sm bg-surface border border-border px-4 py-3 flex gap-1 items-center")}>
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="h-1.5 w-1.5 rounded-full bg-muted/60 animate-bounce"
            style={{ animationDelay: `${i * 0.12}s` }}
          />
        ))}
      </div>
    </div>
  );
}
