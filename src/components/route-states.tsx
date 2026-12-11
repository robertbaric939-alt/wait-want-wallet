import { Link, useRouter } from "@tanstack/react-router";
import { CloudOff, SearchX } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function RouteError({ error, reset }: { error: unknown; reset: () => void }) {
  const router = useRouter();
  const message = error instanceof Error ? error.message : "Something went wrong.";
  return (
    <div className="mx-auto max-w-md rounded-3xl bg-card p-10 text-center shadow-soft">
      <CloudOff className="mx-auto size-10 text-muted-foreground" aria-hidden="true" />
      <h1 className="mt-4 text-2xl font-semibold">That didn't load</h1>
      <p className="mt-2 text-sm text-muted-foreground">{message}</p>
      <Button
        className="mt-6"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        Try again
      </Button>
    </div>
  );
}

export function ItemNotFound() {
  return (
    <div className="mx-auto max-w-md rounded-3xl bg-card p-10 text-center shadow-soft">
      <SearchX className="mx-auto size-10 text-muted-foreground" aria-hidden="true" />
      <h1 className="mt-4 text-2xl font-semibold">Item not found</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        It may have been deleted, or the link is wrong.
      </p>
      <Button asChild className="mt-6">
        <Link to="/items">Back to My Items</Link>
      </Button>
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading">
      <Skeleton className="h-9 w-48 rounded-xl" />
      <Skeleton className="h-40 w-full rounded-3xl" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
      </div>
    </div>
  );
}
