import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ConversationShell } from "../../layouts/ConversationShell";
import { useConversation } from "../shared/useConversation";
import { Composer, MessageBubble, MiniCartBar, TypingIndicator } from "../shared/ConversationParts";
import { verifyTableToken } from "../../services/tableService";
import { useCartStore } from "../../store/cartStore";
import { ErrorState } from "../../design-system/States";
import { Skeleton } from "../../design-system/States";

export function QROrderingPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<"loading" | "ready" | "invalid">("loading");
  const [reason, setReason] = useState("");
  const tableLabel = useCartStore((s) => s.tableLabel);
  const setCartTable = useCartStore((s) => s.setTable);
  const { messages, isThinking, send } = useConversation(tableLabel);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!token) { setStatus("invalid"); setReason("Missing table information."); return; }
      const result = await verifyTableToken(token);
      if (!active) return;
      if (!result.valid) { setStatus("invalid"); setReason(result.reason ?? "Invalid table."); return; }
      setCartTable(result.table!.id, result.table!.label);
      setStatus("ready");
    })();
    return () => { active = false; };
  }, [token, setCartTable]);

  if (status === "loading") {
    return (
      <div className="min-h-screen flex flex-col gap-3 p-6 bg-cream">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-20 w-3/4" />
        <Skeleton className="h-20 w-2/3" />
      </div>
    );
  }
  if (status === "invalid") {
    return <ErrorState title="Table ordering unavailable" description={reason} onRetry={() => navigate(`/table/${token}`)} />;
  }

  return (
    <ConversationShell
      title="Café Companion"
      subtitle={tableLabel}
      composer={<Composer onSend={send} disabled={isThinking} />}
      miniCart={<MiniCartBar />}
    >
      {messages.map((m) => <MessageBubble key={m.id} message={m} onQuickReply={send} />)}
      <TypingIndicator show={isThinking} />
    </ConversationShell>
  );
}
