"""One-off, idempotent seed: mirrors frontend/src/mocks/dishes.ts and
frontend/src/mocks/ingredients.ts into the real database.

Run with: python -m app.seed_catalog_data
"""
from app.db.session import SessionLocal
from app.models.dish import CustomizationGroup, CustomizationOption, Dish, DishIngredient, PortionOption
from app.models.ingredient import Ingredient

INGREDIENTS = [
    dict(id="ing-paneer", name="Paneer", unit="kg", available=8.4, reserved=1.2, reorder_threshold=3, supplier="Fresh Dairy Co."),
    dict(id="ing-mozzarella", name="Mozzarella", unit="kg", available=1.1, reserved=0.4, reorder_threshold=2, supplier="Alpine Cheese Imports"),
    dict(id="ing-flour", name="Refined Flour", unit="kg", available=22, reserved=2, reorder_threshold=5, supplier="Golden Mills"),
    dict(id="ing-potato", name="Potato", unit="kg", available=14, reserved=1.5, reorder_threshold=4, supplier="Local Farms Collective"),
    dict(id="ing-tamarind-water", name="Tamarind Water (Pani Puri)", unit="L", available=6, reserved=0.5, reorder_threshold=2, supplier="Chaat Essentials"),
    dict(id="ing-puri", name="Puri Shells", unit="pcs", available=240, reserved=30, reorder_threshold=60, supplier="Chaat Essentials"),
    dict(id="ing-cream", name="Fresh Cream", unit="L", available=3.2, reserved=0.3, reorder_threshold=1.5, supplier="Fresh Dairy Co."),
    dict(id="ing-coffee-beans", name="Coffee Beans", unit="kg", available=5.5, reserved=0.2, reorder_threshold=1.5, supplier="Western Ghats Roasters"),
    dict(id="ing-chocolate", name="Dark Chocolate", unit="kg", available=2.8, reserved=0.2, reorder_threshold=1, supplier="Belgica Imports"),
    dict(id="ing-tomato", name="Tomato", unit="kg", available=9, reserved=1, reorder_threshold=3, supplier="Local Farms Collective"),
    dict(id="ing-bread", name="Sourdough Bread", unit="loaves", available=11, reserved=1, reorder_threshold=4, supplier="Crème & Crumb Bakery"),
    dict(id="ing-milk", name="Milk", unit="L", available=18, reserved=2, reorder_threshold=6, supplier="Fresh Dairy Co."),
    dict(id="ing-sprouts", name="Mixed Sprouts", unit="kg", available=4.5, reserved=0.3, reorder_threshold=1.5, supplier="Local Farms Collective"),
    dict(id="ing-lentils", name="Black Lentils", unit="kg", available=10, reserved=1, reorder_threshold=3, supplier="Local Farms Collective"),
    dict(id="ing-rice", name="Basmati Rice", unit="kg", available=16, reserved=1.5, reorder_threshold=4, supplier="Golden Mills"),
    dict(id="ing-mixed-veg", name="Mixed Vegetables", unit="kg", available=12, reserved=1, reorder_threshold=3, supplier="Local Farms Collective"),
    dict(id="ing-spinach", name="Spinach", unit="kg", available=6, reserved=0.5, reorder_threshold=2, supplier="Local Farms Collective"),
    dict(id="ing-lettuce", name="Lettuce", unit="kg", available=5, reserved=0.5, reorder_threshold=1.5, supplier="Local Farms Collective"),
    dict(id="ing-mushroom", name="Mushroom", unit="kg", available=4, reserved=0.3, reorder_threshold=1.5, supplier="Local Farms Collective"),
    dict(id="ing-mango", name="Mango Pulp", unit="L", available=7, reserved=0.5, reorder_threshold=2, supplier="Local Farms Collective"),
    dict(id="ing-lime", name="Lime", unit="kg", available=4, reserved=0.3, reorder_threshold=1, supplier="Local Farms Collective"),
]


def opt(id, label, price, available=True, unavailable_reason=None, cal=0, p=0, c=0, f=0):
    """A customization option. cal/p/c/f are the nutrition delta this choice
    adds to the dish's base figures (0 for options that don't meaningfully
    change nutrition, e.g. spice level or crust style) — estimated, same
    basis as the dish-level nutrition columns."""
    return dict(id=id, label=label, price=price, available=available, unavailable_reason=unavailable_reason,
                calories_delta=cal, protein_delta_g=p, carbs_delta_g=c, fat_delta_g=f)


