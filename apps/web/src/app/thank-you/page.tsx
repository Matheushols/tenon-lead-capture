import type { Metadata } from "next";
import Link from "next/link";
import { JointLayout } from "@/components/joint-layout";

export const metadata: Metadata = { title: "Thank you" };

export default function ThankYouPage() {
  return (
    <JointLayout title="Thank you" introduction={<p>Your enquiry has arrived at the studio.</p>}>
      <h2 className="text-2xl font-semibold tracking-tight">What happens next</h2>
      <p className="mt-4 text-lg leading-relaxed">
        Someone from the studio will read your message and answer by email. If you have photographs
        of the piece, keep them at hand: they help us to understand the repair.
      </p>
      <Link href="/" className="mt-8 inline-block text-lg font-medium text-paint underline">
        Send another enquiry
      </Link>
    </JointLayout>
  );
}
