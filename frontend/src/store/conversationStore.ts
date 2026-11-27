import { create } from "zustand";
import type { ConversationMessage, ConversationState } from "../types";
import { initialGreeting } from "../services/aiService";

interface ConversationStoreState {
  messages: ConversationMessage[];
  conversationState: ConversationState;
  isThinking: boolean;
  tableLabel?: string;
  init: (tableLabel?: string) => void;
  pushMessages: (msgs: ConversationMessage[]) => void;
  pushUserMessage: (text: string) => void;
  setThinking: (v: boolean) => void;
  setConversationState: (s: ConversationState) => void;
  reset: () => void;
}

export const useConversationStore = create<ConversationStoreState>((set, get) => ({
  messages: [],
  conversationState: { stage: "greeting", tastes: [] },
  isThinking: false,
  tableLabel: undefined,
  init: (tableLabel) => {
    if (get().messages.length > 0) return; // preserve existing conversation
    set({ messages: initialGreeting({ tableLabel }), conversationState: { stage: "budget", tastes: [] }, tableLabel });
  },
  pushMessages: (msgs) => set((s) => ({ messages: [...s.messages, ...msgs] })),
  pushUserMessage: (text) => {
    const userMsg: ConversationMessage = { id: `u-${Date.now()}`, role: "user", kind: "text", text, timestamp: new Date().toISOString() };
    set((s) => ({ messages: [...s.messages, userMsg] }));
  },
  setThinking: (v) => set({ isThinking: v }),
  setConversationState: (s) => set({ conversationState: s }),
  reset: () => set({ messages: [], conversationState: { stage: "greeting", tastes: [] } }),
}));
