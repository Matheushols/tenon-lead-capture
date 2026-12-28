import { EnquiryForm } from "@/components/enquiry-form";
import { JointLayout } from "@/components/joint-layout";

export default function EnquiryPage() {
  return (
    <JointLayout
      title="Tell us about your furniture"
      introduction={
        <p>
          We restore chairs, tables and cabinets. Describe the piece and what has happened to it,
          and we will answer by email.
        </p>
      }
    >
      <EnquiryForm />
    </JointLayout>
  );
}
