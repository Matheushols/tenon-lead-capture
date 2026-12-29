import type { Metadata } from "next";
import { card, PageShell, pageTitle } from "@/components/page-shell";
import { TrackForm } from "@/components/track-form";

export const metadata: Metadata = { title: "Follow a repair" };

export default function TrackPage() {
  return (
    <PageShell>
      <h1 className={pageTitle}>Follow a repair</h1>
      <p className="mt-5 text-xl leading-relaxed text-muted">
        Use the code you received when you sent your enquiry.
      </p>
      <div className={`${card} mt-10`}>
        <TrackForm />
      </div>
    </PageShell>
  );
}
