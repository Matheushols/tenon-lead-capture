import type { Metadata } from "next";
import { EnquiryDetails } from "@/components/enquiry-details";

export const metadata: Metadata = { title: "Enquiry" };

export default async function EnquiryPage({ params }: { params: Promise<{ id: string }> }) {
  return <EnquiryDetails id={(await params).id} />;
}
