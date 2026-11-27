import type { Ingredient, StockMovement, StockMovementType } from "../types";
import { apiGet, apiGetAuthedStaff, apiPostAuthedStaff } from "./apiClient";

interface ApiIngredient {
  id: string; name: string; unit: string; available: number; reserved: number;
  reorder_threshold: number; supplier: string | null;
}
function toIngredient(api: ApiIngredient): Ingredient {
  return {
    id: api.id, name: api.name, unit: api.unit, available: api.available,
    reserved: api.reserved, reorderThreshold: api.reorder_threshold, supplier: api.supplier ?? undefined,
  };
}

interface ApiStockMovement {
  id: string; ingredient_id: string; ingredient_name: string; type: StockMovementType;
  quantity: number; reason: string | null; staff_name: string; timestamp: string;
}
function toStockMovement(api: ApiStockMovement): StockMovement {
  return {
    id: api.id, ingredientId: api.ingredient_id, ingredientName: api.ingredient_name,
    type: api.type, quantity: api.quantity, reason: api.reason ?? undefined,
    staffName: api.staff_name, timestamp: api.timestamp,
  };
}

export async function getIngredients(): Promise<Ingredient[]> {
  const list = await apiGet<ApiIngredient[]>("/api/ingredients");
  return list.map(toIngredient);
}

export async function getStockMovements(ingredientId?: string): Promise<StockMovement[]> {
  const query = ingredientId ? `?ingredient_id=${encodeURIComponent(ingredientId)}` : "";
  const list = await apiGetAuthedStaff<ApiStockMovement[]>(`/api/staff/ingredients/stock-movements${query}`);
  return list.map(toStockMovement);
}

/** Server-side authoritative: the backend re-reads the current record,
 * validates (non-zero quantity, never below zero), and writes inside the
 * request — the frontend's job is just to surface whatever error it returns. */
export async function recordStockMovement(input: {
  ingredientId: string;
  type: StockMovementType;
  quantity: number; // positive for RESTOCK, negative for CONSUMPTION/WASTAGE
  reason?: string;
  staffName: string;
}): Promise<Ingredient> {
  const result = await apiPostAuthedStaff<{ ingredient: ApiIngredient; movement: ApiStockMovement }>(
    `/api/staff/ingredients/${input.ingredientId}/stock-movements`,
    { type: input.type, quantity: input.quantity, reason: input.reason },
  );
  return toIngredient(result.ingredient);
}
