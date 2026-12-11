import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { MailCheck } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";

import { AuthShell, FieldError, FormAlert } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSignedIn } from "@/hooks/use-signed-in";
import { supabase } from "@/integrations/supabase/client";
import { friendlyAuthError } from "@/lib/auth-errors";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/register")({
  head: () =>
    pageHead("Create your account", "Create a free Hold Up account and start pausing before you buy."),
  component: RegisterPage,
});

const schema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, "Tell us what to call you")
    .max(60, "Keep your name under 60 characters"),
  email: z.string().trim().email("Enter a valid email address").max(255),
  password: z
    .string()
    .min(8, "Use at least 8 characters")
    .max(72, "Use at most 72 characters"),
});

type Field = "displayName" | "email" | "password";

function RegisterPage() {
  const navigate = useNavigate();
  const signedIn = useSignedIn();
  const [values, setValues] = useState<Record<Field, string>>({
    displayName: "",
    email: "",
    password: "",
  });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  useEffect(() => {
    if (signedIn) void navigate({ to: "/dashboard", replace: true });
  }, [signedIn, navigate]);

  function set(field: Field, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }));
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    const parsed = schema.safeParse(values);
    if (!parsed.success) {
      const next: Partial<Record<Field, string>> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === "displayName" || key === "email" || key === "password") {
          next[key] ??= issue.message;
        }
      }
      setErrors(next);
      return;
    }
    setErrors({});
    setSubmitting(true);
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: window.location.origin,
        data: { display_name: parsed.data.displayName },
      },
    });
    setSubmitting(false);
    if (error) {
      setFormError(friendlyAuthError(error.message));
      return;
    }
    if (data.user && data.user.identities && data.user.identities.length === 0) {
      setFormError("An account with this email already exists. Try logging in instead.");
      return;
    }
    if (data.session) {
      await navigate({ to: "/dashboard" });
      return;
    }
    setSentTo(parsed.data.email);
  }

  if (sentTo) {
    return (
      <AuthShell
        title="Check your email"
        subtitle="One quick step before you start."
        footer={
          <>
            Already confirmed?{" "}
            <Link to="/login" className="font-semibold text-primary hover:underline">
              Log in
            </Link>
          </>
        }
      >
        <div className="rounded-2xl bg-secondary p-6 text-secondary-foreground">
          <MailCheck className="size-8" aria-hidden="true" />
          <p className="mt-3 leading-relaxed">
            We sent a confirmation link to <strong>{sentTo}</strong>. Open it to activate your
            account, then log in.
          </p>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start pausing before you buy. It takes a minute."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-primary hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <FormAlert message={formError} />
        <div>
          <Label htmlFor="displayName">Display name</Label>
          <Input
            id="displayName"
            autoComplete="nickname"
            maxLength={60}
            value={values.displayName}
            onChange={(e) => set("displayName", e.target.value)}
            aria-invalid={errors.displayName ? true : undefined}
            aria-describedby={errors.displayName ? "displayName-error" : undefined}
            className="mt-1.5 h-11"
          />
          <FieldError id="displayName-error" message={errors.displayName} />
        </div>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={(e) => set("email", e.target.value)}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? "email-error" : undefined}
            className="mt-1.5 h-11"
          />
          <FieldError id="email-error" message={errors.email} />
        </div>
        <div>
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            value={values.password}
            onChange={(e) => set("password", e.target.value)}
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={errors.password ? "password-error" : "password-hint"}
            className="mt-1.5 h-11"
          />
          {errors.password ? (
            <FieldError id="password-error" message={errors.password} />
          ) : (
            <p id="password-hint" className="mt-1.5 text-sm text-muted-foreground">
              At least 8 characters.
            </p>
          )}
        </div>
        <Button type="submit" disabled={submitting} className="h-11 w-full rounded-full text-base">
          {submitting ? "Creating account…" : "Create account"}
        </Button>
      </form>
    </AuthShell>
  );
}
