import type { Metadata } from "next";
import { EnquiryList } from "@/components/enquiry-list";

export const metadata: Metadata = { title: "Enquiries" };

export default function AdminPage() {
  return <EnquiryList />;
}
