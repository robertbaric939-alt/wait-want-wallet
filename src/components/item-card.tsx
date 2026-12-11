import { Link } from "@tanstack/react-router";

import { StatusBadge } from "@/components/status-badge";
import { displayStatus, formatCountdown, formatDateTime, formatEUR, type Item } from "@/lib/items";

export function ItemCard({ item, now }: { item: Item; now: number }) {
  const status = displayStatus(item, now);
  const msLeft = new Date(item.wait_until).getTime() - now;

  return (
    <Link
      to="/items/$id"
      params={{ id: item.id }}
      className="group flex flex-col rounded-3xl bg-card p-6 shadow-soft transition-transform hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden"
    >
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-lg font-semibold group-hover:text-primary">{item.name}</h3>
          <p className="mt-0.5 truncate text-sm text-muted-foreground">{item.category}</p>
        </div>
        <StatusBadge status={status} />
      </div>
      <div className="mt-6 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
        <p className="font-display text-2xl font-semibold">{formatEUR(item.price)}</p>
        <p className="text-right text-sm text-muted-foreground">
          {status === "waiting" ? (
            <>
              Decide in{" "}
              <span className="font-semibold text-foreground tabular-nums">
                {formatCountdown(msLeft)}
              </span>
            </>
          ) : status === "ready" ? (
            "Waiting period over"
          ) : item.decided_at ? (
            `Decided ${formatDateTime(item.decided_at)}`
          ) : null}
        </p>
      </div>
    </Link>
  );
}
