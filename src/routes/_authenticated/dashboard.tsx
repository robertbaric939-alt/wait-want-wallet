import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, type ErrorComponentProps } from "@tanstack/react-router";
import { Check, Clock, PiggyBank, Plus, ShoppingBag, Sparkles } from "lucide-react";

import { PageSkeleton, RouteError } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { useNow } from "@/hooks/use-now";
import { pageHead } from "@/lib/head";
import { countByStatus, displayStatus, formatEUR, totalSaved } from "@/lib/items";
import { itemsQuery } from "@/lib/items-queries";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => pageHead("Dashboard", "Your savings and the items waiting for a decision."),
  loader: ({ context }) => context.queryClient.ensureQueryData(itemsQuery),
  component: Dashboard,
  pendingComponent: PageSkeleton,
  errorComponent: ({ error, reset }: ErrorComponentProps) => (
    <RouteError error={error} reset={reset} />
  ),
  notFoundComponent: () => <p className="text-muted-foreground">Page not found.</p>,
});

function Dashboard() {
  const { data: items } = useSuspenseQuery(itemsQuery);
  const now = useNow(15_000);
  const counts = countByStatus(items, now);
  const saved = totalSaved(items);
  const ready = items.filter((item) => displayStatus(item, now) === "ready");

  const counters = [
    { key: "waiting", label: "Waiting", value: counts.waiting, icon: Clock, tone: "bg-status-waiting/20 text-status-waiting-ink" },
    { key: "ready", label: "Ready to decide", value: counts.ready, icon: Sparkles, tone: "bg-status-ready/15 text-status-ready-ink" },
    { key: "bought", label: "Bought", value: counts.bought, icon: ShoppingBag, tone: "bg-status-bought/20 text-status-bought-ink" },
    { key: "skipped", label: "Skipped", value: counts.skipped, icon: Check, tone: "bg-status-skipped/18 text-status-skipped-ink" },
  ] as const;

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
        <h1 className="truncate text-3xl font-semibold sm:text-4xl">Dashboard</h1>
        <Button asChild className="rounded-full">
          <Link to="/items/new">
            <Plus aria-hidden="true" />
            Add item
          </Link>
        </Button>
      </div>

      <section className="relative overflow-hidden rounded-3xl bg-savings p-8 text-primary-foreground shadow-soft sm:p-10">
        <PiggyBank
          className="absolute -right-4 -bottom-6 size-40 opacity-15 sm:size-52"
          aria-hidden="true"
        />
        <p className="text-sm font-medium opacity-90">Total money saved</p>
        <p
          className="mt-2 font-display text-5xl font-semibold tabular-nums sm:text-7xl"
          data-testid="total-saved"
        >
          {formatEUR(saved)}
        </p>
        <p className="mt-4 max-w-md text-sm opacity-90">
          {counts.skipped === 0
            ? "Skip an item when its waiting period ends and its price lands here."
            : `From ${counts.skipped} ${counts.skipped === 1 ? "thing" : "things"} you decided you didn't need.`}
        </p>
      </section>

      <section aria-label="Item counts" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {counters.map((counter) => (
          <Link
            key={counter.key}
            to="/items"
            search={{ status: counter.key }}
            className="rounded-2xl bg-card p-5 shadow-soft transition-transform hover:-translate-y-0.5"
            data-testid={`count-${counter.key}`}
          >
            <span className={`flex size-9 items-center justify-center rounded-xl ${counter.tone}`}>
              <counter.icon className="size-4.5" aria-hidden="true" />
            </span>
            <p className="mt-4 font-display text-3xl font-semibold tabular-nums">{counter.value}</p>
            <p className="text-sm text-muted-foreground">{counter.label}</p>
          </Link>
        ))}
      </section>

      <section>
        <h2 className="text-2xl font-semibold">Ready to decide</h2>
        {items.length === 0 ? (
          <div className="mt-4 rounded-3xl border border-dashed border-border bg-card/60 p-10 text-center">
            <p className="font-display text-xl font-semibold">No items yet</p>
            <p className="mt-2 text-muted-foreground">Add the first thing you want to buy.</p>
            <Button asChild className="mt-6 rounded-full">
              <Link to="/items/new">
                <Plus aria-hidden="true" />
                Add item
              </Link>
            </Button>
          </div>
        ) : ready.length === 0 ? (
          <div className="mt-4 rounded-3xl border border-dashed border-border bg-card/60 p-10 text-center">
            <p className="font-display text-xl font-semibold">Nothing to decide right now</p>
            <p className="mt-2 text-muted-foreground">
              Items show up here as soon as their waiting period ends.
            </p>
          </div>
        ) : (
          <ul className="mt-4 space-y-3">
            {ready.map((item) => (
              <li
                key={item.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-2xl bg-card p-5 shadow-soft"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold">{item.name}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {item.category} · {formatEUR(item.price)}
                  </p>
                </div>
                <Button asChild className="rounded-full">
                  <Link to="/items/$id" params={{ id: item.id }}>
                    Decide now
                  </Link>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
