"use client";

import type { Lead, LeadStatus } from "@tenon/contracts";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ApiError,
  changeStatus,
  deleteEnquiry,
  errorMessage,
  listEnquiries,
  signOut,
} from "@/lib/api";
import { Button } from "./button";
import { DeleteDialog } from "./delete-dialog";
import { LeadTable } from "./lead-table";
import { Notice, type NoticeContent } from "./notice";
import { StatusFilter } from "./status-filter";
import { Wordmark } from "./wordmark";

export function AdminView() {
  const router = useRouter();
  /** Undefined until the first answer. */
  const [leads, setLeads] = useState<Lead[]>();
  const [filter, setFilter] = useState<LeadStatus>();
  const [attempt, setAttempt] = useState(0);
  const [failure, setFailure] = useState("");
  const [notice, setNotice] = useState<NoticeContent>();
  const [deleting, setDeleting] = useState<Lead>();
  const heading = useRef<HTMLHeadingElement>(null);
  const [busyId, setBusyId] = useState<string>();

  /** An expired session leads back to the sign-in page. Any other error is shown. */
  const handleFailure = useCallback(
    (error: unknown) => {
      if (error instanceof ApiError && error.status === 401) router.replace("/admin/sign-in");
      else setFailure(errorMessage(error));
    },
    [router],
  );

  useEffect(() => {
    // An answer that arrives after the filter changed again is ignored.
    let current = true;
    listEnquiries(filter).then(
      ({ items }) => current && setLeads(items),
      (error: unknown) => current && handleFailure(error),
    );
    return () => {
      current = false;
    };
  }, [filter, attempt, handleFailure]);

  /** Shows the loading state. The effect above then asks for the enquiries. */
  const reload = (status: LeadStatus | undefined) => {
    setLeads(undefined);
    setFailure("");
    setNotice(undefined);
    setFilter(status);
    setAttempt((count) => count + 1);
  };

  /** Runs one action on one row, and explains in the notice why it failed. */
  async function act(lead: Lead, action: () => Promise<void>) {
    if (busyId) return;
    setBusyId(lead.id);
    setNotice(undefined);
    try {
      await action();
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        router.replace("/admin/sign-in");
        return;
      }
      if (error instanceof ApiError && error.status === 404) forget(lead);
      if (error instanceof ApiError && error.current) {
        // The row shows the new situation, and the person decides again.
        update(error.current);
        setNotice({
          text: `Someone else changed the enquiry from ${lead.name}. It is now marked as ${error.current.status}.`,
          failed: true,
        });
        return;
      }
      setNotice({ text: errorMessage(error), failed: true });
    } finally {
      setBusyId(undefined);
    }
  }

  const forget = ({ id }: Lead) => setLeads((all) => all?.filter((lead) => lead.id !== id));

  const update = (changed: Lead) =>
    setLeads((all) => all?.map((lead) => (lead.id === changed.id ? changed : lead)));

  const change = (lead: Lead, status: LeadStatus) =>
    act(lead, async () => {
      update(await changeStatus(lead, status));
      setNotice({ text: `The enquiry from ${lead.name} is marked as ${status}.` });
    });

  const confirmDeletion = (lead: Lead) => {
    setDeleting(undefined);
    // The button that had the focus goes away with its row.
    heading.current?.focus();
    void act(lead, async () => {
      await deleteEnquiry(lead);
      forget(lead);
      setNotice({ text: `The enquiry from ${lead.name} was deleted.` });
    });
  };

  // Good news steps aside, because it covers part of the table. A failure stays until the next action.
  useEffect(() => {
    if (!notice || notice.failed) return;
    const timer = setTimeout(() => setNotice(undefined), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  async function leave() {
    try {
      await signOut();
      router.replace("/admin/sign-in");
    } catch (error) {
      handleFailure(error);
    }
  }

  return (
    <>
      <header className="flex items-center justify-between bg-paint px-6 py-4 text-white sm:px-10">
        <Wordmark />
        <button
          onClick={() => void leave()}
          className="rounded-sm px-3 py-2 font-medium outline-white hover:bg-paint-deep"
        >
          Sign out
        </button>
      </header>
      <main className="mx-auto max-w-7xl px-6 pt-10 pb-28 sm:px-10">
        <h1
          ref={heading}
          tabIndex={-1}
          className="outline-none text-4xl font-semibold tracking-tight"
        >
          Enquiries
        </h1>
        <StatusFilter selected={filter} onSelect={reload} />
        <p role="alert" className="mt-6 font-medium text-alarm empty:hidden">
          {failure}
        </p>
        <div className="mt-8">
          {leads ? (
            <LeadTable
              filter={filter}
              leads={leads}
              busyId={busyId}
              onChange={(lead, status) => void change(lead, status)}
              onDelete={setDeleting}
            />
          ) : failure ? (
            <Button onClick={() => reload(filter)}>Try again</Button>
          ) : (
            <p role="status" className="text-lg text-muted">
              Loading enquiries…
            </p>
          )}
        </div>
      </main>
      {deleting && (
        <DeleteDialog
          lead={deleting}
          onCancel={() => setDeleting(undefined)}
          onConfirm={() => confirmDeletion(deleting)}
        />
      )}
      <Notice notice={notice} />
    </>
  );
}
