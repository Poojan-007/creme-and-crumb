"""Real chatbot agent — replaces aiService.ts's regex/keyword stand-in with
genuine LLM-powered understanding of free-form text (budget, mood, cuisine,
refinement requests), while keeping the actual business logic — the budget
threshold, "only claim a match when every stated criterion is actually met"
honesty rule, stage transitions, exact message copy and quick-reply sets —
deterministic Python ported 1:1 from the original, not left to the model.

Why split it this way: an LLM is excellent at parsing what a customer meant
("something not too spicy, maybe 150 bucks") but should never be the one
deciding what dishes exist or are available — that must stay a real
database query, the same way nutrition/pricing/availability never get
fabricated anywhere else in this app. The model's only job here is turning
free text into a small structured intent; recommend_dishes/find_alternatives/
search_dish_by_text (chat_catalog.py) remain the single source of truth for
what's actually on the menu.
"""
import uuid
from datetime import UTC, datetime
from typing import Literal

from langchain_google_genai import ChatGoogleGenerativeAI
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.config import settings
from app.schemas.chat import ConversationMessageOut, ConversationStateIO
from app.services.catalog import ingredient_stock_by_id, is_actually_available
from app.services.chat_catalog import (
    find_alternatives,
    recommend_dishes,
    search_dish_by_text,
)

# Mirrors frontend/src/mocks/cafe.ts -> cafeInfo.minEligibleBudget.
MIN_ELIGIBLE_BUDGET = 40

_TASTES = Literal["Spicy", "Cheesy", "Crunchy", "Sweet", "Light", "Tangy", "Savory"]
_CUISINES = Literal["Indian", "Italian", "Continental", "Street Food", "Bakery", "Beverages"]


class ChatIntent(BaseModel):
    """Structured extraction target for the LLM — nothing more than what the
    customer actually said goes in here; the model is instructed not to guess."""
    budget: int | None = Field(default=None, description="The numeric order budget in rupees the customer stated this turn, if any.")
    tastes: list[_TASTES] = Field(default_factory=list, description="Food moods/tastes the customer expressed this turn, mapped to this fixed vocabulary only.")
    cuisine: _CUISINES | None = Field(default=None, description="A cuisine the customer expressed interest in this turn, if any.")
    wants_surprise: bool = Field(default=False, description="True only if the customer explicitly wants to be surprised / doesn't want to specify a mood.")
    wants_different_budget: bool = Field(default=False, description="True only if the customer is asking to change/raise/lower a budget they already gave earlier.")
    wants_more_options: bool = Field(default=False, description="True only if the customer is asking to see more/different options without changing budget or mood.")


_llm = None


def _get_structured_llm():
    global _llm
    if _llm is None:
        # flash-lite: fast structured-extraction turnaround is what matters
        # here, not deep reasoning — the "thinking" models (e.g.
        # gemini-flash-latest) took 60-90s+ per call in testing, unusable
        # for a live chat turn.
        base = ChatGoogleGenerativeAI(model="gemini-3.5-flash-lite", google_api_key=settings.google_api_key)
        _llm = base.with_structured_output(ChatIntent)
    return _llm


def extract_intent(user_text: str) -> ChatIntent:
    prompt = (
        "You are the natural-language-understanding step of a café food-ordering chatbot. "
        "Extract ONLY what the customer actually expressed in this message — never invent a budget, "
        "mood, or cuisine they didn't state or clearly imply. If something isn't mentioned, leave it empty/null/false.\n\n"
        f"Customer message: {user_text!r}"
    )
    return _get_structured_llm().invoke(prompt)


def _msg(role: str, kind: str, text: str | None = None, quick_replies: list[str] | None = None, dish_ids: list[str] | None = None) -> ConversationMessageOut:
    return ConversationMessageOut(
        id=f"m-{uuid.uuid4().hex[:12]}", role=role, text=text, kind=kind,
        quick_replies=quick_replies, dish_ids=dish_ids,
        timestamp=datetime.now(UTC).isoformat(),
    )


