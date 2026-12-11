import { queryOptions } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";

import { supabase } from "@/integrations/supabase/client";
import { waitUntilFrom, type Item, type ItemStatus, type NewItem } from "@/lib/items";

const COLUMNS =
  "id,name,price,category,link,reason,wait_period,wait_until,status,decided_at,created_at";

interface ItemRow extends Omit<Item, "status"> {
  status: string;
}

function toItem(row: ItemRow): Item {
  const status: ItemStatus =
    row.status === "bought" || row.status === "skipped" ? row.status : "waiting";
  return { ...row, price: Number(row.price), status };
}

export const itemsQuery = queryOptions({
  queryKey: ["items"],
  queryFn: async (): Promise<Item[]> => {
    const { data, error } = await supabase
      .from("items")
      .select(COLUMNS)
      .order("created_at", { ascending: false });
    if (error) throw new Error("We couldn't load your items.");
    return data.map(toItem);
  },
});

export const itemQuery = (id: string) =>
  queryOptions({
    queryKey: ["items", id],
    retry: false,
    queryFn: async (): Promise<Item> => {
      const { data, error } = await supabase
        .from("items")
        .select(COLUMNS)
        .eq("id", id)
        .maybeSingle();
      if (error) throw new Error("We couldn't load this item.");
      if (!data) throw notFound();
      return toItem(data);
    },
  });

export const profileQuery = (userId: string) =>
  queryOptions({
    queryKey: ["profile", userId],
    queryFn: async (): Promise<{ displayName: string }> => {
      const { data, error } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", userId)
        .maybeSingle();
      if (error) throw new Error("We couldn't load your profile.");
      return { displayName: data?.display_name ?? "" };
    },
  });

export async function createItem(item: NewItem): Promise<void> {
  const { error } = await supabase.from("items").insert({
    name: item.name,
    price: item.price,
    category: item.category,
    link: item.link,
    reason: item.reason,
    wait_period: item.waitPeriod,
    // The database recalculates this from its own clock when the item is saved.
    wait_until: waitUntilFrom(new Date(), item.waitPeriod).toISOString(),
  });
  if (error) throw new Error("We couldn't save this item. Please try again.");
}

export async function decideItem(id: string, status: "bought" | "skipped"): Promise<void> {
  const { data, error } = await supabase
    .from("items")
    .update({ status })
    .eq("id", id)
    .eq("status", "waiting")
    .select("id");
  if (error || data.length === 0) {
    throw new Error("We couldn't save your decision. Please try again.");
  }
}

export async function deleteItem(id: string): Promise<void> {
  const { error } = await supabase.from("items").delete().eq("id", id);
  if (error) throw new Error("We couldn't delete this item. Please try again.");
}
