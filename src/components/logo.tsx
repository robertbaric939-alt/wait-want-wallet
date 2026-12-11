import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg viewBox="0 0 64 64" className="size-8 shrink-0" aria-hidden="true">
        <rect width="64" height="64" rx="18" className="fill-primary" />
        <rect x="20" y="18" width="8" height="28" rx="4" className="fill-primary-foreground" />
        <rect x="36" y="18" width="8" height="28" rx="4" className="fill-primary-foreground" />
      </svg>
      <span className="font-display text-xl font-semibold tracking-tight text-foreground">
        Hold Up
      </span>
    </span>
  );
}
