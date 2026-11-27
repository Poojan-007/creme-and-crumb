// Catalog + AI recommendation service.
// Dish/ingredient reads are now backed by the real FastAPI + database catalog
// (see /backend) — getAllDishes/getDish/searchDishByText/recommendDishes/
// findAlternatives all fetch real data. Catalog *writes* (updateDish/
// createDish, used by the admin catalog page) still mutate the frontend's
// mock array — there's no backend write endpoint for the catalog yet.
import { dishes as mockDishes } from "../mocks/dishes";
import { ingredients } from "../mocks/ingredients";
import type { Cuisine, DietaryLabel, Dish, Taste } from "../types";
import { asset, simulateLatency } from "../lib/utils";
import { apiGet, apiPost } from "./apiClient";

export interface RecommendationCriteria {
  budget?: number;
  tastes?: Taste[];
  cuisine?: Cuisine;
  excludeDishIds?: string[];
}

/** Availability check: a dish is only available if the catalog flag is true
 * AND every required ingredient has enough free stock. Real dishes already
 * carry this pre-computed from live stock (see backend's dish API); this
 * still also cross-checks the mock ingredient store so dishes sourced from
 * the (still mock-only) order/kitchen/admin pages keep behaving the same. */
export function isDishActuallyAvailable(dish: Dish): { available: boolean; reason?: string } {
  if (!dish.available) return { available: false, reason: dish.unavailableReason ?? "Currently unavailable" };
  for (const ingId of dish.requiredIngredientIds) {
    const ing = ingredients.find((i) => i.id === ingId);
    if (ing && ing.available - ing.reserved <= 0) {
      return { available: false, reason: `${ing.name} is out of stock` };
    }
  }
  return { available: true };
}

interface ApiNutrition {
  calories: number | null;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
  source: string | null;
}
interface ApiPortion { id: string; label: string; price_delta: number; is_default: boolean }
interface ApiCustomizationOption {
  id: string; label: string; price: number; available: boolean; unavailable_reason: string | null;
  calories_delta: number; protein_delta_g: number; carbs_delta_g: number; fat_delta_g: number;
}
interface ApiCustomizationGroup { id: string; name: string; required: boolean; multi_select: boolean; options: ApiCustomizationOption[] }
interface ApiDish {
  id: string; name: string; description: string; image: string; photo: string | null;
  base_price: number; cuisine: string; tastes: string[]; dietary: string[]; allergens: string[]; tags: string[];
  nutrition: ApiNutrition; available: boolean; unavailable_reason: string | null;
  rating: number | null; rating_count: number | null;
  portions: ApiPortion[]; customizations: ApiCustomizationGroup[]; required_ingredient_ids: string[];
}

function toNutrition(api: ApiNutrition): Dish["nutrition"] {
  if (api.calories == null) return undefined;
  return {
    calories: api.calories,
    proteinG: api.protein_g ?? 0,
    carbsG: api.carbs_g ?? 0,
    fatG: api.fat_g ?? 0,
    source: api.source === "verified" ? "verified" : "estimated",
  };
}

function toDish(api: ApiDish): Dish {
  return {
    id: api.id,
    name: api.name,
    description: api.description,
    image: api.image,
    photo: api.photo ? asset(api.photo) : undefined,
    basePrice: api.base_price,
    cuisine: api.cuisine as Cuisine,
    tastes: api.tastes as Taste[],
    dietary: api.dietary as DietaryLabel[],
    allergens: api.allergens,
    portions: api.portions.map((p) => ({ id: p.id, label: p.label, priceDelta: p.price_delta, isDefault: p.is_default })),
    customizations: api.customizations.map((g) => ({
      id: g.id, name: g.name, required: g.required, multiSelect: g.multi_select,
      options: g.options.map((o) => ({
        id: o.id, label: o.label, price: o.price, available: o.available,
        unavailableReason: o.unavailable_reason ?? undefined,
        caloriesDelta: o.calories_delta, proteinDeltaG: o.protein_delta_g,
        carbsDeltaG: o.carbs_delta_g, fatDeltaG: o.fat_delta_g,
      })),
    })),
    nutrition: toNutrition(api.nutrition),
    available: api.available,
    unavailableReason: api.unavailable_reason ?? undefined,
    requiredIngredientIds: api.required_ingredient_ids,
    rating: api.rating ?? undefined,
    ratingCount: api.rating_count ?? undefined,
    tags: api.tags,
  };
}

