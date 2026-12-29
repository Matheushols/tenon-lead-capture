import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { TrackingView } from "@/components/tracking-view";

export const metadata: Metadata = { title: "Your repair", robots: { index: false } };

type Props = {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ sent?: string | string[] }>;
};

export default async function TrackingPage({ params, searchParams }: Props) {
  const { code } = await params;
  const { sent } = await searchParams;
  return (
    <PageShell>
      <TrackingView code={code} justSent={sent !== undefined} />
    </PageShell>
  );
}
