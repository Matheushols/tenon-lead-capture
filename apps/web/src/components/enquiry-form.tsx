"use client";

import { createLead } from "@tenon/contracts";
import { type FormEvent, useState } from "react";
import { ApiError, sendEnquiry } from "@/lib/api";
import { useHydrated } from "@/lib/use-hydrated";
import { Button } from "./button";
import { Field } from "./field";

type State = "editing" | "sending" | "sent";

export function EnquiryForm() {
  const hydrated = useHydrated();
  const [state, setState] = useState<State>("editing");
  const [failure, setFailure] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending") return;

    const lead = createLead.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!lead.success) {
      setFailure(lead.error.issues.map((issue) => issue.message).join(". "));
      return;
    }

    setFailure("");
    setState("sending");
    try {
      await sendEnquiry(lead.data);
      setState("sent");
    } catch (error) {
      setFailure(error instanceof ApiError ? error.message : "Something went wrong.");
      setState("editing");
    }
  }

  if (state === "sent") return <p role="status">Your enquiry was sent.</p>;

  return (
    <form method="post" noValidate onSubmit={(event) => void submit(event)} className="space-y-7">
      <Field label="Name" name="name" autoComplete="name" />
      <Field label="Email" name="email" type="email" autoComplete="email" />
      <Field
        label="Message"
        name="message"
        rows={6}
        hint="What is the piece, how old is it, and what needs repair?"
      />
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
