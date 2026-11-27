from pydantic import BaseModel, Field


class ConversationStateIO(BaseModel):
    """Mirrors the frontend's ConversationState exactly — the wire contract
    aiService.ts's processTurn already established, now backed by a real
    LangChain/Gemini agent instead of rule-based regex extraction."""
    budget: float | None = None
    tastes: list[str] = Field(default_factory=list)
    cuisine: str | None = None
    wants_surprise: bool = False
    stage: str = "greeting"  # greeting | budget | preferences | cuisine | recommendations | done
    # Dish ids shown in the most recent dish-bearing reply — lets a "show me
    # more options" request actually exclude what's already been shown
    # instead of silently re-recommending the exact same dishes forever.
    last_dish_ids: list[str] = Field(default_factory=list)


class ConversationMessageOut(BaseModel):
    """Mirrors the frontend's ConversationMessage exactly."""
    id: str
    role: str  # "ai" | "user"
    text: str | None = None
    kind: str  # text | budget-prompt | taste-prompt | cuisine-prompt | dish-recommendations | no-match | system-note
    quick_replies: list[str] | None = None
    dish_ids: list[str] | None = None
    timestamp: str


class ChatTurnIn(BaseModel):
    state: ConversationStateIO
    user_text: str = Field(min_length=1, max_length=500)


class ChatTurnOut(BaseModel):
    state: ConversationStateIO
    messages: list[ConversationMessageOut]
