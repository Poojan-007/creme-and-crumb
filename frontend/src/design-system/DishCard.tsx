import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useState } from "react";
import type { Dish } from "../types";
import { Card } from "./Card";
import { formatCurrency } from "../lib/utils";
import { Star } from "lucide-react";
import { DietaryBadge } from "./NutritionBadge";
import { isDishActuallyAvailable } from "../services/catalogService";

/** Real photography when we have it; emoji fallback otherwise. Loads eagerly
 * (these are a handful of small thumbnails, not a long gallery) and falls
 * back to the emoji tile if the photo ever fails to load, so a dish never
 * renders as a half-loaded or broken box. */
export function DishMedia({ dish, className }: { dish: Dish; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (dish.photo && !failed) {
    return (
      <img
        src={dish.photo}
        alt={dish.name}
        className={`object-cover bg-cream ${className}`}
        loading="eager"
        decoding="async"
        onError={() => setFailed(true)}
      />
    );
  }
  return <div className={`flex items-center justify-center bg-cream ${className}`}>{dish.image}</div>;
}

/** Compact card used inside the AI conversation (Screens 02/08) — a slight
 * 3D tilt on hover instead of a flat static thumbnail. */
export function DishRecommendationCard({ dish, onAdd }: { dish: Dish; onAdd?: (dish: Dish) => void }) {
  const { available, reason } = isDishActuallyAvailable(dish);
  return (
    <motion.div
      className="w-[198px] shrink-0"
      style={{ transformPerspective: 800 }}
      whileHover={{ rotateX: -5, rotateY: 5, scale: 1.03, y: -3 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
    >
      <Card className="overflow-hidden flex flex-col animate-pop-in h-full">
        <Link to={`/dish/${dish.id}`} className="block">
          <div className="h-24 relative">
            <DishMedia dish={dish} className="h-24 w-full text-5xl" />
            {dish.tags?.[0] && (
              <span className="absolute top-2 left-2 bg-butter text-espresso text-[0.625rem] font-bold px-2 py-0.5 rounded-pill shadow-soft">
                {dish.tags[0]}
              </span>
            )}
          </div>
        </Link>
        <div className="p-3 flex flex-col gap-1.5 flex-1">
          <Link to={`/dish/${dish.id}`} className="font-bold text-sm text-espresso leading-snug hover:text-terracotta-dark">
            {dish.name}
          </Link>
          <div className="flex items-center gap-1 text-xs text-muted">
            <Star size={12} className="fill-butter text-butter" /> {dish.rating} · {dish.cuisine}
          </div>
          <div className="flex gap-1 flex-wrap">
            {dish.dietary.slice(0, 1).map((d) => <DietaryBadge key={d} label={d} />)}
          </div>
          <div className="mt-auto flex items-center justify-between pt-1">
            <span className="font-extrabold text-espresso tabular">{formatCurrency(dish.basePrice)}</span>
            {available ? (
              <button
                onClick={() => onAdd?.(dish)}
                className="text-xs font-bold text-terracotta-dark bg-terracotta/10 rounded-pill px-3 py-1.5 hover:bg-terracotta/20"
              >
                + Add
              </button>
            ) : (
              <span className="text-[0.6875rem] font-semibold text-error" title={reason}>Unavailable</span>
            )}
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

/** Full-width card used in catalog grids (public listing fallback / admin). */
export function DishGridCard({ dish }: { dish: Dish }) {
  const { available } = isDishActuallyAvailable(dish);
  return (
    <Card className="overflow-hidden flex flex-col">
      <DishMedia dish={dish} className="h-32 w-full text-6xl" />
      <div className="p-4 flex flex-col gap-1.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-bold text-espresso">{dish.name}</h3>
          <span className="font-extrabold text-terracotta-dark tabular shrink-0">{formatCurrency(dish.basePrice)}</span>
        </div>
        <p className="text-sm text-muted line-clamp-2">{dish.description}</p>
        <div className="flex gap-1 flex-wrap mt-1">
          {dish.dietary.map((d) => <DietaryBadge key={d} label={d} />)}
          {!available && <span className="text-xs font-bold text-error bg-error/10 rounded-pill px-2 py-0.5">Unavailable</span>}
        </div>
      </div>
    </Card>
  );
}
