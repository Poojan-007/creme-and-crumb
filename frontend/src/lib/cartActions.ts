import type { NavigateFunction } from "react-router-dom";
import type { Dish } from "../types";
import { computeUnitPrice } from "../services/catalogService";
import { useCartStore } from "../store/cartStore";
import { toast } from "../store/toastStore";

/** Dishes with no *required* customization can be added in one tap; anything
 * requiring a choice (spice level, portion, etc.) routes to the full
 * customization screen so a selection is never silently assumed. */
export function quickAddOrCustomize(dish: Dish, navigate: NavigateFunction) {
  const hasRequiredChoice = dish.customizations.some((g) => g.required) || dish.portions.length > 1;
  if (hasRequiredChoice) {
    navigate(`/customize/${dish.id}`);
    return;
  }
  const portion = dish.portions.find((p) => p.isDefault) ?? dish.portions[0];
  const unitPrice = computeUnitPrice(dish, portion?.id ?? "reg", []);
  useCartStore.getState().addItem({
    lineId: `${dish.id}-${Date.now()}`,
    dishId: dish.id,
    dishName: dish.name,
    image: dish.image,
    portionId: portion?.id ?? "reg",
    portionLabel: portion?.label ?? "Regular",
    quantity: 1,
    unitPrice,
    customizations: [],
  });
  toast({ variant: "success", title: `${dish.name} added`, description: "View it anytime in your cart." });
}
