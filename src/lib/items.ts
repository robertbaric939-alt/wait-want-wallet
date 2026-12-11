import { z } from "zod";

export const CATEGORIES = [
  "Clothes",
  "Electronics",
  "Food & drinks",
  "Entertainment",
  "Other",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const WAIT_PERIODS = [
  { value: "24h", label: "24 hours", hint: "A quick cool-off", ms: 24 * 60 * 60 * 1000 },
  { value: "3d", label: "3 days", hint: "Sleep on it a few times", ms: 3 * 24 * 60 * 60 * 1000 },
  { value: "7d", label: "7 days", hint: "For the big stuff", ms: 7 * 24 * 60 * 60 * 1000 },
] as const;
export type WaitPeriod = (typeof WAIT_PERIODS)[number]["value"];

export type ItemStatus = "waiting" | "bought" | "skipped";
/** What the user sees: "ready" is a waiting item whose waiting period has ended. */
export type DisplayStatus = "waiting" | "ready" | "bought" | "skipped";

export interface Item {
  id: string;
  name: string;
  price: number;
  category: string;
  link: string | null;
  reason: string | null;
  wait_period: string;
  wait_until: string;
  status: ItemStatus;
  decided_at: string | null;
  created_at: string;
}

export const STATUS_LABELS: Record<DisplayStatus, string> = {
  waiting: "Waiting",
  ready: "Ready to decide",
  bought: "Bought",
  skipped: "Skipped",
};

export function isCategory(value: string): value is Category {
  return (CATEGORIES as readonly string[]).includes(value);
}

export function isWaitPeriod(value: string): value is WaitPeriod {
  return WAIT_PERIODS.some((p) => p.value === value);
}

export function waitPeriodLabel(value: string): string {
  return WAIT_PERIODS.find((p) => p.value === value)?.label ?? value;
}

export function waitUntilFrom(createdAt: Date, period: WaitPeriod): Date {
  const ms = WAIT_PERIODS.find((p) => p.value === period)?.ms ?? 0;
  return new Date(createdAt.getTime() + ms);
}

export function displayStatus(
  item: Pick<Item, "status" | "wait_until">,
  now: number,
): DisplayStatus {
  if (item.status !== "waiting") return item.status;
  return new Date(item.wait_until).getTime() <= now ? "ready" : "waiting";
}

/** Money saved = the prices of every skipped item. Summed in cents to avoid rounding drift. */
export function totalSaved(items: ReadonlyArray<Pick<Item, "status" | "price">>): number {
  const cents = items
    .filter((item) => item.status === "skipped")
    .reduce((sum, item) => sum + Math.round(item.price * 100), 0);
  return cents / 100;
}

export function countByStatus(
  items: ReadonlyArray<Pick<Item, "status" | "wait_until">>,
  now: number,
): Record<DisplayStatus, number> {
  const counts: Record<DisplayStatus, number> = { waiting: 0, ready: 0, bought: 0, skipped: 0 };
  for (const item of items) counts[displayStatus(item, now)] += 1;
  return counts;
}

const eur = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });
export function formatEUR(amount: number): string {
  return eur.format(amount);
}

export function formatCountdown(msLeft: number): string {
  if (msLeft <= 0) return "Ready";
  const totalSeconds = Math.floor(msLeft / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
}

const dateTime = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" });
export function formatDateTime(iso: string): string {
  return dateTime.format(new Date(iso));
}

/** Accepts "49.99" and "49,99"; at most two decimals. */
export function parsePrice(input: string): number | null {
  const normalized = input.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  return Number(normalized);
}

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export interface ItemFormValues {
  name: string;
  price: string;
  category: string;
  link: string;
  reason: string;
  waitPeriod: string;
}

export interface NewItem {
  name: string;
  price: number;
  category: Category;
  link: string | null;
  reason: string | null;
  waitPeriod: WaitPeriod;
}

const itemFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Please enter a product name")
    .max(120, "Keep the name under 120 characters"),
  price: z.string().transform((value, ctx) => {
    const parsed = parsePrice(value);
    if (parsed === null || parsed <= 0) {
      ctx.addIssue({ code: "custom", message: "Enter a price greater than 0, for example 49.99" });
      return z.NEVER;
    }
    if (parsed > 1_000_000) {
      ctx.addIssue({ code: "custom", message: "That price is too high" });
      return z.NEVER;
    }
    return parsed;
  }),
  category: z.string().refine(isCategory, "Please choose a category"),
  link: z
    .string()
    .trim()
    .max(2000, "That link is too long")
    .refine((v) => v === "" || isHttpUrl(v), "Enter a full link starting with https://"),
  reason: z.string().trim().max(1000, "Keep this under 1000 characters"),
  waitPeriod: z.string().refine(isWaitPeriod, "Please choose a waiting period"),
});

export type ItemFormErrors = Partial<Record<keyof ItemFormValues, string>>;

export function parseItemForm(
  values: ItemFormValues,
): { ok: true; data: NewItem } | { ok: false; errors: ItemFormErrors } {
  const result = itemFormSchema.safeParse(values);
  if (!result.success) {
    const errors: ItemFormErrors = {};
    for (const issue of result.error.issues) {
      const key = issue.path[0];
      if (typeof key === "string" && key in values) {
        const field = key as keyof ItemFormValues;
        errors[field] ??= issue.message;
      }
    }
    return { ok: false, errors };
  }
  const d = result.data;
  if (!isCategory(d.category) || !isWaitPeriod(d.waitPeriod)) {
    return { ok: false, errors: { category: "Please choose a category" } };
  }
  return {
    ok: true,
    data: {
      name: d.name,
      price: d.price,
      category: d.category,
      link: d.link === "" ? null : d.link,
      reason: d.reason === "" ? null : d.reason,
      waitPeriod: d.waitPeriod,
    },
  };
}
