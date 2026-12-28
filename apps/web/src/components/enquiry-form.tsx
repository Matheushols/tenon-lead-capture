"use client";

import { leadSubmission } from "@tenon/contracts";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { flushSync } from "react-dom";
import { z } from "zod";
import { ApiError, errorMessage, sendEnquiry } from "@/lib/api";
import { submissionKeys } from "@/lib/submission-key";
import { useHydrated } from "@/lib/use-hydrated";
import { Button } from "./button";
import { Field } from "./field";

type FieldErrors = Partial<Record<string, string[]>>;
type State = "editing" | "sending";

export function EnquiryForm() {
  const router = useRouter();
  const hydrated = useHydrated();
  const [keyFor] = useState(submissionKeys);
  const [state, setState] = useState<State>("editing");
  const [failure, setFailure] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});

  function showFieldErrors(form: HTMLFormElement, found: FieldErrors) {
    // Drawn before moving the focus, so that a screen reader announces the field with its error.
    flushSync(() => {
      setErrors(found);
      setFailure("Some fields need attention.");
      setState("editing");
    });
    form.querySelector<HTMLElement>("[aria-invalid]")?.focus();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending") return;

    const form = event.currentTarget;
    const lead = leadSubmission.safeParse(Object.fromEntries(new FormData(form)));
    if (!lead.success) {
      showFieldErrors(form, z.flattenError(lead.error).fieldErrors);
      return;
    }

    setFailure("");
    setErrors({});
    setState("sending");
    try {
      await sendEnquiry(lead.data, keyFor(lead.data));
      // Still "sending", so that nothing can be sent again while the next page opens.
      router.push("/thank-you");
    } catch (error) {
      if (error instanceof ApiError && Object.keys(error.errors).length > 0) {
        showFieldErrors(form, error.errors);
        return;
      }
      setFailure(errorMessage(error));
      setState("editing");
    }
  }

  return (
    <form
      method="post"
      noValidate
      onSubmit={(event) => void submit(event)}
      onChange={(event) => {
        // The message goes away as soon as the visitor works on the field.
        const { name } = event.target as Partial<HTMLInputElement>;
        if (name && errors[name]) setErrors({ ...errors, [name]: undefined });
      }}
      className="space-y-7"
    >
      <Field label="Name" name="name" autoComplete="name" errors={errors.name} />
      <Field label="Email" name="email" type="email" autoComplete="email" errors={errors.email} />
      <Field
        label="Message"
        name="message"
        errors={errors.message}
        rows={6}
        hint="What is the piece, how old is it, and what needs repair?"
      />
      {/* A trap for bots. It is out of sight, out of the keyboard order and hidden from screen readers. */}
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <label>
          Leave this empty
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <p className="text-muted">
        We use your name and email only to answer this enquiry. We do not share them.
      </p>
      <p role="alert" className="font-medium text-alarm empty:hidden">
        {failure}
      </p>
      <Button type="submit" disabled={!hydrated} busy={state === "sending"}>
        {state === "sending" ? "Sending…" : "Send enquiry"}
      </Button>
    </form>
  );
}
