"""Tests the deterministic conversation logic in chat_agent.process_turn.

extract_intent (the actual Gemini call) is mocked out here — these tests
verify the business logic (stage transitions, the "only claim a match when
every stated criterion is met" honesty rule, exact message/quick-reply
shapes) given a controlled intent, not the LLM's own judgment. That logic
is what must stay correct and fast to test; real-model behavior was
verified live against the actual API during development, not re-verified
on every test run (that would be slow, non-deterministic, and cost money
per run)."""
from unittest.mock import patch

from app.services.chat_agent import ChatIntent


def _intent(**kwargs) -> ChatIntent:
    return ChatIntent(**kwargs)


def _patch_intent(intent: ChatIntent):
    return patch("app.services.chat_agent.extract_intent", return_value=intent)


def test_direct_dish_mention_short_circuits_without_calling_llm(client, seeded_dish):
    """The direct-dish check runs before extract_intent — a recognizable
    dish name should never even need the LLM."""
    with patch("app.services.chat_agent.extract_intent") as mock_extract:
        resp = client.post("/api/chat/turn", json={
            "state": {"tastes": [], "stage": "greeting"}, "user_text": "I want paneer tikka",
        })
        mock_extract.assert_not_called()
    assert resp.status_code == 200
    body = resp.json()
    assert body["state"]["stage"] == "recommendations"
    assert body["messages"][0]["kind"] == "dish-recommendations"
    assert body["messages"][0]["dish_ids"] == ["d-paneer-tikka"]


def test_direct_dish_mention_matches_on_a_single_distinctive_word(client, seeded_dish):
    """Regression: "Paneer Tikka Skewers" is 3 words — a one-word request
    that only matches 1 of them ("skewers") used to be rejected by a
    ≥50%-of-name-words gate (1/3 = 33%), silently missing an extremely
    natural way to ask for a dish (same class of bug as "I want pizza"
    failing to match "Classic Margherita Pizza"). Matching on word count
    instead of ratio fixes this without requiring every word."""
    with patch("app.services.chat_agent.extract_intent") as mock_extract:
        resp = client.post("/api/chat/turn", json={
            "state": {"tastes": [], "stage": "greeting"}, "user_text": "i want skewers",
        })
        mock_extract.assert_not_called()
    body = resp.json()
    assert body["messages"][0]["kind"] == "dish-recommendations"
    assert body["messages"][0]["dish_ids"] == ["d-paneer-tikka"]


def test_direct_dish_unavailable_offers_alternatives(client, db, seeded_dish, seeded_ingredient):
    seeded_ingredient.reserved = seeded_ingredient.available
    db.merge(seeded_ingredient)
    db.commit()

    resp = client.post("/api/chat/turn", json={
        "state": {"tastes": [], "stage": "greeting"}, "user_text": "paneer tikka please",
    })
    body = resp.json()
    assert body["messages"][0]["kind"] == "no-match"
    assert "isn't available" in body["messages"][0]["text"]


def test_no_budget_prompts_again(client, seeded_dish):
    with _patch_intent(_intent()):
        resp = client.post("/api/chat/turn", json={
            "state": {"tastes": [], "stage": "greeting"}, "user_text": "hi there",
        })
    body = resp.json()
    assert body["state"]["stage"] == "budget"
    assert body["messages"][0]["kind"] == "budget-prompt"


def test_budget_below_minimum_rejected(client, seeded_dish):
    with _patch_intent(_intent(budget=20)):
        resp = client.post("/api/chat/turn", json={
            "state": {"tastes": [], "stage": "budget"}, "user_text": "20 rupees",
        })
    body = resp.json()
    assert body["state"]["stage"] == "budget"
    assert body["state"]["budget"] is None
    assert "minimum eligible" in body["messages"][0]["text"]


def test_budget_only_moves_to_preferences(client, seeded_dish):
    with _patch_intent(_intent(budget=220)):
        resp = client.post("/api/chat/turn", json={
            "state": {"tastes": [], "stage": "budget"}, "user_text": "220",
        })
    body = resp.json()
    assert body["state"]["stage"] == "preferences"
    assert body["state"]["budget"] == 220
    assert body["messages"][0]["kind"] == "taste-prompt"


def test_budget_with_taste_already_known_skips_to_recommendations(client, seeded_dish):
    """Mirrors aiService.ts: if a mood/cuisine was already volunteered
    before budget arrived, don't ask "what are you in the mood for?" again."""
    with _patch_intent(_intent(budget=220, tastes=["Spicy"])):
        resp = client.post("/api/chat/turn", json={
            "state": {"tastes": [], "stage": "budget"}, "user_text": "220, something spicy",
        })
    body = resp.json()
    assert body["state"]["stage"] == "recommendations"
    assert body["state"]["tastes"] == ["Spicy"]
    assert body["messages"][0]["kind"] == "dish-recommendations"
    assert "d-paneer-tikka" in body["messages"][0]["dish_ids"]


def test_preferences_stage_with_few_matches_asks_cuisine(client, seeded_dish):
    """seeded_dish is the only dish in the test DB — one Spicy match, which
    is < 2, so it should ask for a cuisine to narrow instead of answering."""
    with _patch_intent(_intent(tastes=["Spicy"])):
        resp = client.post("/api/chat/turn", json={
            "state": {"budget": 220, "tastes": [], "stage": "preferences"}, "user_text": "spicy",
        })
    body = resp.json()
    assert body["state"]["stage"] == "cuisine"
    assert body["messages"][0]["kind"] == "cuisine-prompt"


def test_cuisine_stage_honest_when_no_full_match(client, seeded_dish):
    """seeded_dish is Indian, not Italian — asking for Italian should say so
    honestly rather than silently substituting the Indian dish."""
    with _patch_intent(_intent(cuisine="Italian")):
        resp = client.post("/api/chat/turn", json={
            "state": {"budget": 220, "tastes": ["Spicy"], "stage": "cuisine"}, "user_text": "italian",
        })
    body = resp.json()
    assert body["state"]["stage"] == "recommendations"
    assert body["messages"][0]["kind"] == "no-match"
    assert "Italian" in body["messages"][0]["text"]
    # still surfaces what IS available at that budget, honestly labeled as such
    assert body["messages"][0]["dish_ids"] == ["d-paneer-tikka"]


def test_recommendations_stage_change_budget_request(client, seeded_dish):
    with _patch_intent(_intent(wants_different_budget=True)):
        resp = client.post("/api/chat/turn", json={
            "state": {"budget": 220, "tastes": ["Spicy"], "stage": "recommendations"}, "user_text": "can I change my budget",
        })
    body = resp.json()
    assert body["state"]["stage"] == "budget"
    assert body["messages"][0]["kind"] == "budget-prompt"


def test_recommendations_stage_widen_search_request(client, seeded_dish):
    with _patch_intent(_intent(wants_more_options=True)):
        resp = client.post("/api/chat/turn", json={
            "state": {"budget": 220, "tastes": ["Spicy"], "stage": "recommendations"}, "user_text": "show me more options",
        })
    body = resp.json()
    assert body["messages"][0]["text"] == "Here are a few more ideas:"
