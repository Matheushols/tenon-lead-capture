"use client";

import { leadSubmission } from "@tenon/contracts";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { flushSync } from "react-dom";
import { z } from "zod";
import { ApiError, errorMessage, sendEnquiry } from "@/lib/api";
import { base64Of } from "@/lib/photos";
import { submissionKeys } from "@/lib/submission-key";
import { useHydrated } from "@/lib/use-hydrated";
import { Button } from "./button";
import { Field } from "./field";
import { PhotoPicker } from "./photo-picker";
import { PiecePicker } from "./piece-picker";

type FieldErrors = Partial<Record<string, string[]>>;
type State = "editing" | "sending";

export function EnquiryForm() {
  const router = useRouter();
  const hydrated = useHydrated();
  const [keyFor] = useState(submissionKeys);
  const [state, setState] = useState<State>("editing");
  const [photos, setPhotos] = useState<string[]>([]);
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
    const lead = leadSubmission.safeParse({
      ...Object.fromEntries(new FormData(form)),
      photos: photos.map(base64Of),
    });
    if (!lead.success) {
      showFieldErrors(form, z.flattenError(lead.error).fieldErrors);
      return;
    }

    setFailure("");
    setErrors({});
    setState("sending");
    try {
      const { trackingCode } = await sendEnquiry(lead.data, keyFor(lead.data));
      // Still "sending", so that nothing can be sent again while the next page opens.
      router.push(`/track/${trackingCode}?sent=yes`);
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
      className="relative space-y-8 rounded-[2rem] bg-white p-6 shadow-[0_24px_60px_-30px_rgb(74_26_95/0.35)] sm:p-10"
    >
      <PiecePicker />
      <Field
        label="Message"
        name="message"
        errors={errors.message}
        rows={5}
        hint="How old is it, where did it come from, and what needs repair?"
      />
      <PhotoPicker photos={photos} onChange={setPhotos} errors={errors.photos} />
      <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2">
        <Field label="Name" name="name" autoComplete="name" errors={errors.name} />
        <Field label="Email" name="email" type="email" autoComplete="email" errors={errors.email} />
      </div>
      {/* A trap for bots. It is out of sight, out of the keyboard order and hidden from screen readers. */}
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <label>
          Leave this empty
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <p className="text-muted">
        We use your details and photos only to answer this enquiry. We do not share them.
      </p>
      <p role="alert" className="font-medium text-alarm empty:hidden">
        {failure}
      </p>
      <Button
        look="bright"
        className="w-full sm:w-auto"
        type="submit"
        disabled={!hydrated}
        busy={state === "sending"}
      >
        {state === "sending" ? "Sending…" : "Send enquiry"}
      </Button>
    </form>
  );
}