// Populated by every fetch below — lets message bubbles in the chat render
// a dish card synchronously from just a dishId, without re-fetching, since
// the recommend/search call that produced that id already ran moments earlier.
const dishCache = new Map<string, Dish>();

export function getCachedDish(id: string): Dish | undefined {
  return dishCache.get(id);
}

export async function getAllDishes(): Promise<Dish[]> {
  const apiDishes = await apiGet<ApiDish[]>("/api/dishes");
  const mapped = apiDishes.map(toDish);
  mapped.forEach((d) => dishCache.set(d.id, d));
  return mapped;
}

export async function getDish(id: string): Promise<Dish | undefined> {
  const cached = dishCache.get(id);
  if (cached) return cached;
  try {
    const dish = toDish(await apiGet<ApiDish>(`/api/dishes/${id}`));
    dishCache.set(dish.id, dish);
    return dish;
  } catch {
    return undefined;
  }
}

const DISH_MATCH_STOPWORDS = new Set([
  "i", "im", "a", "an", "the", "some", "please", "like", "would", "want", "wanna",
  "to", "order", "get", "have", "craving", "crave", "for", "me", "my", "and", "or",
]);

/** Fuzzy direct-dish-request matcher: a casual phrase like "I want a chicken
 * burger" should still resolve to "Crispy Chicken Burger" — exact-substring
 * matching only works when the user types the full catalog name verbatim,
 * which real customers rarely do. Matches on whole-word overlap against each
 * dish's distinctive (non-filler) words, picking the strongest match. */
function fuzzyFindDishByName(query: string, candidates: Dish[]): Dish | undefined {
  const queryWords = new Set((query.toLowerCase().match(/[a-z]+/g) ?? []).filter((w) => !DISH_MATCH_STOPWORDS.has(w)));
  if (queryWords.size === 0) return undefined;

  let best: { dish: Dish; ratio: number } | undefined;
  for (const dish of candidates) {
    const nameWords = (dish.name.toLowerCase().match(/[a-z]+/g) ?? []).filter((w) => !DISH_MATCH_STOPWORDS.has(w));
    if (nameWords.length === 0) continue;
    const matchedCount = nameWords.filter((w) => queryWords.has(w)).length;
    const ratio = matchedCount / nameWords.length;
    if (matchedCount > 0 && ratio >= 0.5 && (!best || ratio > best.ratio)) {
      best = { dish, ratio };
    }
  }
  return best?.dish;
}

export async function searchDishByText(query: string): Promise<Dish | undefined> {
  const all = await getAllDishes();
  return fuzzyFindDishByName(query, all);
}

/** Price for one unit of a dish given a chosen portion + selected customization option ids.
 * Client-side only — for instant feedback while the customer is still picking options.
 * Never trusted for the actual order; see validateCustomization for that. */
export function computeUnitPrice(dish: Dish, portionId: string, selectedOptionIds: string[]): number {
  const portion = dish.portions.find((p) => p.id === portionId) ?? dish.portions.find((p) => p.isDefault) ?? dish.portions[0];
  let price = dish.basePrice + (portion?.priceDelta ?? 0);
  for (const group of dish.customizations) {
    for (const opt of group.options) {
      if (selectedOptionIds.includes(opt.id)) price += opt.price;
    }
  }
  return price;
}

/** Nutrition for a unit of the dish given the chosen customizations — same
 * instant-feedback, client-side-only role as computeUnitPrice above.
 * Returns undefined if the dish has no base nutrition logged. */