DISHES = [
    dict(
        id="d-paneer-tikka", name="Paneer Tikka Skewers",
        description="Char-grilled cottage cheese marinated in smoky tandoori spices, served with mint chutney.",
        image="🧀", photo="food/paneer-tikka.jpg", base_price=220, cuisine="Indian",
        tastes=["Spicy", "Savory"], dietary=["Vegetarian"], allergens=["Dairy"], tags=["Bestseller"],
        calories=310, protein_g=18, carbs_g=9, fat_g=22, nutrition_source="estimated",
        rating=4.6, rating_count=212, required_ingredient_ids=["ing-paneer"],
        portions=[
            dict(id="half", label="Half (4 pcs)", price_delta=-60, is_default=False),
            dict(id="full", label="Full (8 pcs)", price_delta=0, is_default=True),
        ],
        customizations=[
            dict(id="spice", name="Spice Level", required=True, multi_select=False, options=[
                opt("mild", "Mild", 0),
                opt("medium", "Medium", 0),
                opt("extra-hot", "Extra Hot", 0),
            ]),
            dict(id="addons", name="Add-ons", required=False, multi_select=True, options=[
                opt("extra-chutney", "Extra Mint Chutney", 20, cal=15, c=3, f=1),
                opt("extra-cheese", "Extra Cheese Layer", 40, cal=90, p=6, c=1, f=7),
            ]),
        ],
    ),
    dict(
        id="d-margherita", name="Classic Margherita Pizza",
        description="Wood-fired base, san marzano tomato sauce, fresh mozzarella and basil.",
        image="🍕", photo="food/margherita-pizza.jpg", base_price=320, cuisine="Italian",
        tastes=["Cheesy", "Savory"], dietary=["Vegetarian"], allergens=["Dairy", "Gluten"], tags=["Bestseller"],
        calories=640, protein_g=24, carbs_g=78, fat_g=22, nutrition_source="estimated",
        rating=4.7, rating_count=340, required_ingredient_ids=["ing-mozzarella", "ing-flour", "ing-tomato"],
        portions=[
            dict(id="7in", label="7\" Personal", price_delta=-80, is_default=False),
            dict(id="10in", label="10\" Regular", price_delta=0, is_default=True),
            dict(id="12in", label="12\" Large", price_delta=120, is_default=False),
        ],
        customizations=[
            dict(id="crust", name="Crust", required=True, multi_select=False, options=[
                opt("classic", "Classic Hand-Tossed", 0),
                opt("thin", "Thin Crust", 0, cal=-60, p=-2, c=-8, f=-2),
                opt("cheese-burst", "Cheese Burst", 70, available=False, unavailable_reason="Mozzarella running low", cal=120, p=6, c=4, f=9),
            ]),
            dict(id="toppings", name="Extra Toppings", required=False, multi_select=True, options=[
                opt("olives", "Olives", 30, cal=25, c=1, f=2.5),
                opt("jalapeno", "Jalapeño", 30, cal=5, c=1),
                opt("extra-cheese", "Extra Mozzarella", 50, available=False, unavailable_reason="Out of stock", cal=80, p=5, c=1, f=6),
            ]),
        ],
    ),
    dict(
        id="d-pani-puri", name="Pani Puri",
        description="Crisp semolina puris filled with spiced potato, sprouts and tangy tamarind water. A street-food classic.",
        image="🥟", photo="food/pani-puri.jpg", base_price=90, cuisine="Street Food",
        tastes=["Tangy", "Spicy", "Crunchy"], dietary=["Vegetarian", "Vegan"], allergens=[], tags=["Chef's Pick", "Crowd Favorite"],
        calories=180, protein_g=4, carbs_g=32, fat_g=4, nutrition_source="estimated",
        rating=4.8, rating_count=501, required_ingredient_ids=["ing-tamarind-water", "ing-puri", "ing-potato"],
        portions=[
            dict(id="6pc", label="6 pcs", price_delta=-30, is_default=False),
            dict(id="12pc", label="12 pcs (Full Plate)", price_delta=0, is_default=True),
        ],
        customizations=[
            dict(id="water", name="Pani Style", required=True, multi_select=False, options=[
                opt("spicy-water", "Spicy Pani", 0),
                opt("sweet-water", "Sweet & Tangy Pani", 0, cal=20, c=5),
                opt("mixed-water", "Mixed (Half-Half)", 10, cal=10, c=2.5),
            ]),
        ],
    ),
    dict(
        id="d-bhel-puri", name="Bhel Puri",
        description="Puffed rice tossed with crunchy sev, onion, tomato, tamarind and mint chutney.",
        image="🥗", photo="food/bhel-puri.jpg", base_price=110, cuisine="Street Food",
        tastes=["Tangy", "Crunchy"], dietary=["Vegetarian", "Vegan"], allergens=[], tags=[],
        calories=220, protein_g=5, carbs_g=38, fat_g=6, nutrition_source="estimated",
        rating=4.5, rating_count=188, required_ingredient_ids=["ing-potato"],
        portions=[dict(id="reg", label="Regular", price_delta=0, is_default=True)],
        customizations=[
            dict(id="spice", name="Spice Level", required=False, multi_select=False, options=[
                opt("mild", "Mild", 0),
                opt("spicy", "Spicy", 0),
            ]),
        ],
    ),
    dict(
        id="d-club-sandwich", name="Grilled Club Sandwich",
        description="Triple-layer sourdough with grilled vegetables, cheese and herbed mayo.",
        image="🥪", photo="food/club-sandwich.jpg", base_price=190, cuisine="Continental",
        tastes=["Cheesy", "Savory"], dietary=["Vegetarian"], allergens=["Dairy", "Gluten"], tags=[],
        calories=420, protein_g=14, carbs_g=46, fat_g=18, nutrition_source="estimated",
        rating=4.4, rating_count=97, required_ingredient_ids=["ing-bread"],
        portions=[dict(id="reg", label="Regular (6 pcs)", price_delta=0, is_default=True)],
        customizations=[
            dict(id="addons", name="Add-ons", required=False, multi_select=True, options=[
                opt("extra-cheese", "Extra Cheese", 35, cal=70, p=4, c=1, f=6),
                opt("fries", "Side of Fries", 60, cal=320, p=4, c=40, f=16),
            ]),
        ],
    ),
    dict(
        id="d-cold-coffee", name="Iced Cold Coffee",
        description="Slow-brewed espresso, cold milk and a whisper of vanilla over ice.",
        image="🥤", photo="food/iced-coffee.jpg", base_price=140, cuisine="Beverages",
        tastes=["Sweet"], dietary=["Vegetarian"], allergens=["Dairy"], tags=[],
        calories=190, protein_g=5, carbs_g=24, fat_g=7, nutrition_source="estimated",
        rating=4.5, rating_count=260, required_ingredient_ids=["ing-coffee-beans", "ing-milk"],
        portions=[
            dict(id="reg", label="Regular", price_delta=0, is_default=True),
            dict(id="large", label="Large", price_delta=40, is_default=False),
        ],
        customizations=[
            dict(id="milk", name="Milk Type", required=False, multi_select=False, options=[
                opt("full-cream", "Full Cream", 0),
                opt("oat", "Oat Milk", 30, cal=-10, p=-2, c=3, f=-1),
            ]),
        ],
    ),
    dict(
        id="d-choco-lava", name="Molten Chocolate Lava Cake",
        description="Warm dark chocolate cake with a liquid centre, vanilla bean ice cream on the side.",
        image="🍫", photo="food/chocolate-lava-cake.jpg", base_price=170, cuisine="Bakery",
        tastes=["Sweet"], dietary=["Vegetarian"], allergens=["Dairy", "Egg", "Gluten"], tags=["Bestseller", "Chef's Pick"],
        calories=480, protein_g=7, carbs_g=54, fat_g=24, nutrition_source="verified",
        rating=4.9, rating_count=410, required_ingredient_ids=["ing-chocolate", "ing-cream"],
        portions=[dict(id="reg", label="Single", price_delta=0, is_default=True)],
        customizations=[
            dict(id="addons", name="Add-ons", required=False, multi_select=True, options=[
                opt("extra-icecream", "Extra Scoop", 50, cal=110, p=2, c=12, f=6),
            ]),
        ],
    ),
    dict(
        id="d-sprout-salad", name="Sprouts & Pomegranate Salad",
        description="Mixed sprouts, pomegranate, cucumber and a citrus dressing. Light and refreshing.",
        image="🥙", photo="food/sprouts-salad.jpg", base_price=130, cuisine="Continental",
        tastes=["Light", "Tangy"], dietary=["Vegetarian", "Vegan", "Gluten-Free"], allergens=[], tags=[],
        calories=160, protein_g=9, carbs_g=22, fat_g=3, nutrition_source="estimated",
        rating=4.3, rating_count=64, required_ingredient_ids=["ing-sprouts"],
        portions=[dict(id="reg", label="Regular", price_delta=0, is_default=True)],
        customizations=[],
    ),
    dict(
        id="d-croissant", name="Butter Croissant",
        description="Laminated, flaky, baked fresh every morning in-house.",
        image="🥐", photo="food/croissant.jpg", base_price=90, cuisine="Bakery",
        tastes=["Sweet", "Crunchy"], dietary=["Vegetarian"], allergens=["Dairy", "Gluten"], tags=[],
        calories=280, protein_g=5, carbs_g=30, fat_g=15, nutrition_source="verified",
        rating=4.6, rating_count=145, required_ingredient_ids=["ing-flour"],
        portions=[dict(id="reg", label="Regular", price_delta=0, is_default=True)],
        customizations=[
            dict(id="addons", name="Add-ons", required=False, multi_select=True, options=[
                opt("jam", "Butter & Jam", 15, cal=60, c=10, f=2),
            ]),
        ],
    ),
    dict(
        id="d-pasta-alfredo", name="Creamy Alfredo Pasta",
        description="Fettuccine in a slow-cooked parmesan cream sauce with cracked pepper.",
        image="🍝", photo="food/alfredo-pasta.jpg", base_price=260, cuisine="Italian",
        tastes=["Cheesy", "Savory"], dietary=["Vegetarian"], allergens=["Dairy", "Gluten"], tags=[],
        calories=590, protein_g=16, carbs_g=62, fat_g=28, nutrition_source="estimated",
        rating=4.5, rating_count=132, required_ingredient_ids=["ing-flour", "ing-cream"],
        portions=[
            dict(id="half", label="Half Plate", price_delta=-70, is_default=False),
            dict(id="full", label="Full Plate", price_delta=0, is_default=True),
        ],
        customizations=[
            dict(id="protein", name="Add Protein", required=False, multi_select=False, options=[
                opt("none", "None", 0),
                opt("paneer", "Grilled Paneer", 70, cal=120, p=9, c=2, f=8),
            ]),
        ],
    ),
    dict(
        id="d-masala-chai", name="Masala Chai",
        description="Hand-pounded spices, slow-simmered with milk. Comfort in a cup.",
        image="☕", photo="food/masala-chai.jpg", base_price=60, cuisine="Beverages",
        tastes=["Sweet", "Spicy"], dietary=["Vegetarian"], allergens=["Dairy"], tags=[],
        calories=90, protein_g=2, carbs_g=14, fat_g=3, nutrition_source="estimated",
        rating=4.7, rating_count=390, required_ingredient_ids=["ing-milk"],
        portions=[dict(id="reg", label="Regular", price_delta=0, is_default=True)],
        customizations=[],
    ),

    # --- Indian (+5) ---
    dict(
        id="d-dal-makhani", name="Dal Makhani",
        description="Black lentils, slow-simmered overnight with butter and cream.",
        image="🍲", photo="food/dal-makhani.jpg", base_price=190, cuisine="Indian",
        tastes=["Savory", "Spicy"], dietary=["Vegetarian", "Gluten-Free"], allergens=["Dairy"], tags=["Chef's Pick"],
        calories=320, protein_g=12, carbs_g=30, fat_g=16, nutrition_source="estimated",
        rating=4.6, rating_count=145, required_ingredient_ids=["ing-lentils", "ing-cream"],
        portions=[dict(id="reg", label="Regular", price_delta=0, is_default=True)],
        customizations=[],
    ),
    dict(
        id="d-veg-biryani", name="Vegetable Biryani",
        description="Fragrant basmati rice layered with spiced mixed vegetables, slow-cooked dum style.",
        image="🍚", photo="food/vegetable-biryani.jpg", base_price=210, cuisine="Indian",
        tastes=["Spicy", "Savory"], dietary=["Vegetarian", "Vegan"], allergens=[], tags=[],
        calories=480, protein_g=10, carbs_g=78, fat_g=14, nutrition_source="estimated",
        rating=4.5, rating_count=167, required_ingredient_ids=["ing-rice", "ing-mixed-veg"],
        portions=[
            dict(id="half", label="Half", price_delta=-60, is_default=False),
            dict(id="full", label="Full", price_delta=0, is_default=True),
        ],
        customizations=[
            dict(id="addons", name="Add-ons", required=False, multi_select=True, options=[
                opt("raita", "Raita", 30, cal=60, p=2, c=6, f=3),
            ]),
        ],
    ),
    dict(
        id="d-palak-paneer", name="Palak Paneer",
        description="Cottage cheese cubes in a silky, mildly spiced spinach purée.",
        image="🥬", photo="food/palak-paneer.jpg", base_price=230, cuisine="Indian",
        tastes=["Savory", "Light"], dietary=["Vegetarian", "Gluten-Free"], allergens=["Dairy"], tags=[],
        calories=340, protein_g=16, carbs_g=12, fat_g=24, nutrition_source="estimated",
        rating=4.5, rating_count=120, required_ingredient_ids=["ing-paneer", "ing-spinach"],
        portions=[dict(id="reg", label="Regular", price_delta=0, is_default=True)],
        customizations=[],
    ),

    # --- Italian (+5) ---
    dict(
        id="d-arrabbiata", name="Penne Arrabbiata",
        description="Penne tossed in a fiery garlic-chilli tomato sauce.",
        image="🍝", photo="food/penne-arrabbiata.jpg", base_price=240, cuisine="Italian",
        tastes=["Spicy", "Tangy", "Savory"], dietary=["Vegetarian", "Vegan"], allergens=["Gluten"], tags=[],
        calories=420, protein_g=12, carbs_g=68, fat_g=10, nutrition_source="estimated",
        rating=4.4, rating_count=95, required_ingredient_ids=["ing-flour", "ing-tomato"],
        portions=[
            dict(id="half", label="Half Plate", price_delta=-60, is_default=False),
            dict(id="full", label="Full Plate", price_delta=0, is_default=True),
        ],
        customizations=[],
    ),
    dict(
        id="d-veg-lasagna", name="Vegetable Lasagna",
        description="Layers of pasta, roasted vegetables and béchamel, baked till bubbling.",
        image="🍝", photo="food/vegetable-lasagna.jpg", base_price=280, cuisine="Italian",
        tastes=["Cheesy", "Savory"], dietary=["Vegetarian"], allergens=["Dairy", "Gluten", "Egg"], tags=[],
        calories=540, protein_g=22, carbs_g=48, fat_g=28, nutrition_source="estimated",
        rating=4.5, rating_count=88, required_ingredient_ids=["ing-mozzarella", "ing-flour", "ing-tomato"],
        portions=[dict(id="reg", label="Regular", price_delta=0, is_default=True)],
        customizations=[],
    ),
    dict(
        id="d-bruschetta", name="Bruschetta",
        description="Toasted sourdough topped with tomato, basil and olive oil.",
        image="🍅", photo="food/bruschetta.jpg", base_price=160, cuisine="Italian",
        tastes=["Tangy", "Savory", "Crunchy"], dietary=["Vegetarian", "Vegan"], allergens=["Gluten"], tags=[],
        calories=220, protein_g=5, carbs_g=30, fat_g=8, nutrition_source="estimated",
        rating=4.3, rating_count=60, required_ingredient_ids=["ing-bread", "ing-tomato"],
        portions=[dict(id="reg", label="Regular", price_delta=0, is_default=True)],
        customizations=[],
    ),
    dict(
        id="d-garlic-bread", name="Cheesy Garlic Bread",
        description="Sourdough baked with garlic butter and melted mozzarella.",
        image="🥖", photo="food/cheesy-garlic-bread.jpg", base_price=110, cuisine="Italian",
        tastes=["Cheesy", "Savory", "Crunchy"], dietary=["Vegetarian"], allergens=["Gluten", "Dairy"], tags=[],
        calories=280, protein_g=6, carbs_g=34, fat_g=12, nutrition_source="estimated",
        rating=4.4, rating_count=90, required_ingredient_ids=["ing-bread", "ing-mozzarella"],
        portions=[dict(id="reg", label="Regular", price_delta=0, is_default=True)],
        customizations=[],
    ),

    # --- Continental (+5) ---
    dict(
        id="d-caesar-salad", name="Caesar Salad",
        description="Crisp lettuce, parmesan shavings, croutons and a classic caesar dressing.",
        image="🥗", photo="food/caesar-salad.jpg", base_price=190, cuisine="Continental",
        tastes=["Savory", "Crunchy"], dietary=["Vegetarian"], allergens=["Dairy", "Egg", "Gluten"], tags=[],
        calories=310, protein_g=10, carbs_g=18, fat_g=22, nutrition_source="estimated",
        rating=4.3, rating_count=70, required_ingredient_ids=["ing-lettuce", "ing-bread"],
        portions=[dict(id="reg", label="Regular", price_delta=0, is_default=True)],
        customizations=[
            dict(id="protein", name="Add Protein", required=False, multi_select=False, options=[
                opt("none", "None", 0),
                opt("paneer", "Grilled Paneer", 70, cal=120, p=9, c=2, f=8),
            ]),
        ],
    ),
    dict(
        id="d-mushroom-soup", name="Cream of Mushroom Soup",
        description="Velvety mushroom soup finished with fresh cream and cracked pepper.",
        image="🍄", photo="food/cream-of-mushroom-soup.jpg", base_price=150, cuisine="Continental",
        tastes=["Savory", "Light"], dietary=["Vegetarian"], allergens=["Dairy"], tags=[],
        calories=210, protein_g=6, carbs_g=16, fat_g=14, nutrition_source="estimated",
        rating=4.4, rating_count=55, required_ingredient_ids=["ing-mushroom", "ing-cream"],
        portions=[dict(id="reg", label="Regular", price_delta=0, is_default=True)],
        customizations=[],
    ),
    dict(
        id="d-mac-cheese", name="Mac & Cheese",
        description="Elbow macaroni baked in a rich three-cheese sauce.",
        image="🧀", photo="food/mac-and-cheese.jpg", base_price=220, cuisine="Continental",
        tastes=["Cheesy", "Savory"], dietary=["Vegetarian"], allergens=["Dairy", "Gluten"], tags=["Bestseller"],
        calories=560, protein_g=20, carbs_g=58, fat_g=26, nutrition_source="estimated",
        rating=4.5, rating_count=130, required_ingredient_ids=["ing-mozzarella", "ing-flour", "ing-cream"],
        portions=[dict(id="reg", label="Regular", price_delta=0, is_default=True)],
        customizations=[
            dict(id="addons", name="Add-ons", required=False, multi_select=True, options=[
                opt("extra-cheese", "Extra Cheese", 35, cal=70, p=4, c=1, f=6),
                opt("jalapeno", "Jalapeños", 20, cal=10, c=2),
            ]),
        ],
    ),
    dict(
        id="d-veg-panini", name="Grilled Veg Panini",
        description="Pressed ciabatta with roasted vegetables, mozzarella and pesto.",
        image="🥪", photo="food/grilled-veg-panini.jpg", base_price=200, cuisine="Continental",
        tastes=["Cheesy", "Savory", "Crunchy"], dietary=["Vegetarian"], allergens=["Gluten", "Dairy"], tags=[],
        calories=380, protein_g=14, carbs_g=42, fat_g=16, nutrition_source="estimated",
        rating=4.3, rating_count=75, required_ingredient_ids=["ing-bread", "ing-mozzarella", "ing-tomato"],
        portions=[dict(id="reg", label="Regular", price_delta=0, is_default=True)],
        customizations=[],
    ),

    # --- Street Food (+5) ---
    dict(
        id="d-vada-pav", name="Vada Pav",
        description="Spiced potato fritter in a soft pav with garlic chutney. Mumbai's favourite.",
        image="🥔", photo="food/vada-pav.jpg", base_price=70, cuisine="Street Food",
        tastes=["Spicy", "Savory", "Crunchy"], dietary=["Vegetarian", "Vegan"], allergens=["Gluten"], tags=["Crowd Favorite"],
        calories=280, protein_g=6, carbs_g=42, fat_g=10, nutrition_source="estimated",
        rating=4.6, rating_count=180, required_ingredient_ids=["ing-potato", "ing-bread"],
        portions=[dict(id="reg", label="Regular", price_delta=0, is_default=True)],
        customizations=[
            dict(id="spice", name="Chutney Spice", required=False, multi_select=False, options=[
                opt("mild", "Mild", 0), opt("spicy", "Spicy", 0),
            ]),
        ],
    ),
    dict(
        id="d-dahi-puri", name="Dahi Puri",
        description="Crisp puris filled with potato, yogurt and sweet-tangy chutneys.",
        image="🥟", photo="food/dahi-puri.jpg", base_price=100, cuisine="Street Food",
        tastes=["Tangy", "Sweet", "Crunchy"], dietary=["Vegetarian"], allergens=["Dairy"], tags=[],
        calories=210, protein_g=5, carbs_g=30, fat_g=7, nutrition_source="estimated",
        rating=4.5, rating_count=140, required_ingredient_ids=["ing-puri", "ing-potato"],
        portions=[dict(id="reg", label="Regular", price_delta=0, is_default=True)],
        customizations=[],
    ),
    dict(
        id="d-samosa-chaat", name="Samosa Chaat",
        description="Crushed samosas loaded with chickpeas, yogurt, chutneys and sev.",
        image="🫓", photo="food/samosa-chaat.jpg", base_price=120, cuisine="Street Food",
        tastes=["Spicy", "Tangy", "Crunchy"], dietary=["Vegetarian"], allergens=["Dairy", "Gluten"], tags=["Chef's Pick"],
        calories=340, protein_g=7, carbs_g=46, fat_g=15, nutrition_source="estimated",
        rating=4.6, rating_count=165, required_ingredient_ids=["ing-potato", "ing-flour"],
        portions=[dict(id="reg", label="Regular", price_delta=0, is_default=True)],
        customizations=[],
    ),
    dict(
        id="d-sev-puri", name="Sev Puri",
        description="Crisp puris topped with potato, onion, chutneys and crunchy sev.",
        image="🥗", photo="food/sev-puri.jpg", base_price=90, cuisine="Street Food",
        tastes=["Tangy", "Crunchy", "Spicy"], dietary=["Vegetarian", "Vegan"], allergens=[], tags=[],
        calories=230, protein_g=5, carbs_g=34, fat_g=8, nutrition_source="estimated",
        rating=4.4, rating_count=112, required_ingredient_ids=["ing-puri", "ing-potato"],
        portions=[dict(id="reg", label="Regular", price_delta=0, is_default=True)],
        customizations=[],
    ),
    dict(
        id="d-aloo-tikki", name="Aloo Tikki Chaat",
        description="Pan-crisped potato patties topped with yogurt, chutneys and spices.",
        image="🥙", photo="food/aloo-tikki-chaat.jpg", base_price=90, cuisine="Street Food",
        tastes=["Spicy", "Tangy", "Crunchy"], dietary=["Vegetarian"], allergens=["Dairy"], tags=[],
        calories=260, protein_g=5, carbs_g=34, fat_g=11, nutrition_source="estimated",
        rating=4.5, rating_count=130, required_ingredient_ids=["ing-potato"],
        portions=[dict(id="reg", label="Regular", price_delta=0, is_default=True)],
        customizations=[],
    ),

    # --- Bakery (+5) ---
    dict(
        id="d-red-velvet-cupcake", name="Red Velvet Cupcake",
        description="Cocoa sponge with a swirl of cream cheese frosting.",
        image="🧁", photo="food/red-velvet-cupcake.jpg", base_price=110, cuisine="Bakery",
        tastes=["Sweet"], dietary=["Vegetarian"], allergens=["Dairy", "Egg", "Gluten"], tags=[],
        calories=320, protein_g=4, carbs_g=42, fat_g=15, nutrition_source="estimated",
        rating=4.6, rating_count=150, required_ingredient_ids=["ing-flour", "ing-cream"],
        portions=[dict(id="reg", label="Regular", price_delta=0, is_default=True)],
        customizations=[],
    ),
    dict(
        id="d-cinnamon-roll", name="Cinnamon Roll",
        description="Soft laminated dough swirled with cinnamon sugar, glazed warm.",
        image="🥐", photo="food/cinnamon-roll.jpg", base_price=100, cuisine="Bakery",
        tastes=["Sweet"], dietary=["Vegetarian"], allergens=["Dairy", "Egg", "Gluten"], tags=["Bestseller"],
        calories=380, protein_g=6, carbs_g=54, fat_g=16, nutrition_source="estimated",
        rating=4.7, rating_count=175, required_ingredient_ids=["ing-flour"],
        portions=[dict(id="reg", label="Regular", price_delta=0, is_default=True)],
        customizations=[],
    ),
    dict(
        id="d-cheesecake", name="New York Cheesecake",
        description="Dense, creamy baked cheesecake on a buttery biscuit base.",
        image="🍰", photo="food/new-york-cheesecake.jpg", base_price=180, cuisine="Bakery",
        tastes=["Sweet", "Cheesy"], dietary=["Vegetarian"], allergens=["Dairy", "Egg", "Gluten"], tags=["Bestseller"],
        calories=410, protein_g=7, carbs_g=36, fat_g=27, nutrition_source="estimated",
        rating=4.8, rating_count=220, required_ingredient_ids=["ing-cream"],
        portions=[dict(id="reg", label="Slice", price_delta=0, is_default=True)],
        customizations=[],
    ),
    dict(
        id="d-brownie", name="Fudge Brownie",
        description="Dense, fudgy dark chocolate brownie, warmed on request.",
        image="🍫", photo="food/fudge-brownie.jpg", base_price=130, cuisine="Bakery",
        tastes=["Sweet"], dietary=["Vegetarian"], allergens=["Dairy", "Egg", "Gluten"], tags=[],
        calories=390, protein_g=5, carbs_g=48, fat_g=20, nutrition_source="estimated",
        rating=4.7, rating_count=190, required_ingredient_ids=["ing-chocolate"],
        portions=[dict(id="reg", label="Regular", price_delta=0, is_default=True)],
        customizations=[
            dict(id="addons", name="Add-ons", required=False, multi_select=True, options=[
                opt("icecream", "Scoop of Ice Cream", 50, cal=110, p=2, c=12, f=6),
            ]),
        ],
    ),
    dict(
        id="d-blueberry-muffin", name="Blueberry Muffin",
        description="Fluffy muffin studded with real blueberries, baked fresh daily.",
        image="🧁", photo="food/blueberry-muffin.jpg", base_price=95, cuisine="Bakery",
        tastes=["Sweet"], dietary=["Vegetarian"], allergens=["Dairy", "Egg", "Gluten"], tags=[],
        calories=310, protein_g=5, carbs_g=44, fat_g=13, nutrition_source="estimated",
        rating=4.5, rating_count=110, required_ingredient_ids=["ing-flour"],
        portions=[dict(id="reg", label="Regular", price_delta=0, is_default=True)],
        customizations=[],
    ),

    # --- Beverages (+5) ---
    dict(
        id="d-cappuccino", name="Cappuccino",
        description="Double espresso with steamed milk and a thick layer of foam.",
        image="☕", photo="food/cappuccino.jpg", base_price=130, cuisine="Beverages",
        tastes=["Sweet"], dietary=["Vegetarian"], allergens=["Dairy"], tags=[],
        calories=120, protein_g=6, carbs_g=10, fat_g=6, nutrition_source="estimated",
        rating=4.6, rating_count=210, required_ingredient_ids=["ing-coffee-beans", "ing-milk"],
        portions=[
            dict(id="reg", label="Regular", price_delta=0, is_default=True),
            dict(id="large", label="Large", price_delta=30, is_default=False),
        ],
        customizations=[
            dict(id="milk", name="Milk Type", required=False, multi_select=False, options=[
                opt("full-cream", "Full Cream", 0),
                opt("oat", "Oat Milk", 30, cal=-10, p=-2, c=3, f=-1),
            ]),
        ],
    ),
    dict(
        id="d-mango-lassi", name="Mango Lassi",
        description="Chilled yogurt blended with ripe mango pulp.",
        image="🥭", photo="food/mango-lassi.jpg", base_price=120, cuisine="Beverages",
        tastes=["Sweet"], dietary=["Vegetarian"], allergens=["Dairy"], tags=["Crowd Favorite"],
        calories=230, protein_g=6, carbs_g=38, fat_g=6, nutrition_source="estimated",
        rating=4.7, rating_count=240, required_ingredient_ids=["ing-milk", "ing-mango"],
        portions=[
            dict(id="reg", label="Regular", price_delta=0, is_default=True),
            dict(id="large", label="Large", price_delta=30, is_default=False),
        ],
        customizations=[],
    ),
    dict(
        id="d-virgin-mojito", name="Virgin Mojito",
        description="Fresh lime, mint and soda over ice. Bright and refreshing.",
        image="🍹", photo="food/virgin-mojito.jpg", base_price=140, cuisine="Beverages",
        tastes=["Tangy", "Sweet", "Light"], dietary=["Vegetarian", "Vegan", "Gluten-Free"], allergens=[], tags=[],
        calories=90, protein_g=0, carbs_g=22, fat_g=0, nutrition_source="estimated",
        rating=4.5, rating_count=160, required_ingredient_ids=["ing-lime"],
        portions=[dict(id="reg", label="Regular", price_delta=0, is_default=True)],
        customizations=[],
    ),
    dict(
        id="d-hot-chocolate", name="Hot Chocolate",
        description="Rich melted dark chocolate and steamed milk, topped with cream.",
        image="☕", photo="food/hot-chocolate.jpg", base_price=150, cuisine="Beverages",
        tastes=["Sweet"], dietary=["Vegetarian"], allergens=["Dairy"], tags=[],
        calories=280, protein_g=7, carbs_g=36, fat_g=12, nutrition_source="estimated",
        rating=4.6, rating_count=175, required_ingredient_ids=["ing-chocolate", "ing-milk"],
        portions=[
            dict(id="reg", label="Regular", price_delta=0, is_default=True),
            dict(id="large", label="Large", price_delta=30, is_default=False),
        ],
        customizations=[
            dict(id="addons", name="Add-ons", required=False, multi_select=True, options=[
                opt("marshmallow", "Marshmallows", 20, cal=40, c=10),
            ]),
        ],
    ),
    dict(
        id="d-lime-soda", name="Fresh Lime Soda",
        description="Fizzy soda with fresh lime juice — sweet, salted, or mixed.",
        image="🍋", photo="food/fresh-lime-soda.jpg", base_price=90, cuisine="Beverages",
        tastes=["Tangy", "Light"], dietary=["Vegetarian", "Vegan", "Gluten-Free"], allergens=[], tags=[],
        calories=70, protein_g=0, carbs_g=18, fat_g=0, nutrition_source="estimated",
        rating=4.4, rating_count=150, required_ingredient_ids=["ing-lime"],
        portions=[dict(id="reg", label="Regular", price_delta=0, is_default=True)],
        customizations=[
            dict(id="style", name="Style", required=True, multi_select=False, options=[
                opt("sweet", "Sweet", 0), opt("salted", "Salted", 0), opt("mixed", "Mixed", 0),
            ]),
        ],
    ),
]


