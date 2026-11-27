def test_list_dishes_includes_seeded_dish(client, seeded_dish):
    resp = client.get("/api/dishes")
    assert resp.status_code == 200
    ids = [d["id"] for d in resp.json()]
    assert "d-paneer-tikka" in ids


def test_get_dish_by_id(client, seeded_dish):
    resp = client.get("/api/dishes/d-paneer-tikka")
    assert resp.status_code == 200
    body = resp.json()
    assert body["name"] == "Paneer Tikka Skewers"
    assert body["base_price"] == 220
    assert len(body["portions"]) == 2
    assert len(body["customizations"]) == 2


def test_get_dish_unknown_id_404(client, seeded_dish):
    resp = client.get("/api/dishes/d-does-not-exist")
    assert resp.status_code == 404


def test_dish_available_when_ingredient_in_stock(client, seeded_dish):
    """seeded_ingredient has available=5, reserved=1 -> 4kg free."""
    resp = client.get("/api/dishes/d-paneer-tikka")
    assert resp.json()["available"] is True
    assert resp.json()["unavailable_reason"] is None


def test_dish_unavailable_when_ingredient_out_of_stock(client, db, seeded_dish, seeded_ingredient):
    """Availability is computed live from stock, never a hand-set flag —
    exhausting the required ingredient should flip the dish to unavailable
    even though its own `available` column is still True."""
    seeded_ingredient.reserved = seeded_ingredient.available
    db.merge(seeded_ingredient)
    db.commit()

    resp = client.get("/api/dishes/d-paneer-tikka")
    body = resp.json()
    assert body["available"] is False
    assert "Paneer" in body["unavailable_reason"]


def test_dish_manual_flag_overrides_stock(client, db, seeded_dish):
    """A dish pulled from sale by staff stays unavailable even with
    ingredients in stock."""
    seeded_dish.available = False
    seeded_dish.unavailable_reason = "Recipe retired"
    db.merge(seeded_dish)
    db.commit()

    resp = client.get("/api/dishes/d-paneer-tikka")
    body = resp.json()
    assert body["available"] is False
    assert body["unavailable_reason"] == "Recipe retired"


def test_price_defaults_to_default_portion_and_no_addons(client, seeded_dish):
    resp = client.post("/api/dishes/d-paneer-tikka/price", json={"option_ids": ["d-paneer-tikka:spice:mild"]})
    assert resp.status_code == 200
    body = resp.json()
    assert body["unit_price"] == 220  # base price, "full" is the default portion (priceDelta 0)


def test_price_reflects_portion_delta(client, seeded_dish):
    resp = client.post("/api/dishes/d-paneer-tikka/price", json={
        "portion_id": "d-paneer-tikka:half", "option_ids": ["d-paneer-tikka:spice:mild"],
    })
    assert resp.json()["unit_price"] == 160  # 220 - 60


def test_price_adds_available_addon(client, seeded_dish):
    resp = client.post("/api/dishes/d-paneer-tikka/price", json={
        "option_ids": ["d-paneer-tikka:spice:mild", "d-paneer-tikka:addons:extra-chutney"],
    })
    assert resp.json()["unit_price"] == 240  # 220 + 20


def test_price_rejects_missing_required_group(client, seeded_dish):
    resp = client.post("/api/dishes/d-paneer-tikka/price", json={"option_ids": []})
    assert resp.status_code == 400
    assert "Spice Level" in resp.json()["detail"]


def test_price_rejects_unknown_option_id(client, seeded_dish):
    resp = client.post("/api/dishes/d-paneer-tikka/price", json={"option_ids": ["not-a-real-option"]})
    assert resp.status_code == 400


def test_price_rejects_two_picks_in_single_select_group(client, seeded_dish):
    resp = client.post("/api/dishes/d-paneer-tikka/price", json={
        "option_ids": ["d-paneer-tikka:spice:mild", "d-paneer-tikka:spice:medium"],
    })
    assert resp.status_code == 400


def test_price_rejects_unavailable_option(client, seeded_dish):
    resp = client.post("/api/dishes/d-paneer-tikka/price", json={
        "option_ids": ["d-paneer-tikka:spice:mild", "d-paneer-tikka:addons:extra-cheese"],
    })
    assert resp.status_code == 400
    assert "Extra Cheese Layer" in resp.json()["detail"]


def test_price_unknown_dish_404(client):
    resp = client.post("/api/dishes/d-does-not-exist/price", json={"option_ids": []})
    assert resp.status_code == 404


def test_nutrition_unchanged_with_zero_delta_addon(client, seeded_dish):
    resp = client.post("/api/dishes/d-paneer-tikka/price", json={"option_ids": ["d-paneer-tikka:spice:mild"]})
    nutrition = resp.json()["nutrition"]
    assert nutrition["calories"] == 310
    assert nutrition["protein_g"] == 18


def test_nutrition_adjusted_by_addon_delta(client, seeded_dish):
    """The whole point of per-customization nutrition: picking an add-on
    must actually move the numbers, not just the price."""
    resp = client.post("/api/dishes/d-paneer-tikka/price", json={
        "option_ids": ["d-paneer-tikka:spice:mild", "d-paneer-tikka:addons:extra-chutney"],
    })
    nutrition = resp.json()["nutrition"]
    assert nutrition["calories"] == 310 + 15
    assert nutrition["protein_g"] == 18 + 0.5
    assert nutrition["carbs_g"] == 9 + 2
    assert nutrition["fat_g"] == 22 + 0.5


def test_nutrition_none_when_dish_has_no_base_nutrition(client, db, seeded_dish):
    """Never invent a baseline — a dish with no logged nutrition stays
    None end to end, even after customization."""
    seeded_dish.calories = None
    seeded_dish.protein_g = None
    seeded_dish.carbs_g = None
    seeded_dish.fat_g = None
    seeded_dish.nutrition_source = None
    db.merge(seeded_dish)
    db.commit()

    resp = client.post("/api/dishes/d-paneer-tikka/price", json={"option_ids": ["d-paneer-tikka:spice:mild"]})
    nutrition = resp.json()["nutrition"]
    assert nutrition == {"calories": None, "protein_g": None, "carbs_g": None, "fat_g": None, "source": None}


def test_list_ingredients(client, seeded_ingredient):
    resp = client.get("/api/ingredients")
    assert resp.status_code == 200
    ids = [i["id"] for i in resp.json()]
    assert "ing-paneer" in ids
