import { asset, cn } from "../lib/utils";

/**
 * The café's real logo artwork (supplied by the user), not an illustrated
 * stand-in. `variant="icon"` is the tightly-cropped character mark for
 * navbars/sidebars; `variant="full"` is the full square lockup (icon +
 * wordmark + tagline) for hero/onboarding real estate where there's room to
 * let it breathe — squeezing that whole square down to navbar height would
 * make the wordmark illegible, so compact spots pair the icon with a real
 * text wordmark instead via `withWordmark`.
 */
export function BrandMark({
  variant = "icon", className, heightClass = "h-9", withWordmark = false, wordmarkClassName,
}: { variant?: "icon" | "full"; className?: string; heightClass?: string; withWordmark?: boolean; wordmarkClassName?: string }) {
  const src = asset(variant === "icon" ? "brand/logo-icon.png" : "brand/logo.png");
  const img = (
    <img
      src={src}
      alt={withWordmark ? "" : "Crème & Crumb"}
      className={cn(heightClass, "w-auto object-contain select-none", className)}
      draggable={false}
    />
  );
  if (!withWordmark) return img;
  return (
    <span className="inline-flex items-center gap-2">
      {img}
      <span className={cn("font-serif text-espresso leading-none", wordmarkClassName ?? "text-xl")}>Crème & Crumb</span>
    </span>
  );
}
