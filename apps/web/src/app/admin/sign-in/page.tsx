import type { Metadata } from "next";
import { card, PageShell, pageTitle } from "@/components/page-shell";
import { SignInForm } from "@/components/sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <PageShell>
      <h1 className={pageTitle}>Studio sign-in</h1>
      <p className="mt-5 text-xl text-muted">For the people who answer enquiries.</p>
      <div className={`${card} mt-10`}>
        <SignInForm />
      </div>
    </PageShell>
  );
}
