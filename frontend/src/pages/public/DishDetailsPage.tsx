import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import type { Dish } from "../../types";
import { findAlternatives, getDish, isDishActuallyAvailable } from "../../services/catalogService";
import { Button } from "../../design-system/Button";
import { DietaryBadge, NutritionPanel, AiMatchExplanation } from "../../design-system/NutritionBadge";
import { DishRecommendationCard, DishMedia } from "../../design-system/DishCard";
import { Skeleton } from "../../design-system/States";
import { ErrorState } from "../../design-system/States";
import { formatCurrency } from "../../lib/utils";
import { quickAddOrCustomize } from "../../lib/cartActions";
import { useConversationStore } from "../../store/conversationStore";
import { ArrowLeft, Star } from "lucide-react";

export function DishDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [dish, setDish] = useState<Dish | undefined>();
  const [alternatives, setAlternatives] = useState<Dish[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const conversationState = useConversationStore((s) => s.conversationState);

  async function load() {
    if (!id) return;
    setLoading(true);
    setError(false);
    try {
      const d = await getDish(id);
      setDish(d);
      if (d) {
        const { available } = isDishActuallyAvailable(d);
        if (!available) setAlternatives(await findAlternatives(d, conversationState.budget));
      }
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [id]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8 flex flex-col gap-4">
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-4/5" />
      </div>
    );
  }
  if (error) return <ErrorState description="We couldn't load this dish." onRetry={load} />;
  if (!dish) return <ErrorState title="Dish not found" description="This dish may have been removed from the catalog." />;

  const { available, reason } = isDishActuallyAvailable(dish);
  const explanation = buildExplanation(dish, conversationState);

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 flex flex-col gap-5 pb-28">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-espresso w-fit">
        <ArrowLeft size={16} /> Back
      </button>

      <DishMedia dish={dish} className="h-56 sm:h-72 w-full rounded-xl2 text-[6rem]" />

      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-extrabold text-2xl text-espresso">{dish.name}</h1>
          <div className="flex items-center gap-1.5 text-sm text-muted mt-1">
            <Star size={14} className="fill-butter text-butter" /> {dish.rating} ({dish.ratingCount} ratings) · {dish.cuisine}
          </div>
        </div>
        <span className="font-extrabold text-2xl text-terracotta-dark tabular shrink-0">{formatCurrency(dish.basePrice)}</span>
      </div>

      <p className="text-muted">{dish.description}</p>

      <div className="flex gap-2 flex-wrap">
        {dish.dietary.map((d) => <DietaryBadge key={d} label={d} />)}
        {dish.tags?.map((t) => <span key={t} className="bg-butter/40 text-espresso text-xs font-bold rounded-pill px-2.5 py-1">{t}</span>)}
      </div>

      {explanation && <AiMatchExplanation text={explanation} />}

      {!available && (
        <div className="rounded-xl2 bg-error/10 border border-error/30 p-4">
          <p className="text-sm font-semibold text-error">Currently unavailable — {reason}.</p>
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="rounded-xl2 border border-border p-4 bg-surface">
          <h3 className="font-bold text-sm text-espresso mb-2">Portions</h3>
          <ul className="text-sm text-muted flex flex-col gap-1">
            {dish.portions.map((p) => (
              <li key={p.id} className="flex justify-between">
                <span>{p.label}{p.isDefault && " (default)"}</span>
                <span className="tabular">{formatCurrency(dish.basePrice + p.priceDelta)}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl2 border border-border p-4 bg-surface">
          <h3 className="font-bold text-sm text-espresso mb-2">Allergens</h3>
          <p className="text-sm text-muted">{dish.allergens.length ? dish.allergens.join(", ") : "No listed allergens"}</p>
        </div>
      </div>

      {dish.nutrition && <NutritionPanel nutrition={dish.nutrition} />}

      <div className="fixed bottom-0 left-0 right-0 bg-surface border-t border-border p-4">
        <div className="max-w-3xl mx-auto flex gap-3">
          <Button variant="secondary" fullWidth onClick={() => navigate(`/customize/${dish.id}`)}>Customize Dish</Button>
          <Button fullWidth disabled={!available} onClick={() => quickAddOrCustomize(dish, navigate)}>
            {available ? "Add to Order" : "Unavailable"}
          </Button>
        </div>
      </div>

      {!available && alternatives.length > 0 && (
        <div>
          <h3 className="font-bold text-espresso mb-3">You might also like</h3>
          <div className="flex gap-3 overflow-x-auto no-scrollbar">
            {alternatives.map((d) => <DishRecommendationCard key={d.id} dish={d} onAdd={(dd) => quickAddOrCustomize(dd, navigate)} />)}
          </div>
        </div>
      )}

      <p className="text-xs text-muted text-center">
        Looking for something else? <Link to="/discover" className="text-terracotta-dark font-semibold">Keep chatting with the café companion</Link>
      </p>
    </div>
  );
}

function buildExplanation(dish: Dish, state: { budget?: number; tastes: string[] }) {
  const reasons: string[] = [];
  if (state.budget != null && dish.basePrice <= state.budget) reasons.push(`fits your ₹${state.budget} budget`);
  const matchedTastes = dish.tastes.filter((t) => state.tastes.includes(t));
  if (matchedTastes.length) reasons.push(`matches your ${matchedTastes.join(" & ").toLowerCase()} craving`);
  if (!reasons.length) return null;
  return `Recommended because it ${reasons.join(" and ")}.`;
}
