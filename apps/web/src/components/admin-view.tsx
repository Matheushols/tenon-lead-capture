"use client";

import type { Lead } from "@tenon/contracts";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ApiError, errorMessage, listEnquiries, signOut } from "@/lib/api";
import { Button } from "./button";
import { LeadTable } from "./lead-table";
import { Wordmark } from "./wordmark";

export function AdminView() {
  const router = useRouter();
  /** Undefined until the first answer. */
  const [leads, setLeads] = useState<Lead[]>();
  const [failure, setFailure] = useState("");

  /** An expired session leads back to the sign-in page. Any other error is shown. */
  const handleFailure = useCallback(
    (error: unknown) => {
      if (error instanceof ApiError && error.status === 401) router.replace("/admin/sign-in");
      else setFailure(errorMessage(error));
    },
    [router],
  );

  const load = useCallback(async () => {
    try {
      const { items } = await listEnquiries();
      setLeads(items);
      setFailure("");
    } catch (error) {
      handleFailure(error);
    }
  }, [handleFailure]);

  useEffect(() => {
    // The rule cannot see that the state only changes after the answer arrives.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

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
      <main className="mx-auto max-w-7xl px-6 py-10 sm:px-10">
        <h1 className="text-4xl font-semibold tracking-tight">Enquiries</h1>
        <p role="alert" className="mt-6 font-medium text-alarm empty:hidden">
          {failure}
        </p>
        <div className="mt-8">
          {leads ? (
            <LeadTable leads={leads} />
          ) : failure ? (
            <Button onClick={() => void load()}>Try again</Button>
          ) : (
            <p role="status" className="text-lg text-muted">
              Loading enquiries…
            </p>
          )}
        </div>
      </main>
    </>
  );
}
