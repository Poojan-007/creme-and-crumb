import { useEffect, useRef } from "react";
import { useConversationStore } from "../../store/conversationStore";
import { processTurn } from "../../services/aiService";
import { toast } from "../../store/toastStore";

export function useConversation(tableLabel?: string) {
  const store = useConversationStore();
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    store.init(tableLabel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    store.pushUserMessage(trimmed);
    store.setThinking(true);
    try {
      const { state, messages } = await processTurn(store.conversationState, trimmed);
      store.setConversationState(state);
      store.pushMessages(messages);
    } catch {
      toast({ variant: "error", title: "Couldn't reach the café companion", description: "Please try again in a moment." });
    } finally {
      store.setThinking(false);
    }
  }

  return {
    messages: store.messages,
    isThinking: store.isThinking,
    conversationState: store.conversationState,
    send,
  };
}
