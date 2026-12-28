import type { Metadata } from "next";
import { JointLayout } from "@/components/joint-layout";
import { SignInForm } from "@/components/sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <JointLayout title="Studio sign-in" introduction={<p>For the people who answer enquiries.</p>}>
      <SignInForm />
    </JointLayout>
  );
}
