import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, type ErrorComponentProps } from "@tanstack/react-router";
import { Plus } from "lucide-react";

import { ItemCard } from "@/components/item-card";
import { PageSkeleton, RouteError } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { useNow } from "@/hooks/use-now";
import { pageHead } from "@/lib/head";
import { countByStatus, displayStatus, type DisplayStatus } from "@/lib/items";
import { itemsQuery } from "@/lib/items-queries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/items/")({
  validateSearch: (search: Record<string, unknown>): { status?: string } => {
    const status = search["status"];
    return typeof status === "string" && status !== "" ? { status } : {};
  },
  head: () => pageHead("My Items", "Everything you're holding off on buying."),
  loader: ({ context }) => context.queryClient.ensureQueryData(itemsQuery),
  component: ItemsPage,
  pendingComponent: PageSkeleton,
  errorComponent: ({ error, reset }: ErrorComponentProps) => (
    <RouteError error={error} reset={reset} />
  ),
  notFoundComponent: () => <p className="text-muted-foreground">Page not found.</p>,
});

const TABS: ReadonlyArray<{ key: "all" | DisplayStatus; label: string }> = [
  { key: "all", label: "All" },
  { key: "waiting", label: "Waiting" },
  { key: "ready", label: "Ready to decide" },
  { key: "bought", label: "Bought" },
  { key: "skipped", label: "Skipped" },
];

const EMPTY_TEXT: Record<DisplayStatus, string> = {
  waiting: "Nothing is waiting right now.",
  ready: "Nothing to decide right now. Items appear here when their waiting period ends.",
  bought: "You haven't bought anything from your list yet.",
  skipped: "You haven't skipped anything yet. Skipped items add to your savings.",
};

function ItemsPage() {
  const { data: items } = useSuspenseQuery(itemsQuery);
  const search = Route.useSearch();
  const now = useNow(1000);
  const active = TABS.find((tab) => tab.key === search.status)?.key ?? "all";
  const counts = countByStatus(items, now);
  const visible =
    active === "all" ? items : items.filter((item) => displayStatus(item, now) === active);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
        <h1 className="truncate text-3xl font-semibold sm:text-4xl">My Items</h1>
        <Button asChild className="rounded-full">
          <Link to="/items/new">
            <Plus aria-hidden="true" />
            Add item
          </Link>
        </Button>
      </div>

      <nav aria-label="Filter items" className="-mx-5 overflow-x-auto px-5">
        <div className="flex w-max gap-2">
          {TABS.map((tab) => {
            const count = tab.key === "all" ? items.length : counts[tab.key];
            const selected = tab.key === active;
            return (
              <Link
                key={tab.key}
                to="/items"
                search={tab.key === "all" ? {} : { status: tab.key }}
                aria-current={selected ? "page" : undefined}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors",
                  selected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:text-foreground",
                )}
              >
                {tab.label}
                <span className="tabular-nums opacity-75">{count}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-card/60 p-12 text-center">
          <p className="font-display text-2xl font-semibold">No items yet</p>
          <p className="mt-2 text-muted-foreground">Add the first thing you want to buy.</p>
          <Button asChild className="mt-6 rounded-full">
            <Link to="/items/new">
              <Plus aria-hidden="true" />
              Add item
            </Link>
          </Button>
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-card/60 p-12 text-center text-muted-foreground">
          {active === "all" ? null : EMPTY_TEXT[active]}
        </div>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((item) => (
            <li key={item.id} className="flex flex-col [&>a]:flex-1">
              <ItemCard item={item} now={now} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
