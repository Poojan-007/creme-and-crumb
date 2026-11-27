"""Catalog lookups the chat agent uses — ported 1:1 from the frontend's
catalogService.ts (recommendDishes/findAlternatives/searchDishByText), but
querying the real database directly and reusing this backend's own
availability logic (app.services.catalog) instead of re-deriving it."""
import re

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.dish import Dish
from app.services.catalog import (
    DISH_LOAD_OPTIONS,
    ingredient_stock_by_id,
    is_actually_available,
)

_DISH_MATCH_STOPWORDS = {
    # Original hand-picked ordering-phrase filler words.
    "i", "im", "a", "an", "the", "some", "please", "like", "would", "want", "wanna",
    "to", "order", "get", "have", "craving", "crave", "for", "me", "my", "and", "or",
    # General-purpose English function words — a message can share one of
    # these with a dish name (e.g. "of" in "Cream of Mushroom Soup") purely
    # by grammatical coincidence, with zero intent to mention that dish.
    # Without filtering these out, something like "I have a budget of 150
    # rupees" was matching "Cream of Mushroom Soup" on the word "of" alone
    # and short-circuiting the whole budget flow before it ever ran.
    "of", "with", "in", "on", "at", "is", "it", "its", "that", "this", "can", "do",
    "does", "did", "will", "just", "so", "too", "not", "no", "yes", "be", "been",
    "being", "has", "had", "if", "but", "as", "there", "here", "what", "how",
    "when", "where", "who", "which", "than", "then", "also", "very", "really",
    "much", "more", "most", "any", "all", "s", "re", "ve", "am", "are", "was", "were",
    "about", "around", "give", "show", "find", "looking", "look", "need", "know",
    "think", "something", "anything", "maybe", "perhaps", "budget", "rupees",
    "rupee", "rs", "inr", "spend", "spending", "price", "cost",
}

# The chatbot's own controlled taste/cuisine vocabulary (ChatIntent's enums)
# is excluded from direct-dish-name matching entirely — these words describe
# a *mood*, not a specific item, even when one happens to share a word with
# a dish's actual name (e.g. "cheesy" is also literally in "Cheesy Garlic
# Bread"). Without this, "cheesy and budget is 350" matched Garlic Bread on
# the word "cheesy" alone and short-circuited straight to it, ignoring both
# the budget and every other Cheesy dish on the menu (Pizza, Mac & Cheese,
# Lasagna, ...). A request for an actual dish ("cheesy garlic bread") still
# matches fine on its other, genuinely distinctive words ("garlic", "bread").
_TASTE_CUISINE_VOCAB = {
    "spicy", "cheesy", "crunchy", "sweet", "light", "tangy", "savory",
    "indian", "italian", "continental", "bakery", "beverages", "street", "food",
}


def _score_dish(dish: Dish, tastes: list[str], cuisine: str | None) -> int:
    score = 0
    if tastes:
        score += len(set(dish.tastes) & set(tastes)) * 3
    if cuisine and dish.cuisine == cuisine:
        score += 4
    tags = dish.tags or []
    if "Bestseller" in tags:
        score += 1
    if "Chef's Pick" in tags:
        score += 1
    return score


def recommend_dishes(
    db: Session, budget: float | None = None, tastes: list[str] | None = None,
    cuisine: str | None = None, exclude_ids: list[str] | None = None, limit: int = 4,
) -> list[Dish]:
    """Available dishes that fit the budget, ranked by taste/cuisine match.
    Never invents dishes outside the catalog — same contract as the frontend
    version it replaces."""
    tastes = tastes or []
    exclude_ids = exclude_ids or []
    ingredients_by_id = ingredient_stock_by_id(db)
    all_dishes = db.scalars(select(Dish).options(*DISH_LOAD_OPTIONS)).all()
    candidates = [
        d for d in all_dishes
        if is_actually_available(d, ingredients_by_id)[0]
        and d.id not in exclude_ids
        and (budget is None or d.base_price <= budget)
    ]
    ranked = sorted(candidates, key=lambda d: _score_dish(d, tastes, cuisine), reverse=True)
    return ranked[:limit]


def find_alternatives(db: Session, dish: Dish, budget: float | None = None, limit: int = 3) -> list[Dish]:
    """Smaller/cheaper alternatives when a requested dish doesn't fit — same
    contract as the frontend version it replaces."""
    ingredients_by_id = ingredient_stock_by_id(db)
    all_dishes = db.scalars(select(Dish).options(*DISH_LOAD_OPTIONS)).all()
    alts = [
        d for d in all_dishes
        if d.id != dish.id
        and is_actually_available(d, ingredients_by_id)[0]
        and (budget is None or d.base_price <= budget)
        and (d.cuisine == dish.cuisine or set(d.tastes) & set(dish.tastes))
    ]
    return alts[:limit]


def search_dish_by_text(db: Session, query: str) -> Dish | None:
    """Fuzzy whole-word-overlap match against catalog dish names — picks the
    dish with the most matched distinctive words (ratio only breaks ties),
    so a short, natural request like "I want pizza" still resolves even
    though "pizza" is only 1 of 3 words in "Classic Margherita Pizza". A
    stricter ≥50%-of-name-words gate was tried first and silently missed
    exactly this kind of single-word request whenever the real dish name
    had 3+ words — worse than no match at all, since the conversation would
    fall through to a stale, unrelated recommendation instead."""
    exclude = _DISH_MATCH_STOPWORDS | _TASTE_CUISINE_VOCAB
    query_words = {w for w in re.findall(r"[a-z]+", query.lower()) if w not in exclude}
    if not query_words:
        return None

    all_dishes = db.scalars(select(Dish).options(*DISH_LOAD_OPTIONS)).all()
    best: Dish | None = None
    best_score = (0, 0.0)  # (matched word count, ratio) — count wins, ratio only breaks ties
    for dish in all_dishes:
        name_words = [w for w in re.findall(r"[a-z]+", dish.name.lower()) if w not in exclude]
        if not name_words:
            continue
        matched = sum(1 for w in name_words if w in query_words)
        if matched == 0:
            continue
        score = (matched, matched / len(name_words))
        if score > best_score:
            best, best_score = dish, score
    return best
