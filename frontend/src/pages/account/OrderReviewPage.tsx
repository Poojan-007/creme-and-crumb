import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getOrderById } from "../../services/orderService";
import { isOrderReviewEligible, submitReview } from "../../services/reviewService";
import { useAuthStore } from "../../store/authStore";
import type { Order } from "../../types";
import { Button } from "../../design-system/Button";
import { Textarea } from "../../design-system/Form";
import { SuccessState, ErrorState, Skeleton } from "../../design-system/States";
import { Star } from "lucide-react";
import { cn } from "../../lib/utils";

export function OrderReviewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const customer = useAuthStore((s) => s.customer);
  const [order, setOrder] = useState<Order | undefined | null>(undefined);
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      if (!id) return;
      const o = await getOrderById(id);
      setOrder(o ?? null);
    })();
  }, [id]);

  if (order === undefined) return <div className="max-w-md mx-auto px-4 py-10"><Skeleton className="h-56 w-full" /></div>;
  if (order === null) return <ErrorState title="Order not found" />;

  if (done) {
    return (
      <SuccessState
        title="Thanks for your feedback!"
        description="Your review helps us (and other guests) know what's great."
        action={<Button onClick={() => navigate("/orders")}>Back to My Orders</Button>}
      />
    );
  }

  // Checked after `done` — submitting marks the order as reviewed, which would
  // otherwise make this same-page re-render fail its own eligibility check.
  const eligibility = isOrderReviewEligible(order.id);
  if (!eligibility.eligible) return <ErrorState title="Review not available" description={eligibility.reason} />;

  async function onSubmit() {
    if (!order) return;
    if (rating === 0) { setError("Please select a star rating."); return; }
    setSubmitting(true);
    setError(null);
    try {
      await submitReview({ orderId: order.id, customerName: customer?.name ?? order.customerName, rating, comment: comment.trim() || undefined });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-10 flex flex-col gap-6">
      <div>
        <h1 className="font-extrabold text-2xl text-espresso">How was your order?</h1>
        <p className="text-muted text-sm mt-1">{order.orderNumber} · {order.items.map((i) => i.dishName).join(", ")}</p>
      </div>

      <div className="flex justify-center gap-2">
        {[1, 2, 3, 4, 5].map((star) => (
          <button key={star} onClick={() => setRating(star)} onMouseEnter={() => setHoverRating(star)} onMouseLeave={() => setHoverRating(0)} aria-label={`${star} star${star > 1 ? "s" : ""}`}>
            <Star size={36} className={cn((hoverRating || rating) >= star ? "fill-butter text-butter" : "text-border")} />
          </button>
        ))}
      </div>
      {error && <p className="text-sm text-error text-center font-semibold">{error}</p>}

      <Textarea label="Tell us more (optional)" value={comment} onChange={(e) => setComment(e.target.value)} maxLength={500} rows={4} placeholder="What did you love? What could be better?" />

      <Button size="lg" loading={submitting} onClick={onSubmit}>Submit Review</Button>
    </div>
  );
}
