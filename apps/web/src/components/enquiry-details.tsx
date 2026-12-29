"use client";

import {
  type ChangeLead,
  formatTrackingCode,
  type Lead,
  type LeadDetails,
  leadStatus,
  type LeadStatus,
} from "@tenon/contracts";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, type ReactNode, useCallback, useEffect, useState } from "react";
import { ApiError, changeEnquiry, deleteEnquiry, getEnquiry, photoAddress } from "@/lib/api";
import { actionLabel, formatMoment, formatMoney, pieceLabel, stageLabel } from "@/lib/labels";
import { AdminShell, useFailureHandler } from "./admin-shell";
import { Button, buttonStyle } from "./button";
import { DeleteDialog } from "./delete-dialog";
import type { NoticeContent } from "./notice";
import { StatusLabel } from "./status-label";

/** The step that usually comes next. A quote has its own form. */
const nextStep: Partial<Record<LeadStatus, { label: string; status: LeadStatus }>> = {
  new: { label: "Mark as contacted", status: "contacted" },
  quoted: { label: "Start the work", status: "in_workshop" },
  in_workshop: { label: "Mark as finished", status: "finished" },
};

const control = "mt-2 block w-full rounded-xl border border-edge bg-white px-4 py-3 text-lg";

export function EnquiryDetails({ id }: { id: string }) {
  const router = useRouter();
  const [details, setDetails] = useState<LeadDetails>();
  const [failure, setFailure] = useState("");
  const [notice, setNotice] = useState<NoticeContent>();
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const handleLoadFailure = useFailureHandler(setFailure);
  const showFailure = useCallback((text: string) => setNotice({ text, failed: true }), []);
  const handleFailure = useFailureHandler(showFailure);

  const load = useCallback(() => getEnquiry(id).then(setDetails), [id]);
  useEffect(() => {
    load().catch(handleLoadFailure);
  }, [load, handleLoadFailure]);

  // Good news steps aside. A failure stays until the next action.
  useEffect(() => {
    if (!notice || notice.failed) return;
    const timer = setTimeout(() => setNotice(undefined), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  async function act(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setNotice(undefined);
    try {
      await action();
    } catch (error) {
      if (error instanceof ApiError && error.current) {
        // The page shows the new situation, and the person decides again.
        await load().catch(() => undefined);
        showFailure("Someone else changed this enquiry. Check how it is now and try again.");
      } else handleFailure(error);
    } finally {
      setBusy(false);
    }
  }

  const change = (lead: Lead, values: ChangeLead, text: string) =>
    void act(async () => {
      await changeEnquiry(lead, values);
      await load();
      setNotice({ text });
    });

  const move = (lead: Lead, status: LeadStatus) =>
    change(lead, { status }, `Moved to “${stageLabel[status]}”.`);

  const back = (
    <Link href="/admin" className="rounded-sm text-lg font-medium text-plum underline">
      All enquiries
    </Link>
  );

  if (!details) {
    return (
      <AdminShell>
        {back}
        <h1 className="mt-6 text-5xl font-bold tracking-tight text-plum">Enquiry</h1>
        {failure ? (
          <p role="alert" className="mt-6 text-lg font-medium text-alarm">
            {failure}
          </p>
        ) : (
          <p role="status" className="mt-6 text-lg text-muted">
            Loading enquiry…
          </p>
        )}
      </AdminShell>
    );
  }

  const { lead, history } = details;
  const next = nextStep[lead.status];

  return (
    <AdminShell notice={notice}>
      {back}
      <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
        <h1 className="text-4xl font-bold tracking-tight wrap-anywhere text-plum sm:text-5xl">
          {lead.name}
        </h1>
        <span className="text-lg">
          <StatusLabel status={lead.status} />
        </span>
      </div>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_24rem]">
        <div className="space-y-6">
          <Card title={pieceLabel[lead.piece]}>
            <p className="text-lg leading-relaxed wrap-anywhere whitespace-pre-line">
              {lead.message}
            </p>
            {lead.photoCount > 0 && (
              <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {Array.from({ length: lead.photoCount }, (_, position) => (
                  <li key={position}>
                    <a
                      href={photoAddress(lead, position)}
                      target="_blank"
                      rel="noreferrer"
                      className="block overflow-hidden rounded-2xl"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- private, so it cannot be optimised */}
                      <img
                        src={photoAddress(lead, position)}
                        alt={`Photo ${position + 1}, open full size`}
                        className="aspect-square w-full object-cover transition hover:scale-105"
                      />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="Notes">
            <NotesForm
              // A new version of the notes replaces what is in the field.
              key={lead.notes}
              notes={lead.notes}
              busy={busy}
              onSave={(notes) => change(lead, { notes }, "Notes saved.")}
            />
          </Card>
          <Card title="History">
            <ol className="space-y-3">
              {history.map(({ action, occurredAt }, index) => (
                <li key={index} className="flex flex-wrap justify-between gap-x-6 text-lg">
                  <span className="font-medium">{actionLabel[action]}</span>
                  <time dateTime={occurredAt} className="text-muted">
                    {formatMoment(occurredAt)}
                  </time>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="space-y-6 lg:sticky lg:top-6">
          <Card title="Next step">
            {next && (
              <Button
                look="bright"
                busy={busy}
                onClick={() => move(lead, next.status)}
                className="mb-6 w-full"
              >
                {next.label}
              </Button>
            )}
            <QuoteForm
              key={lead.quote}
              quote={lead.quote}
              busy={busy}
              onSave={(quote) => {
                const first = lead.status === "new" || lead.status === "contacted";
                change(
                  lead,
                  { quote, ...(first && { status: "quoted" }) },
                  `Quote of ${formatMoney(quote)} saved.`,
                );
              }}
            />
            <MoveForm key={lead.status} lead={lead} busy={busy} onMove={(to) => move(lead, to)} />
          </Card>
          <Card title="Client">
            <p className="text-lg wrap-anywhere">{lead.email}</p>
            <p className="mt-1 text-muted">Tracking code {formatTrackingCode(lead.trackingCode)}</p>
            <a href={emailTo(lead)} className={`${buttonStyle("quiet")} mt-4 w-full`}>
              Write an email
            </a>
          </Card>
          <button
            onClick={() => setDeleting(true)}
            className="rounded-sm px-2 py-1 text-lg font-medium text-alarm underline"
          >
            Delete enquiry
          </button>
        </div>
      </div>

      {deleting && (
        <DeleteDialog
          lead={lead}
          onCancel={() => setDeleting(false)}
          onConfirm={() => {
            setDeleting(false);
            void act(async () => {
              await deleteEnquiry(lead);
              router.replace("/admin");
            });
          }}
        />
      )}
    </AdminShell>
  );
}

/** Opens the email program with the start of a message, and the address to follow the repair. */
function emailTo(lead: Lead): string {
  const lines = [
    `Hello ${lead.name},`,
    "",
    ...(lead.quote === null ? [] : [`Our quote for the repair is ${formatMoney(lead.quote)}.`, ""]),
    `You can follow the repair here: ${location.origin}/track/${lead.trackingCode}`,
  ];
  const subject = encodeURIComponent("Your enquiry to Tenon");
  return `mailto:${encodeURIComponent(lead.email)}?subject=${subject}&body=${encodeURIComponent(lines.join("\r\n"))}`;
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl bg-white p-6 sm:p-7">
      <h2 className="mb-4 text-2xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

type NotesProps = { notes: string; busy: boolean; onSave: (notes: string) => void };

function NotesForm({ notes, busy, onSave }: NotesProps) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSave(new FormData(event.currentTarget).get("notes") as string);
      }}
    >
      <label>
        <span className="text-muted">Only the studio sees them</span>
        <textarea name="notes" rows={4} defaultValue={notes} className={control} />
      </label>
      <Button look="quiet" type="submit" busy={busy} className="mt-3">
        Save notes
      </Button>
    </form>
  );
}

type QuoteProps = { quote: number | null; busy: boolean; onSave: (quote: number) => void };

function QuoteForm({ quote, busy, onSave }: QuoteProps) {
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const typed = (new FormData(event.currentTarget).get("quote") as string).trim();
    // Pounds, with or without pence. Anything else could be read in two ways.
    if (!/^\d{1,6}(\.\d{1,2})?$/.test(typed) || Number(typed) > 100_000) {
      setError("Enter an amount such as 240 or 240.50, up to 100000");
      return;
    }
    setError("");
    onSave(Math.round(Number(typed) * 100));
  }

  return (
    <form noValidate onSubmit={submit}>
      <label htmlFor="quote" className="text-lg font-semibold">
        Quote, in pounds
      </label>
      <div className="mt-2 flex gap-2">
        <input
          id="quote"
          name="quote"
          inputMode="decimal"
          autoComplete="off"
          defaultValue={quote === null ? "" : quote / 100}
          aria-invalid={error ? true : undefined}
          aria-describedby="quote-error"
          className="w-full min-w-0 rounded-xl border border-edge px-4 py-3 text-lg aria-invalid:border-2 aria-invalid:border-alarm"
        />
        <Button look="quiet" type="submit" busy={busy}>
          Save
        </Button>
      </div>
      <p id="quote-error" role="alert" className="mt-2 font-medium text-alarm empty:hidden">
        {error}
      </p>
    </form>
  );
}

type MoveProps = { lead: Lead; busy: boolean; onMove: (status: LeadStatus) => void };

function MoveForm({ lead, busy, onMove }: MoveProps) {
  // Without an amount, an enquiry cannot be quoted.
  const options = leadStatus.options.filter(
    (status) => status !== lead.status && (status !== "quoted" || lead.quote !== null),
  );
  return (
    <form
      className="mt-6 border-t border-line pt-5"
      onSubmit={(event) => {
        event.preventDefault();
        onMove(leadStatus.parse(new FormData(event.currentTarget).get("status")));
      }}
    >
      <label htmlFor="stage" className="text-lg font-semibold">
        Move to another stage
      </label>
      <div className="mt-2 flex gap-2">
        <select
          id="stage"
          name="status"
          className="w-full min-w-0 rounded-xl border border-edge bg-white px-4 py-3 text-lg"
        >
          {options.map((status) => (
            <option key={status} value={status}>
              {stageLabel[status]}
            </option>
          ))}
        </select>
        <Button look="quiet" type="submit" busy={busy}>
          Move
        </Button>
      </div>
    </form>
  );
}
