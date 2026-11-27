import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { ConversationShell } from "../../layouts/ConversationShell";
import { useConversation } from "../shared/useConversation";
import { Composer, MessageBubble, MiniCartBar, TypingIndicator } from "../shared/ConversationParts";

export function AIDiscoveryPage() {
  const { messages, isThinking, send } = useConversation();
  const [params] = useSearchParams();
  const craving = params.get("craving");
  const sentCraving = useRef(false);

  useEffect(() => {
    if (craving && !sentCraving.current && messages.length > 0) {
      sentCraving.current = true;
      const phrase = craving === "surprise" ? "Surprise me with something good" : `I'm craving something ${craving}`;
      send(phrase);
    }
  }, [craving, messages.length, send]);

  return (
    <ConversationShell
      title="Café Companion"
      subtitle="Find My Food"
      backTo="/"
      composer={<Composer onSend={send} disabled={isThinking} />}
      miniCart={<MiniCartBar />}
    >
      {messages.map((m) => <MessageBubble key={m.id} message={m} onQuickReply={send} />)}
      <TypingIndicator show={isThinking} />
    </ConversationShell>
  );
}
