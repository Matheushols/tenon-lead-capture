import type { ReactNode } from "react";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

/** A page with a single thing to do. */
export function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 pt-10 pb-24 sm:px-8 sm:pt-16">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}

export const pageTitle =
  "text-5xl leading-none font-bold tracking-tight text-balance text-plum sm:text-6xl";
export const card = "rounded-[2rem] bg-white p-6 sm:p-10";
