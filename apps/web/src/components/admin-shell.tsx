"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useCallback, useState } from "react";
import { ApiError, errorMessage, signOut } from "@/lib/api";
import { Notice, type NoticeContent } from "./notice";
import { Wordmark } from "./wordmark";

/** An expired session leads back to the sign-in page. Any other error goes to `show`. */
export function useFailureHandler(show: (message: string) => void) {
  const router = useRouter();
  return useCallback(
    (error: unknown) => {
      if (error instanceof ApiError && error.status === 401) router.replace("/admin/sign-in");
      else show(errorMessage(error));
    },
    [router, show],
  );
}

type Props = { notice?: NoticeContent; children: ReactNode };

export function AdminShell({ notice, children }: Props) {
  const router = useRouter();
  const [failure, setFailure] = useState("");
  const handleFailure = useFailureHandler(setFailure);

  return (
    <>
      <header className="bg-plum text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <Link href="/admin" className="rounded-sm outline-white">
            <Wordmark />
          </Link>
          <button
            onClick={() =>
              void signOut().then(() => router.replace("/admin/sign-in"), handleFailure)
            }
            className="rounded-full px-4 py-2 text-lg font-medium outline-white hover:bg-plum-deep"
          >
            Sign out
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-5 pt-10 pb-28 sm:px-8">{children}</main>
      <Notice notice={failure ? { text: failure, failed: true } : notice} />
    </>
  );
}