export function computeNutrition(dish: Dish, selectedOptionIds: string[]): Dish["nutrition"] {
  if (!dish.nutrition) return undefined;
  let { calories, proteinG, carbsG, fatG } = dish.nutrition;
  for (const group of dish.customizations) {
    for (const opt of group.options) {
      if (selectedOptionIds.includes(opt.id)) {
        calories += opt.caloriesDelta ?? 0;
        proteinG += opt.proteinDeltaG ?? 0;
        carbsG += opt.carbsDeltaG ?? 0;
        fatG += opt.fatDeltaG ?? 0;
      }
    }
  }
  return { calories, proteinG, carbsG, fatG, source: dish.nutrition.source };
}

interface ApiCustomizationPrice { unit_price: number; nutrition: ApiNutrition }

/** Backend-validated price for a portion + customization selection — recomputed
 * server-side from the real catalog records (never trusts what the client
 * already displayed), and rejects invalid combinations or options that have
 * gone unavailable since the page loaded. This is what actually gets charged. */
export async function validateCustomization(
  dishId: string, portionId: string, selectedOptionIds: string[],
): Promise<{ unitPrice: number; nutrition: Dish["nutrition"] }> {
  const res = await apiPost<ApiCustomizationPrice>(`/api/dishes/${dishId}/price`, {
    portion_id: portionId,
    option_ids: selectedOptionIds,
  });
  return { unitPrice: res.unit_price, nutrition: toNutrition(res.nutrition) };
}

function scoreDish(dish: Dish, criteria: RecommendationCriteria): number {
  let score = 0;
  if (criteria.tastes?.length) {
    score += dish.tastes.filter((t) => criteria.tastes!.includes(t)).length * 3;
  }
  if (criteria.cuisine && dish.cuisine === criteria.cuisine) score += 4;
  if (dish.tags?.includes("Bestseller")) score += 1;
  if (dish.tags?.includes("Chef's Pick")) score += 1;
  return score;
}

/** Recommends available dishes that fit the budget (a per-dish ceiling for
 * a single recommended item, derived from the user's stated order budget)
 * and ranks by taste/cuisine match. Never invents dishes outside the catalog. */
export async function recommendDishes(criteria: RecommendationCriteria, limit = 4): Promise<Dish[]> {
  const all = await getAllDishes();
  const candidates = all.filter((d) => {
    if (!d.available) return false;
    if (criteria.excludeDishIds?.includes(d.id)) return false;
    if (criteria.budget != null && d.basePrice > criteria.budget) return false;
    return true;
  });
  const ranked = candidates.sort((a, b) => scoreDish(b, criteria) - scoreDish(a, criteria));
  return ranked.slice(0, limit);
}

/** Smaller/cheaper alternatives when a requested dish doesn't fit the budget. */
export async function findAlternatives(dish: Dish, budget?: number, limit = 3): Promise<Dish[]> {
  const all = await getAllDishes();
  const alts = all.filter((d) => {
    if (d.id === dish.id) return false;
    if (!d.available) return false;
    if (budget != null && d.basePrice > budget) return false;
    return d.cuisine === dish.cuisine || d.tastes.some((t) => dish.tastes.includes(t));
  });
  return alts.slice(0, limit);
}

/** Persists an edit to the catalog (mock-backed mutation — the admin catalog
 * page isn't wired to a real backend write endpoint yet). */
export async function updateDish(id: string, patch: Partial<Dish>): Promise<Dish> {
  const index = mockDishes.findIndex((d) => d.id === id);
  if (index === -1) throw new Error("Dish not found.");
  if (patch.name != null && !patch.name.trim()) throw new Error("Dish name cannot be empty.");
  if (patch.basePrice != null && (!Number.isFinite(patch.basePrice) || patch.basePrice < 0)) throw new Error("Price must be a valid, non-negative number.");
  mockDishes[index] = { ...mockDishes[index], ...patch };
  return simulateLatency(mockDishes[index], { ms: 450 });
}

export async function createDish(input: Omit<Dish, "id">): Promise<Dish> {
  if (input.basePrice < 0) throw new Error("Price cannot be negative.");
  const dish: Dish = { ...input, id: `d-${Date.now()}` };
  mockDishes.push(dish);
  return simulateLatency(dish, { ms: 500 });
}
