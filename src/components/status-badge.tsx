import { Check, Clock, ShoppingBag, Sparkles } from "lucide-react";

import { STATUS_LABELS, type DisplayStatus } from "@/lib/items";
import { cn } from "@/lib/utils";

const STYLES: Record<DisplayStatus, string> = {
  waiting: "bg-status-waiting/20 text-status-waiting-ink",
  ready: "bg-status-ready/15 text-status-ready-ink",
  bought: "bg-status-bought/20 text-status-bought-ink",
  skipped: "bg-status-skipped/18 text-status-skipped-ink",
};

const ICONS: Record<DisplayStatus, typeof Clock> = {
  waiting: Clock,
  ready: Sparkles,
  bought: ShoppingBag,
  skipped: Check,
};

export function StatusBadge({ status, className }: { status: DisplayStatus; className?: string }) {
  const Icon = ICONS[status];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
        STYLES[status],
        className,
      )}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {STATUS_LABELS[status]}
    </span>
  );
}
