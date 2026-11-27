// Real LangChain/Gemini-backed conversation agent (see /backend's
// app/services/chat_agent.py). The contract (ConversationState in/out,
// ConversationMessage[] out) is unchanged from the rule-based stand-in this
// replaced — useConversation.ts and every page that calls processTurn
// needed zero changes.
import type { ConversationMessage, ConversationState } from "../types";
import { apiPost } from "./apiClient";
import { getAllDishes } from "./catalogService";

export function initialGreeting(context?: { tableLabel?: string }): ConversationMessage[] {
  const greet = context?.tableLabel
    ? `Hey there! 👋 You're set up at ${context.tableLabel}. I'm your café companion — tell me what you're craving, or your budget, and I'll find something delicious.`
    : `Hey there! 👋 I'm your café companion. Tell me what you're craving — or just give me a budget and a mood, and I'll do the rest.`;
  return [
    {
      id: `m-${Date.now()}-1`, role: "ai", kind: "text", text: greet,
      timestamp: new Date().toISOString(),
    },
    {
      id: `m-${Date.now()}-2`, role: "ai", kind: "budget-prompt",
      text: "What's your budget for this order?",
      quickReplies: ["₹100", "₹200", "₹350"],
      timestamp: new Date().toISOString(),
    },
  ];
}

export interface TurnResult {
  state: ConversationState;
  messages: ConversationMessage[];
}

interface ApiConversationState {
  budget: number | null;
  tastes: string[];
  cuisine: string | null;
  wants_surprise: boolean;
  stage: ConversationState["stage"];
  last_dish_ids: string[];
}
interface ApiConversationMessage {
  id: string;
  role: "ai" | "user";
  text: string | null;
  kind: ConversationMessage["kind"];
  quick_replies: string[] | null;
  dish_ids: string[] | null;
  timestamp: string;
}
interface ApiChatTurnOut { state: ApiConversationState; messages: ApiConversationMessage[] }

function toApiState(state: ConversationState): ApiConversationState {
  return {
    budget: state.budget ?? null, tastes: state.tastes, cuisine: state.cuisine ?? null,
    wants_surprise: state.wantsSurprise ?? false, stage: state.stage,
    last_dish_ids: state.lastDishIds ?? [],
  };
}

function fromApiState(api: ApiConversationState): ConversationState {
  return {
    budget: api.budget ?? undefined,
    tastes: api.tastes as ConversationState["tastes"],
    cuisine: (api.cuisine as ConversationState["cuisine"]) ?? undefined,
    wantsSurprise: api.wants_surprise,
    stage: api.stage,
    lastDishIds: api.last_dish_ids,
  };
}

function fromApiMessage(api: ApiConversationMessage): ConversationMessage {
  return {
    id: api.id, role: api.role, text: api.text ?? undefined, kind: api.kind,
    quickReplies: api.quick_replies ?? undefined, dishIds: api.dish_ids ?? undefined,
    timestamp: api.timestamp,
  };
}

/** Advances the conversation by one user turn — a real Gemini-backed agent
 * server-side now, not rule-based regex. The model's only job there is
 * understanding what the customer meant (budget/mood/cuisine/refinement);
 * which dishes exist and are actually available always comes from the real
 * catalog, never the model, so recommendations can't be hallucinated. */
export async function processTurn(state: ConversationState, userText: string): Promise<TurnResult> {
  const [api] = await Promise.all([
    apiPost<ApiChatTurnOut>("/api/chat/turn", { state: toApiState(state), user_text: userText }),
    // Any dishIds the agent returns must already be in catalogService's
    // dishCache for MessageBubble to render them — the recommend/search
    // calls that pick those dishes now run server-side, so the frontend
    // needs its own cache populated before resolving them.
    getAllDishes(),
  ]);
  return { state: fromApiState(api.state), messages: api.messages.map(fromApiMessage) };
}

export function craftingShortcuts(): string[] {
  return ["I'm craving something spicy", "Something light & healthy", "Surprise me", "I want Pani Puri"];
}