def _criteria_phrase(cuisine: str | None, tastes: list[str]) -> tuple[str, str]:
    criteria = ", ".join(filter(None, [cuisine, *tastes]))
    article = "an" if criteria[:1].lower() in "aeiou" else "a"
    return article, criteria


def _full_matches(dishes, tastes: list[str], cuisine: str | None):
    return [
        d for d in dishes
        if (not tastes or set(d.tastes) & set(tastes))
        and (not cuisine or d.cuisine == cuisine)
    ]


def _finish(
    next_state: ConversationStateIO, messages: list[ConversationMessageOut],
) -> tuple[ConversationStateIO, list[ConversationMessageOut]]:
    """Single exit point for process_turn — records whichever dish ids were
    just shown (if any) so the next turn's "show me more" can exclude them,
    without every branch above having to remember to do this itself."""
    last_ids = messages[-1].dish_ids if messages else None
    if last_ids is not None:
        next_state.last_dish_ids = last_ids
    return next_state, messages


def process_turn(db: Session, state: ConversationStateIO, user_text: str) -> tuple[ConversationStateIO, list[ConversationMessageOut]]:
    messages: list[ConversationMessageOut] = []
    next_state = state.model_copy(deep=True)

    # A direct, recognizable dish name short-circuits the funnel at any
    # stage — mirrors aiService.ts's detectDirectDish, which runs first on
    # every turn regardless of where the conversation currently is.
    direct_dish = search_dish_by_text(db, user_text)
    if direct_dish is not None:
        ingredients_by_id = ingredient_stock_by_id(db)
        available, reason = is_actually_available(direct_dish, ingredients_by_id)
        if available:
            messages.append(_msg("ai", "dish-recommendations", f"Great choice! Here's {direct_dish.name} — available right now.", dish_ids=[direct_dish.id]))
            next_state.stage = "recommendations"
        else:
            alts = find_alternatives(db, direct_dish, next_state.budget)
            messages.append(_msg(
                "ai", "no-match",
                f"{direct_dish.name} isn't available right now — {reason or 'it is out of stock'}. Here are similar dishes you might like instead:",
                dish_ids=[a.id for a in alts],
            ))
            next_state.stage = "recommendations"
        return _finish(next_state, messages)

    intent = extract_intent(user_text)

    if next_state.stage in ("greeting", "budget"):
        # A craving mentioned before budget must not be discarded while
        # waiting for one — capture it now so it's honored once budget arrives.
        if intent.tastes:
            next_state.tastes = intent.tastes
        if intent.cuisine:
            next_state.cuisine = intent.cuisine
        if intent.wants_surprise:
            next_state.wants_surprise = True

        budget = intent.budget
        if budget is None:
            messages.append(_msg(
                "ai", "budget-prompt",
                "Got it, noted! What's your budget for this order?" if (next_state.tastes or next_state.cuisine or next_state.wants_surprise)
                else "No worries — just let me know roughly how much you'd like to spend, like \"around 200\".",
                quick_replies=["₹100", "₹200", "₹350"],
            ))
            next_state.stage = "budget"
            return _finish(next_state, messages)

        if budget < MIN_ELIGIBLE_BUDGET:
            messages.append(_msg(
                "ai", "no-match",
                f"That's below our minimum eligible order of ₹{MIN_ELIGIBLE_BUDGET}. Could you try a slightly higher budget? "
                f"Most of our light bites start around ₹{MIN_ELIGIBLE_BUDGET}.",
                quick_replies=["₹60", "₹100", "₹150"],
            ))
            next_state.stage = "budget"
            return _finish(next_state, messages)

        next_state.budget = budget

        # A mood/cuisine was already volunteered, or the customer asked to be
        # surprised — asking "what are you in the mood for?" again would
        # ignore what they already told us, so answer immediately instead.
        if next_state.tastes or next_state.cuisine or next_state.wants_surprise:
            next_state.stage = "recommendations"
            results = recommend_dishes(db, budget=next_state.budget, tastes=next_state.tastes, cuisine=next_state.cuisine)
            full = _full_matches(results, next_state.tastes, next_state.cuisine)
            if not results:
                messages.append(_msg("ai", "no-match", f"I couldn't find a match for that within ₹{budget} — want to adjust your budget or mood?", dish_ids=[]))
            elif not full:
                article, criteria = _criteria_phrase(next_state.cuisine, next_state.tastes)
                messages.append(_msg("ai", "no-match", f"I couldn't find {article} {criteria} dish within ₹{budget}, but here's what's available instead:", dish_ids=[d.id for d in results]))
            else:
                messages.append(_msg("ai", "dish-recommendations", f"₹{budget} it is! Here's what I'd recommend:", dish_ids=[d.id for d in full]))
            return _finish(next_state, messages)

        next_state.stage = "preferences"
        messages.append(_msg(
            "ai", "taste-prompt", f"₹{budget} it is! What are you in the mood for?",
            quick_replies=["Spicy", "Cheesy", "Crunchy", "Sweet", "Light", "Tangy"],
        ))
        return _finish(next_state, messages)

    if next_state.stage == "preferences":
        if intent.tastes:
            next_state.tastes = intent.tastes
        preview = recommend_dishes(db, budget=next_state.budget, tastes=next_state.tastes)
        # Only genuine taste matches count — never pad the list with
        # unrelated (if popular) dishes while claiming they fit the mood asked for.
        matches = [d for d in preview if set(d.tastes) & set(next_state.tastes)] if next_state.tastes else preview
        if not next_state.tastes or len(matches) >= 2:
            next_state.stage = "recommendations"
            if not matches:
                messages.append(_msg(
                    "ai", "no-match", f"I couldn't find a great match for that within ₹{next_state.budget}. Want to try a different mood, or a higher budget?",
                    quick_replies=["Try again", "Increase budget"],
                ))
            else:
                messages.append(_msg("ai", "dish-recommendations", f"Here's what I'd recommend within ₹{next_state.budget}:", dish_ids=[d.id for d in matches]))
            return _finish(next_state, messages)

        next_state.stage = "cuisine"
        taste_label = "/".join(next_state.tastes).lower()
        messages.append(_msg(
            "ai", "cuisine-prompt",
            "I've got one close match so far — any cuisine you're leaning towards, to help me find more?" if len(matches) == 1
            else f"Hmm, not many {taste_label} options within ₹{next_state.budget} yet — any cuisine you're leaning towards?",
            quick_replies=["Indian", "Italian", "Continental", "Street Food", "Bakery", "Beverages"],
        ))
        return _finish(next_state, messages)

    if next_state.stage == "cuisine":
        if intent.cuisine:
            next_state.cuisine = intent.cuisine
        results = recommend_dishes(db, budget=next_state.budget, tastes=next_state.tastes, cuisine=next_state.cuisine)
        next_state.stage = "recommendations"
        full = _full_matches(results, next_state.tastes, next_state.cuisine)
        if not results:
            messages.append(_msg("ai", "no-match", f"Hmm, nothing matches all of that within ₹{next_state.budget}. Want me to widen the search?", quick_replies=["Widen search", "Change budget"]))
        elif not full:
            article, criteria = _criteria_phrase(next_state.cuisine, next_state.tastes)
            messages.append(_msg("ai", "no-match", f"I couldn't find {article} {criteria} dish within ₹{next_state.budget}, but here's what's available at that budget instead:", dish_ids=[d.id for d in results]))
        else:
            messages.append(_msg("ai", "dish-recommendations", "Here's what I found for you:", dish_ids=[d.id for d in full]))
        return _finish(next_state, messages)

    # stage in ("recommendations", "done"): refinement or restart.
    if intent.budget is not None:
        # A restated budget inside a refinement message (e.g. "spicy and
        # budget is 200") must actually apply — this used to be silently
        # dropped unless the LLM also flagged wants_different_budget, so a
        # tighter budget looked honored in the reply while dishes over the
        # NEW stated amount kept getting recommended against the stale one.
        if intent.budget < MIN_ELIGIBLE_BUDGET:
            messages.append(_msg(
                "ai", "no-match",
                f"That's below our minimum eligible order of ₹{MIN_ELIGIBLE_BUDGET}. Could you try a slightly higher budget? "
                f"Most of our light bites start around ₹{MIN_ELIGIBLE_BUDGET}.",
                quick_replies=["₹60", "₹100", "₹150"],
            ))
            next_state.stage = "budget"
            return _finish(next_state, messages)
        next_state.budget = intent.budget
    elif intent.wants_different_budget:
        next_state.stage = "budget"
        messages.append(_msg("ai", "budget-prompt", "Sure — what's the new budget?", quick_replies=["₹100", "₹200", "₹350"]))
        return _finish(next_state, messages)
    if intent.wants_more_options:
        # Must exclude what was already shown — recommend_dishes is a
        # deterministic ranked top-N, so without this, "more options" kept
        # silently re-returning the exact same dishes every single time.
        exclude_ids = next_state.last_dish_ids
        more = recommend_dishes(db, budget=next_state.budget, tastes=next_state.tastes, cuisine=next_state.cuisine, exclude_ids=exclude_ids)
        if more:
            messages.append(_msg("ai", "dish-recommendations", "Here are a few more ideas:", dish_ids=[d.id for d in more]))
            return _finish(next_state, messages)

        # Genuinely nothing left within the stated budget/mood — only now
        # widen the budget, and say so honestly rather than silently
        # recommending something over what the customer actually asked for.
        widened = next_state.budget * 1.3 if next_state.budget else None
        more = recommend_dishes(db, budget=widened, tastes=next_state.tastes, cuisine=next_state.cuisine, exclude_ids=exclude_ids)
        if more:
            budget_note = f" within ₹{next_state.budget:.0f}" if next_state.budget else ""
            messages.append(_msg(
                "ai", "dish-recommendations",
                f"That's everything I've got{budget_note} — here's a bit more if you're open to stretching the budget slightly:",
                dish_ids=[d.id for d in more],
            ))
        else:
            messages.append(_msg("ai", "no-match", "That's everything available that fits — want to try a different budget or mood instead?", dish_ids=[]))
        return _finish(next_state, messages)

    # A fresh craving ("tea", "something spicy") replaces prior preferences
    # outright rather than stacking with them — otherwise a taste picked
    # several turns ago (e.g. "Crunchy") keeps silently vetoing an unrelated
    # new request ("tea" -> Beverages) forever, producing a confusing
    # "couldn't find a Beverages, Crunchy dish" even though the customer
    # never asked for both together. Only fall back to what's already known
    # when this message carries no new craving signal at all (budget talk,
    # "show me more", etc., all already handled above).
    if intent.tastes or intent.cuisine:
        effective_tastes = intent.tastes
        effective_cuisine = intent.cuisine
    else:
        effective_tastes = next_state.tastes
        effective_cuisine = next_state.cuisine
    next_state.tastes = effective_tastes
    next_state.cuisine = effective_cuisine
    results = recommend_dishes(db, budget=next_state.budget, tastes=effective_tastes, cuisine=effective_cuisine)
    full = _full_matches(results, effective_tastes, effective_cuisine)
    if not results:
        messages.append(_msg("ai", "no-match", "I couldn't find a match for that — want to adjust your budget or mood?", dish_ids=[]))
    elif not full:
        article, criteria = _criteria_phrase(effective_cuisine, effective_tastes)
        messages.append(_msg("ai", "no-match", f"I couldn't find {article} {criteria} dish within ₹{next_state.budget}, but here's what's available instead:", dish_ids=[d.id for d in results]))
    else:
        messages.append(_msg("ai", "dish-recommendations", "How about these?", dish_ids=[d.id for d in full]))
    return _finish(next_state, messages)


def initial_greeting(table_label: str | None = None) -> list[ConversationMessageOut]:
    greet = (
        f"Hey there! 👋 You're set up at {table_label}. I'm your café companion — tell me what you're craving, or your budget, and I'll find something delicious."
        if table_label else
        "Hey there! 👋 I'm your café companion. Tell me what you're craving — or just give me a budget and a mood, and I'll do the rest."
    )
    return [
        _msg("ai", "text", greet),
        _msg("ai", "budget-prompt", "What's your budget for this order?", quick_replies=["₹100", "₹200", "₹350"]),
    ]
