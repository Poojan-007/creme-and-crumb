import type { ReactNode } from "react";
import { Button } from "./Button";
import { EmptyPlateIllustration, ErrorCloudIllustration, SuccessBurstIllustration } from "./Illustrations";
import { WifiOff } from "lucide-react";

export function Skeleton({ className }: { className?: string }) {
  return <div className={`skeleton ${className ?? "h-4 w-full"}`} />;
}

export function SkeletonDishCard() {
  return (
    <div className="w-[198px] shrink-0 rounded-xl2 border border-border bg-surface overflow-hidden">
      <Skeleton className="h-24 w-full rounded-none" />
      <div className="p-3 flex flex-col gap-2">
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-6 w-full" />
      </div>
    </div>
  );
}

export function SkeletonRow({ cols = 4 }: { cols?: number }) {
  return (
    <div className="flex gap-4 py-3">
      {Array.from({ length: cols }).map((_, i) => <Skeleton key={i} className="h-4 flex-1" />)}
    </div>
  );
}

export function EmptyState({
  title, description, action, icon,
}: { title: string; description?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center text-center gap-3 py-12 px-6">
      {icon ?? <EmptyPlateIllustration />}
      <h3 className="font-bold text-espresso text-lg">{title}</h3>
      {description && <p className="text-sm text-muted max-w-sm">{description}</p>}
      {action}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong", description, onRetry,
}: { title?: string; description?: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center text-center gap-3 py-12 px-6">
      <ErrorCloudIllustration />
      <h3 className="font-bold text-espresso text-lg">{title}</h3>
      {description && <p className="text-sm text-muted max-w-sm">{description}</p>}
      {onRetry && <Button variant="secondary" onClick={onRetry}>Try again</Button>}
    </div>
  );
}

export function NetworkErrorBanner({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex items-center gap-3 rounded-xl2 bg-error/10 border border-error/30 px-4 py-3">
      <WifiOff size={18} className="text-error shrink-0" />
      <p className="text-sm text-error flex-1">Connection lost. Showing the last known information.</p>
      <Button size="sm" variant="danger" onClick={onRetry}>Retry</Button>
    </div>
  );
}

export function SuccessState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center text-center gap-3 py-10 px-6 animate-bounce-in">
      <SuccessBurstIllustration />
      <h3 className="font-bold text-espresso text-lg">{title}</h3>
      {description && <p className="text-sm text-muted max-w-sm">{description}</p>}
      {action}
    </div>
  );
}

export function PermissionDenied() {
  return (
    <EmptyState
      title="You don't have access to this"
      description="This section is restricted to authorized roles. Contact your administrator if you believe this is a mistake."
    />
  );
}