def run() -> None:
    db = SessionLocal()
    try:
        ing_created = 0
        for row in INGREDIENTS:
            if db.get(Ingredient, row["id"]) is not None:
                continue
            db.add(Ingredient(**row))
            ing_created += 1

        dish_created = 0
        for row in DISHES:
            if db.get(Dish, row["id"]) is not None:
                continue
            dish_id = row["id"]
            portions = row.pop("portions")
            customizations = row.pop("customizations")
            required_ingredient_ids = row.pop("required_ingredient_ids")
            row.setdefault("available", True)

            dish = Dish(**row)
            db.add(dish)

            for i, p in enumerate(portions):
                db.add(PortionOption(
                    id=f"{dish_id}:{p['id']}", dish_id=dish_id, label=p["label"],
                    price_delta=p["price_delta"], is_default=p["is_default"], sort_order=i,
                ))

            for gi, group in enumerate(customizations):
                group_id = f"{dish_id}:{group['id']}"
                db.add(CustomizationGroup(
                    id=group_id, dish_id=dish_id, name=group["name"],
                    required=group["required"], multi_select=group["multi_select"], sort_order=gi,
                ))
                for oi, o in enumerate(group["options"]):
                    db.add(CustomizationOption(
                        id=f"{group_id}:{o['id']}", group_id=group_id, label=o["label"],
                        price=o["price"], available=o["available"], unavailable_reason=o.get("unavailable_reason"),
                        calories_delta=o["calories_delta"], protein_delta_g=o["protein_delta_g"],
                        carbs_delta_g=o["carbs_delta_g"], fat_delta_g=o["fat_delta_g"], sort_order=oi,
                    ))

            for ing_id in required_ingredient_ids:
                db.add(DishIngredient(dish_id=dish_id, ingredient_id=ing_id))

            dish_created += 1

        db.commit()
        print(f"Seeded {ing_created} ingredient(s), {dish_created} dish(es); "
              f"{len(INGREDIENTS) - ing_created} ingredient(s) and {len(DISHES) - dish_created} dish(es) already existed.")
    finally:
        db.close()


if __name__ == "__main__":
    run()
