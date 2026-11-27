import { useNavigate } from "react-router-dom";
import { useState } from "react";
import type { ConversationMessage } from "../../types";
import { AiBubble, UserBubble, ThinkingBubble } from "../../design-system/ChatBubble";
import { QuickReplyChip, BudgetTile } from "../../design-system/Chip";
import { DishRecommendationCard } from "../../design-system/DishCard";
import { getCachedDish } from "../../services/catalogService";
import { quickAddOrCustomize } from "../../lib/cartActions";
import { Send } from "lucide-react";
import { Button } from "../../design-system/Button";
import { useCartStore } from "../../store/cartStore";
import { Link } from "react-router-dom";
import { formatCurrency } from "../../lib/utils";

const MOOD_ICONS: Record<string, string> = {
  spicy: "🌶️", cheesy: "🧀", crunchy: "🥨", sweet: "🍰", light: "🥗", tangy: "🍋", savory: "🍲",
};
const CUISINE_ICONS: Record<string, string> = {
  indian: "🍛", italian: "🍝", continental: "🍽️", "street food": "🥟", bakery: "🥐", beverages: "☕",
};

export function MessageBubble({ message, onQuickReply }: { message: ConversationMessage; onQuickReply: (v: string) => void }) {
  const navigate = useNavigate();
  if (message.role === "user") return <UserBubble text={message.text ?? ""} />;

  return (
    <AiBubble>
      <p>{message.text}</p>
      {!!message.dishIds?.length && (
        <div className="flex gap-3 overflow-x-auto no-scrollbar -mx-1 px-1 py-2 mt-2">
          {message.dishIds.map((id) => {
            const dish = getCachedDish(id);
            if (!dish) return null;
            return <DishRecommendationCard key={id} dish={dish} onAdd={(d) => quickAddOrCustomize(d, navigate)} />;
          })}
        </div>
      )}
      {message.kind === "budget-prompt" && !!message.quickReplies?.length ? (
        <div className="grid grid-cols-4 gap-2 mt-3">
          {message.quickReplies.map((qr) => (
            <BudgetTile key={qr} label={qr} onClick={() => onQuickReply(qr)} />
          ))}
        </div>
      ) : !!message.quickReplies?.length && (
        <div className="flex gap-2 flex-wrap mt-2.5">
          {message.quickReplies.map((qr) => {
            const icon = MOOD_ICONS[qr.toLowerCase()] ?? CUISINE_ICONS[qr.toLowerCase()];
            return <QuickReplyChip key={qr} label={icon ? `${icon} ${qr}` : qr} onClick={() => onQuickReply(qr)} />;
          })}
        </div>
      )}
    </AiBubble>
  );
}

export function Composer({ onSend, disabled, placeholder = "Type a craving, dish name or budget…" }: { onSend: (text: string) => void; disabled?: boolean; placeholder?: string }) {
  const [value, setValue] = useState("");
  function submit() {
    if (!value.trim()) return;
    onSend(value);
    setValue("");
  }
  return (
    <form
      onSubmit={(e) => { e.preventDefault(); submit(); }}
      className="flex items-center gap-2"
    >
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        aria-label="Message the café companion"
        className="flex-1 rounded-pill border border-border bg-cream px-4 py-3 text-[0.9375rem] text-espresso placeholder:text-muted/70 focus:outline-none focus:border-terracotta disabled:opacity-60"
      />
      <Button type="submit" disabled={disabled || !value.trim()} icon={<Send size={16} />} aria-label="Send message" />
    </form>
  );
}

export function MiniCartBar() {
  const items = useCartStore((s) => s.items);
  const subtotal = useCartStore((s) => s.subtotal());
  if (items.length === 0) return null;
  return (
    <Link
      to="/cart"
      className="shrink-0 mx-3 mb-2 flex items-center justify-between rounded-xl2 bg-espresso text-cream px-4 py-3 shadow-pop animate-fade-up"
    >
      <span className="text-sm font-semibold">{items.length} item{items.length > 1 ? "s" : ""} · {formatCurrency(subtotal)}</span>
      <span className="text-sm font-bold text-butter">View Cart →</span>
    </Link>
  );
}

export function TypingIndicator({ show }: { show: boolean }) {
  if (!show) return null;
  return <ThinkingBubble />;
}
