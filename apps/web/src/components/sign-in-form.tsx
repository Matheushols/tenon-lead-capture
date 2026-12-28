"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { flushSync } from "react-dom";
import { errorMessage, signIn } from "@/lib/api";
import { useHydrated } from "@/lib/use-hydrated";
import { Button } from "./button";
import { Field } from "./field";

export function SignInForm() {
  const router = useRouter();
  const hydrated = useHydrated();
  const [sending, setSending] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;

    const form = event.currentTarget;
    const password = new FormData(form).get("password") as string;
    setSending(true);
    try {
      await signIn(password);
      router.replace("/admin");
    } catch (error) {
      flushSync(() => {
        setErrors([errorMessage(error)]);
        setSending(false);
      });
      form.querySelector<HTMLElement>("[aria-invalid]")?.focus();
    }
  }

  return (
    <form method="post" onSubmit={(event) => void submit(event)} className="space-y-7">
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        errors={errors}
      />
      <Button type="submit" disabled={!hydrated} busy={sending}>
        {sending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
