import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import {
  createFileRoute,
  Link,
  notFound,
  useNavigate,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { ArrowLeft, ExternalLink, Hourglass, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { ItemNotFound, PageSkeleton, RouteError } from "@/components/route-states";
import { StatusBadge } from "@/components/status-badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useNow } from "@/hooks/use-now";
import { pageHead } from "@/lib/head";
import {
  displayStatus,
  formatCountdown,
  formatDateTime,
  formatEUR,
  isHttpUrl,
  STATUS_LABELS,
  waitPeriodLabel,
} from "@/lib/items";
import { decideItem, deleteItem, itemQuery } from "@/lib/items-queries";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const Route = createFileRoute("/_authenticated/items/$id")({
  head: () => pageHead("Item details", "Details and decision for an item on your list."),
  loader: ({ context, params }) => {
    if (!UUID.test(params.id)) throw notFound();
    return context.queryClient.ensureQueryData(itemQuery(params.id));
  },
  component: ItemDetails,
  pendingComponent: PageSkeleton,
  errorComponent: ({ error, reset }: ErrorComponentProps) => (
    <RouteError error={error} reset={reset} />
  ),
  notFoundComponent: ItemNotFound,
});

function ItemDetails() {
  const { id } = Route.useParams();
  const { data: item } = useSuspenseQuery(itemQuery(id));
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const now = useNow(1000);
  const status = displayStatus(item, now);
  const msLeft = new Date(item.wait_until).getTime() - now;

  const decide = useMutation({
    mutationFn: (decision: "bought" | "skipped") => decideItem(id, decision),
    onSuccess: async (_data, decision) => {
      await queryClient.invalidateQueries({ queryKey: ["items"] });
      toast.success(
        decision === "skipped"
          ? `Nice. ${formatEUR(item.price)} added to your savings.`
          : "Marked as bought. Enjoy it!",
      );
    },
    onError: (error) => toast.error(error.message),
  });

  const remove = useMutation({
    mutationFn: () => deleteItem(id),
    onSuccess: async () => {
      toast.success("Item deleted.");
      await navigate({ to: "/items" });
      queryClient.removeQueries({ queryKey: ["items", id] });
      await queryClient.invalidateQueries({ queryKey: ["items"], exact: true });
    },
    onError: (error) => toast.error(error.message),
  });

  const safeLink = item.link && isHttpUrl(item.link) ? item.link : null;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        to="/items"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        My Items
      </Link>

      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
        <div className="min-w-0">
          <h1 className="text-3xl font-semibold break-words sm:text-4xl">{item.name}</h1>
          <p className="mt-2 font-display text-2xl font-semibold text-primary">
            {formatEUR(item.price)}
          </p>
        </div>
        <StatusBadge status={status} className="mt-2" />
      </header>

      {status === "ready" ? (
        <section className="rounded-3xl border border-status-ready/40 bg-card p-7 shadow-soft sm:p-8">
          <p className="text-sm font-semibold text-status-ready-ink">The wait is over</p>
          <h2 className="mt-1 text-3xl font-semibold">Do I still want this?</h2>
          {item.reason ? (
            <p className="mt-3 text-muted-foreground">
              Back then you wrote: <span className="text-foreground italic">“{item.reason}”</span>
            </p>
          ) : null}
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <Button
              variant="outline"
              className="h-12 rounded-full text-base"
              disabled={decide.isPending}
              onClick={() => decide.mutate("bought")}
            >
              Yes, I'll buy it
            </Button>
            <Button
              className="h-12 rounded-full text-base"
              disabled={decide.isPending}
              onClick={() => decide.mutate("skipped")}
            >
              No, skip it
            </Button>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            Skipping adds {formatEUR(item.price)} to your savings.
          </p>
        </section>
      ) : status === "waiting" ? (
        <section className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-5 rounded-3xl bg-card p-7 shadow-soft">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-status-waiting/20 text-status-waiting-ink">
            <Hourglass className="size-7" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">You can decide in</p>
            <p className="font-display text-4xl font-semibold tabular-nums">
              {formatCountdown(msLeft)}
            </p>
          </div>
        </section>
      ) : (
        <section className="rounded-3xl bg-card p-7 shadow-soft">
          <h2 className="text-2xl font-semibold">
            {status === "skipped"
              ? `You skipped it and saved ${formatEUR(item.price)}`
              : "You decided to buy it"}
          </h2>
          {item.decided_at ? (
            <p className="mt-1 text-sm text-muted-foreground">
              Decided on {formatDateTime(item.decided_at)}
            </p>
          ) : null}
        </section>
      )}

      <section className="rounded-3xl bg-card p-7 shadow-soft">
        <h2 className="text-xl font-semibold">Details</h2>
        <dl className="mt-4 divide-y divide-border text-sm">
          <Row label="Category">{item.category}</Row>
          <Row label="Status">{STATUS_LABELS[status]}</Row>
          <Row label="Waiting period">{waitPeriodLabel(item.wait_period)}</Row>
          <Row label="Added">{formatDateTime(item.created_at)}</Row>
          <Row label="Wait until">{formatDateTime(item.wait_until)}</Row>
          <Row label="Link">
            {safeLink ? (
              <a
                href={safeLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex max-w-full items-center gap-1.5 font-medium text-primary hover:underline"
              >
                <span className="truncate">{safeLink}</span>
                <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
              </a>
            ) : (
              <span className="text-muted-foreground">No link added</span>
            )}
          </Row>
          <Row label="Why do I want this?">
            {item.reason ? (
              <span className="whitespace-pre-wrap">{item.reason}</span>
            ) : (
              <span className="text-muted-foreground">No reason added</span>
            )}
          </Row>
        </dl>
      </section>

      <div className="flex justify-end">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" className="rounded-full text-destructive hover:text-destructive">
              <Trash2 aria-hidden="true" />
              Delete
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this item?</AlertDialogTitle>
              <AlertDialogDescription>
                “{item.name}” will be removed for good.
                {item.status === "skipped"
                  ? ` Its ${formatEUR(item.price)} will no longer count towards your savings.`
                  : ""}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep it</AlertDialogCancel>
              <AlertDialogAction onClick={() => remove.mutate()}>Delete item</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}
