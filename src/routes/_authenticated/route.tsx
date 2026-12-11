import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import {
  createFileRoute,
  Link,
  Outlet,
  redirect,
  useNavigate,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { LogOut, Menu, X } from "lucide-react";
import { useState } from "react";

import { Logo } from "@/components/logo";
import { PageSkeleton, RouteError } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { profileQuery } from "@/lib/items-queries";

// Client-only: the session lives in the browser, so the server can't check it.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/login" });
    return { user: { id: data.user.id, email: data.user.email ?? "" } };
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(profileQuery(context.user.id)),
  component: AuthenticatedLayout,
  pendingComponent: () => (
    <div className="mx-auto max-w-5xl px-5 py-10">
      <PageSkeleton />
    </div>
  ),
  errorComponent: ({ error, reset }: ErrorComponentProps) => (
    <div className="px-5 py-16">
      <RouteError error={error} reset={reset} />
    </div>
  ),
  notFoundComponent: () => (
    <div className="px-5 py-16 text-center text-muted-foreground">Page not found.</div>
  ),
});

const linkClass =
  "rounded-full px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground";
const activeLinkClass = "bg-secondary text-foreground";

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const click = onNavigate ? { onClick: onNavigate } : {};
  return (
    <>
      <Link to="/dashboard" className={linkClass} activeProps={{ className: activeLinkClass }} {...click}>
        Dashboard
      </Link>
      <Link to="/items/new" className={linkClass} activeProps={{ className: activeLinkClass }} {...click}>
        Add item
      </Link>
      <Link
        to="/items"
        className={linkClass}
        activeProps={{ className: activeLinkClass }}
        activeOptions={{ exact: true }}
        {...click}
      >
        My Items
      </Link>
    </>
  );
}

function AuthenticatedLayout() {
  const { user } = Route.useRouteContext();
  const { data: profile } = useSuspenseQuery(profileQuery(user.id));
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const displayName = profile.displayName || user.email;

  async function handleLogout() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/login", replace: true });
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-6 px-5">
          <Link to="/dashboard" aria-label="Hold Up dashboard" className="shrink-0">
            <Logo />
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            <NavLinks />
          </nav>
          <div className="ml-auto hidden min-w-0 items-center gap-3 md:flex">
            <span className="truncate text-sm font-medium" data-testid="display-name">
              {displayName}
            </span>
            <Button variant="outline" size="sm" className="rounded-full" onClick={handleLogout}>
              <LogOut aria-hidden="true" />
              Logout
            </Button>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="ml-auto md:hidden"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </Button>
        </div>
        {menuOpen ? (
          <div className="border-t border-border bg-background px-5 py-4 md:hidden">
            <nav aria-label="Main" className="flex flex-col gap-1">
              <NavLinks onNavigate={() => setMenuOpen(false)} />
            </nav>
            <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-t border-border pt-4">
              <span className="min-w-0 truncate text-sm font-medium">{displayName}</span>
              <Button variant="outline" size="sm" className="rounded-full" onClick={handleLogout}>
                <LogOut aria-hidden="true" />
                Logout
              </Button>
            </div>
          </div>
        ) : null}
      </header>
      <main className="mx-auto max-w-5xl px-5 py-10">
        <Outlet />
      </main>
    </div>
  );
}
