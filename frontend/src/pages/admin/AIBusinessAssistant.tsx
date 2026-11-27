import { useState } from "react";
import { Link } from "react-router-dom";
import { type AssistantAnswer, askBusinessAssistant, suggestedQuestions } from "../../services/businessAssistantService";
import { Mascot } from "../../design-system/Illustrations";
import { Composer } from "../shared/ConversationParts";
import { QuickReplyChip } from "../../design-system/Chip";
import { ThinkingBubble } from "../../design-system/ChatBubble";
import { cn } from "../../lib/utils";
import { Sparkles } from "lucide-react";

interface Turn { role: "user" | "ai"; question?: string; answer?: AssistantAnswer; }

export function AIBusinessAssistant() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [thinking, setThinking] = useState(false);

  async function ask(question: string) {
    setTurns((t) => [...t, { role: "user", question }]);
    setThinking(true);
    const answer = await askBusinessAssistant(question);
    setTurns((t) => [...t, { role: "ai", answer }]);
    setThinking(false);
  }

  return (
    <div className="flex flex-col h-[calc(100vh-7rem)] max-w-3xl">
      <div className="flex items-center gap-3 pb-4 border-b border-border mb-4">
        <Mascot size={36} />
        <div>
          <h1 className="font-extrabold text-xl text-espresso">AI Business Assistant</h1>
          <p className="text-xs text-muted">Answers are grounded in your recorded data — never invented.</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto flex flex-col gap-4">
        {turns.length === 0 && (
          <div className="flex flex-col gap-2">
            <p className="text-sm text-muted">Try asking:</p>
            <div className="flex gap-2 flex-wrap">
              {suggestedQuestions.map((q) => <QuickReplyChip key={q} label={q} onClick={() => ask(q)} />)}
            </div>
          </div>
        )}
        {turns.map((t, i) => t.role === "user" ? (
          <div key={i} className="flex justify-end"><div className="bg-terracotta text-white rounded-2xl rounded-tr-sm px-4 py-2.5 max-w-[85%] text-sm">{t.question}</div></div>
        ) : (
          <div key={i} className="flex items-start gap-2.5">
            <div className="h-8 w-8 rounded-full bg-butter/40 flex items-center justify-center shrink-0"><Mascot size={20} /></div>
            <div className="max-w-[90%] rounded-2xl rounded-tl-sm bg-surface border border-border px-4 py-3 flex flex-col gap-2">
              <div className="flex items-center gap-1.5">
                <span className={cn("text-[0.625rem] font-bold uppercase tracking-wide rounded-pill px-2 py-0.5",
                  t.answer?.kind === "fact" ? "bg-success/10 text-success" : t.answer?.kind === "interpretation" ? "bg-warning/10 text-warning" : "bg-border text-muted")}>
                  {t.answer?.kind === "fact" ? "Retrieved fact" : t.answer?.kind === "interpretation" ? "AI interpretation" : "Insufficient data"}
                </span>
              </div>
              <p className="text-sm text-espresso">{t.answer?.text}</p>
              {t.answer?.table && (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs mt-1">
                    <thead><tr>{t.answer.table.headers.map((h) => <th key={h} className="text-left font-bold text-muted pb-1 pr-3">{h}</th>)}</tr></thead>
                    <tbody>{t.answer.table.rows.map((row, ri) => (
                      <tr key={ri} className="border-t border-border">{row.map((cell, ci) => <td key={ci} className="py-1 pr-3 tabular">{cell}</td>)}</tr>
                    ))}</tbody>
                  </table>
                </div>
              )}
              {t.answer?.link && <Link to={t.answer.link.to} className="text-xs font-bold text-terracotta-dark">{t.answer.link.label} →</Link>}
            </div>
          </div>
        ))}
        {thinking && <ThinkingBubble />}
      </div>

      <div className="pt-4 border-t border-border mt-2">
        {turns.length > 0 && (
          <div className="flex gap-2 flex-wrap mb-2">
            {suggestedQuestions.slice(0, 3).map((q) => <QuickReplyChip key={q} label={q} onClick={() => ask(q)} />)}
          </div>
        )}
        <Composer onSend={ask} disabled={thinking} placeholder="Ask about sales, stock, dishes…" />
        <p className="text-[0.6875rem] text-muted mt-2 flex items-center gap-1"><Sparkles size={11} /> Runs with read-only access — it can't modify orders, stock or settings.</p>
      </div>
    </div>
  );
}
