"use client";

import { normaliseTrackingCode } from "@tenon/contracts";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { flushSync } from "react-dom";
import { useHydrated } from "@/lib/use-hydrated";
import { Button } from "./button";
import { Field } from "./field";

export function TrackForm() {
  const router = useRouter();
  const hydrated = useHydrated();
  const [errors, setErrors] = useState<string[]>([]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const code = normaliseTrackingCode(new FormData(form).get("code") as string);
    if (code.length === 12) {
      router.push(`/track/${code}`);
      return;
    }
    flushSync(() => setErrors(["The code has 12 letters and numbers"]));
    form.querySelector<HTMLElement>("[aria-invalid]")?.focus();
  }

  return (
    <form method="post" noValidate onSubmit={submit} className="space-y-7">
      <Field
        label="Tracking code"
        name="code"
        autoComplete="off"
        hint="It looks like 7A2C-9E4B-1C0D"
        errors={errors}
      />
      <Button type="submit" disabled={!hydrated}>
        Show the repair
      </Button>
    </form>
  );
}
