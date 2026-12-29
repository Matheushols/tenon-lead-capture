import Link from "next/link";
import { Wordmark } from "./wordmark";

export function SiteFooter() {
  return (
    <footer className="bg-plum-deep text-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-5 py-10 sm:px-8">
        <Wordmark />
        <nav aria-label="Footer" className="flex flex-wrap gap-6 text-lg">
          <Link href="/track" className="rounded-sm outline-white hover:underline">
            Follow a repair
          </Link>
          <Link href="/admin" className="rounded-sm outline-white hover:underline">
            Studio sign-in
          </Link>
        </nav>
      </div>
    </footer>
  );
}
