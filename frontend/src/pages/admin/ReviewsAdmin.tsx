import { useEffect, useMemo, useState } from "react";
import { getReviews, setReviewModeration } from "../../services/reviewService";
import type { Review } from "../../types";
import { Card, StatPill } from "../../design-system/Card";
import { SectionHeading } from "../../design-system/Form";
import { SearchField } from "../../design-system/Input";
import { FilterPills } from "../../design-system/Tabs";
import { SkeletonRow } from "../../design-system/States";
import { Button } from "../../design-system/Button";
import { Star } from "lucide-react";
import { formatRelativeTime } from "../../lib/utils";
import { toast } from "../../store/toastStore";

const RATING_FILTERS = [{ value: "ALL", label: "All ratings" }, { value: "5", label: "5★" }, { value: "4", label: "4★" }, { value: "3", label: "3★" }, { value: "2", label: "2★" }, { value: "1", label: "1★" }] as const;

export function ReviewsAdmin() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [rating, setRating] = useState<typeof RATING_FILTERS[number]["value"]>("ALL");

  useEffect(() => { getReviews().then((r) => { setReviews(r); setLoading(false); }); }, []);

  const avgRating = useMemo(() => {
    const visible = reviews.filter((r) => r.moderationStatus === "VISIBLE");
    return visible.length ? (visible.reduce((s, r) => s + r.rating, 0) / visible.length).toFixed(1) : "—";
  }, [reviews]);

  const filtered = reviews.filter((r) =>
    (rating === "ALL" || r.rating === Number(rating)) &&
    (r.customerName.toLowerCase().includes(query.toLowerCase()) || r.comment?.toLowerCase().includes(query.toLowerCase()))
  );

  async function moderate(review: Review) {
    const next = review.moderationStatus === "VISIBLE" ? "HIDDEN" : "VISIBLE";
    await setReviewModeration(review.id, next);
    setReviews((rs) => rs.map((r) => r.id === review.id ? { ...r, moderationStatus: next } : r));
    toast({ variant: "success", title: next === "HIDDEN" ? "Review hidden" : "Review restored" });
  }

  return (
    <div className="flex flex-col gap-5 max-w-5xl">
      <SectionHeading title="Reviews Administration" description="Customer feedback, moderated transparently." />

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <Card className="p-4"><StatPill label="Average Rating" value={`${avgRating} ★`} /></Card>
        <Card className="p-4"><StatPill label="Total Reviews" value={String(reviews.length)} /></Card>
        <Card className="p-4"><StatPill label="Hidden" value={String(reviews.filter((r) => r.moderationStatus === "HIDDEN").length)} tone="warn" /></Card>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <FilterPills options={RATING_FILTERS} active={rating} onChange={setRating} />
        <SearchField value={query} onChange={setQuery} placeholder="Search customer or comment…" className="sm:w-72" />
      </div>

      {loading ? <SkeletonRow cols={1} /> : (
        <div className="flex flex-col gap-3">
          {filtered.map((r) => (
            <Card key={r.id} className="p-4 flex flex-col gap-2">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-bold text-espresso">{r.customerName}</p>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, i) => <Star key={i} size={13} className={i < r.rating ? "fill-butter text-butter" : "text-border"} />)}
                    <span className="text-xs text-muted ml-1">{formatRelativeTime(r.createdAt)}</span>
                  </div>
                </div>
                <Button size="sm" variant={r.moderationStatus === "VISIBLE" ? "secondary" : "primary"} onClick={() => moderate(r)}>
                  {r.moderationStatus === "VISIBLE" ? "Hide" : "Restore"}
                </Button>
              </div>
              {r.comment && <p className="text-sm text-muted">{r.comment}</p>}
              <p className="text-xs text-muted">Dishes: {r.dishNames.join(", ")}</p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
