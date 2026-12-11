import { createFileRoute, Link } from "@tanstack/react-router";
import { Clock, HelpCircle, Hourglass, PiggyBank } from "lucide-react";

import { Logo } from "@/components/logo";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { useSignedIn } from "@/hooks/use-signed-in";

const DESCRIPTION =
  "Hold Up helps you avoid impulse purchases: add what you want, wait 24 hours, 3 days or 7 days, then decide. Watch your savings grow.";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Hold Up — Pause before you buy" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Hold Up — Pause before you buy" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const FEATURES = [
  {
    icon: Hourglass,
    title: "Pause before buying",
    text: "Add the thing you want and pick a waiting period: 24 hours, 3 days or 7 days.",
  },
  {
    icon: HelpCircle,
    title: "“Do I still want this?”",
    text: "When the wait is over, Hold Up asks one honest question. Buy it or skip it.",
  },
  {
    icon: PiggyBank,
    title: "Track your savings",
    text: "Every item you skip adds its price to your total. Watch the number climb.",
  },
];

function Index() {
  const signedIn = useSignedIn();

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5">
        <Logo />
        <nav className="flex items-center gap-2">
          {signedIn ? (
            <Button asChild>
              <Link to="/dashboard">Go to dashboard</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost">
                <Link to="/login">Log in</Link>
              </Button>
              <Button asChild className="hidden sm:inline-flex">
                <Link to="/register">Get started</Link>
              </Button>
            </>
          )}
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-14 px-5 pt-10 pb-20 lg:grid-cols-[1.1fr_1fr] lg:pt-20 lg:pb-28">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-secondary px-3.5 py-1.5 text-sm font-medium text-secondary-foreground">
              <Clock className="size-4" aria-hidden="true" />
              Mindful spending, one pause at a time
            </p>
            <h1 className="mt-6 text-5xl leading-[1.05] font-semibold text-balance sm:text-6xl">
              Want it? <span className="text-primary">Hold up.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
              Most impulse buys don't survive a few days of waiting. Park the purchase, let the
              urge pass, and see how much money stays in your pocket.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Button asChild size="lg" className="h-12 rounded-full px-8 text-base">
                <Link to="/register">Get started</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 rounded-full px-8 text-base">
                <Link to="/login">Log in</Link>
              </Button>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md" aria-hidden="true">
            <div className="absolute -inset-6 rounded-[2.5rem] bg-sand" />
            <div className="relative space-y-4">
              <div className="rounded-3xl bg-savings p-7 text-primary-foreground shadow-soft">
                <p className="text-sm font-medium opacity-85">Total money saved</p>
                <p className="mt-2 font-display text-5xl font-semibold">€412.80</p>
                <p className="mt-3 text-sm opacity-85">6 things you decided you didn't need</p>
              </div>
              <div className="rounded-3xl bg-card p-6 shadow-soft">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">Wireless headphones</p>
                    <p className="mt-0.5 text-sm text-muted-foreground">Electronics · €129.00</p>
                  </div>
                  <StatusBadge status="waiting" />
                </div>
                <p className="mt-5 text-sm text-muted-foreground">Decide in</p>
                <p className="font-display text-3xl font-semibold">2d 14h</p>
              </div>
              <div className="rounded-3xl bg-card p-6 shadow-soft">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <p className="min-w-0 font-display text-xl font-semibold">Do I still want this?</p>
                  <StatusBadge status="ready" />
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 text-center text-sm font-semibold">
                  <span className="rounded-full border border-border py-2.5">Yes, I'll buy it</span>
                  <span className="rounded-full bg-primary py-2.5 text-primary-foreground">
                    No, skip it
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-border bg-card">
          <div className="mx-auto max-w-6xl px-5 py-20">
            <h2 className="max-w-lg text-3xl font-semibold sm:text-4xl">How it works</h2>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {FEATURES.map((feature, index) => (
                <article key={feature.title} className="rounded-3xl bg-background p-7">
                  <div className="flex size-12 items-center justify-center rounded-2xl bg-secondary text-primary">
                    <feature.icon className="size-6" aria-hidden="true" />
                  </div>
                  <p className="mt-6 text-sm font-semibold text-primary">Step {index + 1}</p>
                  <h3 className="mt-1 text-xl font-semibold">{feature.title}</h3>
                  <p className="mt-2 leading-relaxed text-muted-foreground">{feature.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-20 text-center">
          <h2 className="mx-auto max-w-xl text-3xl font-semibold text-balance sm:text-4xl">
            The next thing in your cart can wait.
          </h2>
          <Button asChild size="lg" className="mt-8 h-12 rounded-full px-8 text-base">
            <Link to="/register">Get started</Link>
          </Button>
        </section>
      </main>

      <footer className="border-t border-border px-5 py-8 text-center text-sm text-muted-foreground">
        Hold Up · Pause before you buy
      </footer>
    </div>
  );
}
