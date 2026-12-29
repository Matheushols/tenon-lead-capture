"use client";

import {
  formatTrackingCode,
  type LeadStatus,
  normaliseTrackingCode,
  type Tracking,
} from "@tenon/contracts";
import Link from "next/link";
import { useEffect, useState } from "react";
import { errorMessage, trackEnquiry } from "@/lib/api";
import { formatDay, formatMoney, pieceLabel } from "@/lib/labels";
import { Button, buttonStyle } from "./button";
import { card, pageTitle } from "./page-shell";
import { PieceIcon } from "./piece-icon";

const stages: { status: LeadStatus; title: string; text: string }[] = [
  { status: "new", title: "Received", text: "Your enquiry is waiting to be read." },
  { status: "contacted", title: "In conversation", text: "The studio wrote to you by email." },
  { status: "quoted", title: "Quote sent", text: "Answer our email to go ahead." },
  { status: "in_workshop", title: "In the workshop", text: "Your piece is being repaired." },
  { status: "finished", title: "Ready", text: "Your piece is ready to go home." },
];

type Props = { code: string; justSent: boolean };

export function TrackingView({ code, justSent }: Props) {
  const [tracking, setTracking] = useState<Tracking>();
  const [failure, setFailure] = useState("");

  useEffect(() => {
    let current = true;
    trackEnquiry(code).then(
      (answer) => current && setTracking(answer),
      (error: unknown) => current && setFailure(errorMessage(error)),
    );
    return () => {
      current = false;
    };
  }, [code]);

  return (
    <>
      <h1 className={pageTitle}>{justSent ? "Thank you" : "Your repair"}</h1>
      {justSent && (
        <p className="mt-5 text-xl leading-relaxed text-muted">
          Your enquiry has arrived at the studio. We will answer by email. Keep this code to follow
          the repair:
        </p>
      )}
      <TrackingCode code={formatTrackingCode(normaliseTrackingCode(code))} />

      {tracking ? (
        <Stages tracking={tracking} />
      ) : failure ? (
        <div className={`${card} mt-8`}>
          <p role="alert" className="text-xl font-medium text-alarm">
            {failure}
          </p>
          <Link href="/track" className={`${buttonStyle("quiet")} mt-6`}>
            Try another code
          </Link>
        </div>
      ) : (
        <p role="status" className="mt-8 text-lg text-muted">
          Looking for your repair…
        </p>
      )}
    </>
  );
}

function TrackingCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="mt-8 flex flex-wrap items-center gap-4">
      <p className="rounded-2xl bg-marigold px-5 py-3 text-2xl font-bold tracking-wider sm:text-3xl">
        {code}
      </p>
      <Button
        look="quiet"
        onClick={() =>
          void navigator.clipboard.writeText(code).then(
            () => setCopied(true),
            () => setCopied(false),
          )
        }
      >
        <span aria-live="polite">{copied ? "Copied" : "Copy code"}</span>
      </Button>
    </div>
  );
}

function Stages({ tracking }: { tracking: Tracking }) {
  const { piece, status, quote, receivedAt } = tracking;
  const reached = stages.findIndex((stage) => stage.status === status);

  return (
    <div className={`${card} mt-8`}>
      <div className="flex items-center gap-4 border-b border-line pb-6">
        <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-mist text-plum">
          <PieceIcon piece={piece} />
        </span>
        <div>
          <p className="text-2xl font-semibold">
            {piece === "other" ? "Your piece" : pieceLabel[piece]}
          </p>
          <p className="text-lg text-muted">Received on {formatDay(receivedAt)}</p>
        </div>
        {quote !== null && (
          <p className="ml-auto text-right">
            <span className="block text-muted">Quote</span>
            <span className="text-2xl font-bold">{formatMoney(quote)}</span>
          </p>
        )}
      </div>

      {status === "declined" ? (
        <p className="pt-6 text-xl leading-relaxed">
          We cannot take on this repair. The studio wrote to you by email to explain why.
        </p>
      ) : (
        <ol className="pt-8">
          {stages.map((stage, index) => {
            const done = index < reached || status === "finished";
            const now = index === reached;
            return (
              <li
                key={stage.status}
                aria-current={now ? "step" : undefined}
                className="group relative flex gap-5 pb-8 last:pb-0"
              >
                <span
                  aria-hidden="true"
                  className={`absolute top-8 bottom-0 left-[15px] w-0.5 group-last:hidden ${index < reached ? "bg-plum" : "bg-line"}`}
                />
                <span
                  aria-hidden="true"
                  className={`relative grid size-8 shrink-0 place-items-center rounded-full ${
                    done
                      ? "bg-plum text-white"
                      : now
                        ? "bg-marigold ring-4 ring-marigold-soft"
                        : "border-2 border-edge bg-white"
                  }`}
                >
                  {done && (
                    <svg
                      viewBox="0 0 16 16"
                      className="size-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                    >
                      <path d="M3 8.5l3.5 3.5L13 4.5" />
                    </svg>
                  )}
                </span>
                <div>
                  <p
                    className={`text-xl ${now ? "font-bold" : done ? "font-medium" : "text-muted"}`}
                  >
                    {stage.title}
                    {done && !now && <span className="sr-only"> (done)</span>}
                  </p>
                  {now && <p className="mt-1 text-lg text-muted">{stage.text}</p>}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
