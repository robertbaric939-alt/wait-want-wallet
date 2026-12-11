import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { FieldError, FormAlert } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { pageHead } from "@/lib/head";
import {
  CATEGORIES,
  parseItemForm,
  WAIT_PERIODS,
  type ItemFormErrors,
  type ItemFormValues,
} from "@/lib/items";
import { createItem } from "@/lib/items-queries";

export const Route = createFileRoute("/_authenticated/items/new")({
  head: () => pageHead("Add item", "Add something you want to buy and choose how long to wait."),
  component: NewItemPage,
});

const INITIAL: ItemFormValues = {
  name: "",
  price: "",
  category: "",
  link: "",
  reason: "",
  waitPeriod: "3d",
};

function NewItemPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [values, setValues] = useState<ItemFormValues>(INITIAL);
  const [errors, setErrors] = useState<ItemFormErrors>({});

  const save = useMutation({
    mutationFn: createItem,
    onSuccess: async (_data, item) => {
      await queryClient.invalidateQueries({ queryKey: ["items"] });
      toast.success(`"${item.name}" is on hold. We'll ask you again when the wait is over.`);
      await navigate({ to: "/items" });
    },
  });

  function set<K extends keyof ItemFormValues>(field: K, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }));
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const parsed = parseItemForm(values);
    if (!parsed.ok) {
      setErrors(parsed.errors);
      return;
    }
    setErrors({});
    save.mutate(parsed.data);
  }

  return (
    <div className="mx-auto max-w-2xl">
      <Link
        to="/items"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        My Items
      </Link>
      <h1 className="mt-4 text-3xl font-semibold sm:text-4xl">Add item</h1>
      <p className="mt-2 text-muted-foreground">
        What are you tempted by? Park it here and come back with a clear head.
      </p>

      <form
        onSubmit={onSubmit}
        noValidate
        className="mt-8 space-y-6 rounded-3xl bg-card p-6 shadow-soft sm:p-8"
      >
        <FormAlert message={save.error ? save.error.message : null} />

        <div>
          <Label htmlFor="name">Product name</Label>
          <Input
            id="name"
            maxLength={120}
            value={values.name}
            onChange={(e) => set("name", e.target.value)}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? "name-error" : undefined}
            className="mt-1.5 h-11"
          />
          <FieldError id="name-error" message={errors.name} />
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <Label htmlFor="price">Price (EUR)</Label>
            <div className="relative mt-1.5">
              <span
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              >
                €
              </span>
              <Input
                id="price"
                inputMode="decimal"
                placeholder="0.00"
                value={values.price}
                onChange={(e) => set("price", e.target.value)}
                aria-invalid={errors.price ? true : undefined}
                aria-describedby={errors.price ? "price-error" : undefined}
                className="h-11 pl-8"
              />
            </div>
            <FieldError id="price-error" message={errors.price} />
          </div>
          <div>
            <Label htmlFor="category">Category</Label>
            <Select value={values.category} onValueChange={(v) => set("category", v)}>
              <SelectTrigger
                id="category"
                className="mt-1.5 h-11"
                aria-invalid={errors.category ? true : undefined}
                aria-describedby={errors.category ? "category-error" : undefined}
              >
                <SelectValue placeholder="Choose a category" />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((category) => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldError id="category-error" message={errors.category} />
          </div>
        </div>

        <div>
          <Label htmlFor="link">
            Product link <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Input
            id="link"
            type="url"
            inputMode="url"
            placeholder="https://"
            value={values.link}
            onChange={(e) => set("link", e.target.value)}
            aria-invalid={errors.link ? true : undefined}
            aria-describedby={errors.link ? "link-error" : undefined}
            className="mt-1.5 h-11"
          />
          <FieldError id="link-error" message={errors.link} />
        </div>

        <div>
          <Label htmlFor="reason">
            Why do I want this? <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Textarea
            id="reason"
            rows={3}
            maxLength={1000}
            value={values.reason}
            onChange={(e) => set("reason", e.target.value)}
            aria-invalid={errors.reason ? true : undefined}
            aria-describedby={errors.reason ? "reason-error" : undefined}
            className="mt-1.5"
          />
          <FieldError id="reason-error" message={errors.reason} />
        </div>

        <fieldset>
          <legend className="text-sm font-medium">Waiting period</legend>
          <RadioGroup
            value={values.waitPeriod}
            onValueChange={(v) => set("waitPeriod", v)}
            className="mt-2 grid gap-3 sm:grid-cols-3"
          >
            {WAIT_PERIODS.map((period) => (
              <Label
                key={period.value}
                htmlFor={`wait-${period.value}`}
                className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border p-4 transition-colors has-data-[state=checked]:border-primary has-data-[state=checked]:bg-secondary"
              >
                <RadioGroupItem id={`wait-${period.value}`} value={period.value} className="mt-0.5" />
                <span>
                  <span className="block font-semibold">{period.label}</span>
                  <span className="mt-0.5 block text-sm font-normal text-muted-foreground">
                    {period.hint}
                  </span>
                </span>
              </Label>
            ))}
          </RadioGroup>
          <FieldError id="waitPeriod-error" message={errors.waitPeriod} />
        </fieldset>

        <div className="flex flex-wrap justify-end gap-3 pt-2">
          <Button asChild variant="ghost" className="rounded-full">
            <Link to="/items">Cancel</Link>
          </Button>
          <Button type="submit" disabled={save.isPending} className="h-11 rounded-full px-8">
            {save.isPending ? "Saving…" : "Start waiting"}
          </Button>
        </div>
      </form>
    </div>
  );
}
