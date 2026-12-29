import Link from "next/link";
import { buttonStyle } from "./button";
import { Wordmark } from "./wordmark";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 bg-mist/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
        <Link href="/" className="rounded-sm text-plum">
          <Wordmark />
        </Link>
        <nav aria-label="Main" className="flex items-center gap-2 text-lg font-medium sm:gap-6">
          <Link href="/#how" className="hidden rounded-sm hover:underline md:block">
            How it works
          </Link>
          <Link href="/track" className="rounded-sm px-2 py-2 hover:underline">
            Follow a repair
          </Link>
          <span className="hidden sm:block">
            <Link href="/#enquiry" className={buttonStyle()}>
              Get a quote
            </Link>
          </span>
        </nav>
      </div>
    </header>
  );
}
