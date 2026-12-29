"use client";

import { type Lead, leadStatus, type LeadStatus, type LeadSummary } from "@tenon/contracts";
import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { getSummary, listEnquiries, photoAddress } from "@/lib/api";
import { formatAge, formatMoment, formatMoney, pieceLabel, stageLabel } from "@/lib/labels";
import { AdminShell, useFailureHandler } from "./admin-shell";
import { Button } from "./button";
import { PieceIcon } from "./piece-icon";
import { StatusLabel } from "./status-label";

type Query = { status?: LeadStatus; search: string };

export function EnquiryList() {
  const [query, setQuery] = useState<Query>({ search: "" });
  const [summary, setSummary] = useState<LeadSummary>();
  /** Undefined until the first answer. */
  const [leads, setLeads] = useState<Lead[]>();
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [failure, setFailure] = useState("");
  const handleFailure = useFailureHandler(setFailure);

  const latest = useRef(query);
  useEffect(() => {
    latest.current = query;
    // An answer that arrives after the question changed is ignored.
    const isLatest = () => latest.current === query;
    listEnquiries(query).then(
      (page) => {
        if (!isLatest()) return;
        setLeads(page.items);
        setNextCursor(page.nextCursor);
        setFailure("");
      },
      (error: unknown) => isLatest() && handleFailure(error),
    );
    getSummary().then(setSummary, () => undefined);
  }, [query, handleFailure]);

  async function loadMore(cursor: string) {
    setLoadingMore(true);
    try {
      const page = await listEnquiries({ ...query, cursor });
      if (latest.current !== query) return;
      flushSync(() => {
        setLeads((all = []) => [...all, ...page.items]);
        setNextCursor(page.nextCursor);
      });
      // Reading goes on from the first new enquiry, even if the button is gone.
      const first = page.items[0];
      if (first) document.getElementById(`enquiry-${first.id}`)?.focus();
    } catch (error) {
      handleFailure(error);
    } finally {
      setLoadingMore(false);
    }
  }

  const total = summary && Object.values(summary.counts).reduce((sum, count) => sum + count, 0);
  const tabs = [undefined, ...leadStatus.options];

  return (
    <AdminShell>
      <h1 className="text-5xl font-bold tracking-tight text-plum">Enquiries</h1>
      {summary && <Overview summary={summary} />}

      <div className="mt-10 flex flex-col gap-4 lg:flex-row-reverse lg:items-center lg:justify-between">
        <SearchBox onSearch={(search) => setQuery((now) => ({ ...now, search }))} />
        <div role="group" aria-label="Show stage" className="flex flex-wrap gap-2">
          {tabs.map((status) => (
            <button
              key={status ?? "all"}
              aria-pressed={status === query.status}
              onClick={() => {
                setLeads(undefined);
                setQuery((now) => ({ ...now, status }));
              }}
              className="rounded-full border border-edge bg-white px-4 py-2 font-semibold hover:border-ink aria-pressed:border-plum aria-pressed:bg-plum aria-pressed:text-white"
            >
              {status ? stageLabel[status] : "All"}
              {summary && (
                <span className="ml-2 font-normal">{status ? summary.counts[status] : total}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      <p role="alert" className="mt-6 text-lg font-medium text-alarm empty:hidden">
        {failure}
      </p>
      <div className="mt-6">
        {leads ? (
          leads.length > 0 ? (
            <ul className="space-y-3">
              {leads.map((lead) => (
                <EnquiryRow key={lead.id} lead={lead} />
              ))}
            </ul>
          ) : (
            <Empty query={query} />
          )
        ) : failure ? (
          <Button onClick={() => setQuery({ ...query })}>Try again</Button>
        ) : (
          <p role="status" className="text-lg text-muted">
            Loading enquiries…
          </p>
        )}
      </div>
      {leads && nextCursor && (
        <div className="mt-8 text-center">
          <Button look="quiet" busy={loadingMore} onClick={() => void loadMore(nextCursor)}>
            {loadingMore ? "Loading…" : "Load more enquiries"}
          </Button>
        </div>
      )}
    </AdminShell>
  );
}

function Overview({ summary }: { summary: LeadSummary }) {
  const { counts, waitingSince, quotedTotal } = summary;
  return (
    <dl className="mt-8 grid gap-4 sm:grid-cols-3">
      <Figure
        label="Waiting for a first answer"
        note={waitingSince ? `The oldest arrived ${ago(waitingSince)}` : "Everyone has an answer"}
        className={counts.new > 0 ? "bg-marigold" : "bg-white"}
      >
        {counts.new}
      </Figure>
      <Figure
        label="Quotes without an answer"
        note={counts.quoted === 1 ? "From 1 client" : `From ${counts.quoted} clients`}
        className="bg-white"
      >
        {formatMoney(quotedTotal)}
      </Figure>
      <Figure
        label="In the workshop"
        note={counts.finished === 1 ? "1 piece finished" : `${counts.finished} pieces finished`}
        className="bg-white"
      >
        {counts.in_workshop}
      </Figure>
    </dl>
  );
}

const ago = (date: string) => {
  const age = formatAge(date);
  return age === "today" ? age : `${age} ago`;
};

type FigureProps = { label: string; note: string; className: string; children: ReactNode };

function Figure({ label, note, className, children }: FigureProps) {
  return (
    <div className={`flex flex-col rounded-3xl p-6 ${className}`}>
      <dt className="text-lg font-medium">{label}</dt>
      <dd className="mt-2">
        <span className="block text-5xl font-bold tracking-tight">{children}</span>
        <span className="mt-2 block">{note}</span>
      </dd>
    </div>
  );
}

function SearchBox({ onSearch }: { onSearch: (text: string) => void }) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  return (
    <input
      type="search"
      aria-label="Search enquiries"
      placeholder="Name, email or message"
      maxLength={100}
      onChange={(event) => {
        // Waits for a pause in the typing.
        const text = event.target.value.trim();
        clearTimeout(timer.current);
        timer.current = setTimeout(() => onSearch(text), 250);
      }}
      className="w-full rounded-full border border-edge bg-white px-5 py-2.5 text-lg placeholder:text-muted lg:w-80"
    />
  );
}

function EnquiryRow({ lead }: { lead: Lead }) {
  return (
    <li>
      <Link
        id={`enquiry-${lead.id}`}
        href={`/admin/enquiries/${lead.id}`}
        className="grid grid-cols-[4rem_1fr] items-center gap-x-5 gap-y-3 rounded-3xl bg-white p-4 transition hover:shadow-[0_16px_40px_-24px_rgb(74_26_95/0.5)] md:grid-cols-[5rem_1fr_auto] md:pr-6"
      >
        <span className="grid aspect-square place-items-center overflow-hidden rounded-2xl bg-mist text-plum">
          {lead.photoCount > 0 ? (
            // eslint-disable-next-line @next/next/no-img-element -- private, so it cannot be optimised
            <img
              src={photoAddress(lead, 0)}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover"
            />
          ) : (
            <PieceIcon piece={lead.piece} />
          )}
        </span>
        <span className="min-w-0">
          <span className="block text-xl font-semibold wrap-anywhere">{lead.name}</span>
          <span className="block text-muted">
            {pieceLabel[lead.piece]}, {formatMoment(lead.createdAt)}
          </span>
          <span className="mt-1 line-clamp-1 wrap-anywhere">{lead.message}</span>
        </span>
        <span className="col-start-2 flex items-center gap-4 md:col-start-3">
          {lead.quote !== null && <span className="font-semibold">{formatMoney(lead.quote)}</span>}
          <StatusLabel status={lead.status} />
        </span>
      </Link>
    </li>
  );
}

function Empty({ query: { status, search } }: { query: Query }) {
  const [title, text] = search
    ? [`Nothing found for “${search}”`, "Try part of a name, an email or a word from the message."]
    : status
      ? [
          `No enquiries in “${stageLabel[status]}”`,
          "They appear here when you move them to this stage.",
        ]
      : ["No enquiries yet", "They appear here as soon as someone sends the form."];
  return (
    <div className="rounded-3xl bg-white px-6 py-16 text-center">
      <p className="text-2xl font-semibold wrap-anywhere">{title}</p>
      <p className="mt-2 text-lg text-muted">{text}</p>
    </div>
  );
}
