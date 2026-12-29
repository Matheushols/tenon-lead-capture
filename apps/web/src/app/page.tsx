import Link from "next/link";
import { BeforeAfter } from "@/components/before-after";
import { buttonStyle } from "@/components/button";
import { EnquiryForm } from "@/components/enquiry-form";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

const steps = [
  { title: "Show us", text: "Tell us what the piece is and add up to three photos." },
  { title: "Get a quote", text: "We look at the damage and write to you with a price." },
  { title: "We repair it", text: "Your piece comes to the workshop, and the work begins." },
  { title: "Take it home", text: "Your tracking page tells you when it is ready." },
];

const questions = [
  {
    question: "Which photos help the most?",
    answer:
      "One of the whole piece, one of the damage from close up, and one of the back or the underside. Daylight is better than flash.",
  },
  {
    question: "What if I do not know how old it is?",
    answer:
      "That is fine. Tell us where it came from, or how long it has been with you. The joints and the wood usually tell us the rest.",
  },
  {
    question: "How do I follow the repair?",
    answer:
      "You get a code when you send the form. It opens a page with the stage of the work and the quote. The page does not show your name or your message.",
  },
  {
    question: "What happens to my details and photos?",
    answer:
      "Only the studio can see them, and only to answer you. When your enquiry is deleted, the photos are deleted with it.",
  },
];

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="mx-auto grid max-w-7xl items-center gap-10 px-5 pt-8 pb-20 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:pt-12 lg:pb-28">
          <div>
            <h1 className="text-[clamp(3.25rem,8vw,6.5rem)] leading-[0.92] font-bold tracking-[-0.04em] text-balance text-plum">
              Old furniture, strong again.
            </h1>
            <p className="mt-7 max-w-lg text-xl leading-relaxed text-muted">
              Tenon restores chairs, tables and cabinets. Send a few photos, get a quote, and follow
              the repair until your piece is ready.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="#enquiry" className={buttonStyle("bright")}>
                Get a quote
              </Link>
              <Link href="/track" className={buttonStyle("quiet")}>
                Follow a repair
              </Link>
            </div>
          </div>
          <BeforeAfter />
        </section>

        <section id="how" className="bg-plum text-white">
          <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
            <h2 className="max-w-2xl text-4xl leading-tight font-bold tracking-tight text-balance sm:text-5xl">
              From your living room to our workshop, and back
            </h2>
            <ol className="mt-14 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map(({ title, text }, index) => (
                <li key={title} className="border-t-2 border-marigold pt-6">
                  <span aria-hidden="true" className="text-5xl font-bold text-marigold">
                    {index + 1}
                  </span>
                  <h3 className="mt-4 text-2xl font-semibold">{title}</h3>
                  <p className="mt-2 text-lg leading-relaxed text-white/85">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section
          id="enquiry"
          className="mx-auto grid max-w-7xl gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[2fr_3fr] lg:gap-16 lg:py-28"
        >
          <div className="lg:sticky lg:top-28 lg:self-start">
            <h2 className="text-4xl leading-tight font-bold tracking-tight text-balance text-plum sm:text-5xl">
              Show us your piece
            </h2>
            <p className="mt-5 max-w-md text-xl leading-relaxed text-muted">
              It takes about two minutes. We answer by email, and asking for a quote does not commit
              you to anything.
            </p>
          </div>
          <EnquiryForm />
        </section>

        <section className="border-t border-line bg-white">
          <div className="mx-auto grid max-w-7xl gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[2fr_3fr] lg:gap-16">
            <h2 className="text-4xl font-bold tracking-tight text-plum">Before you ask</h2>
            <div className="divide-y divide-line border-y border-line">
              {questions.map(({ question, answer }) => (
                <details key={question} className="group py-5">
                  <summary className="flex list-none items-center justify-between gap-6 rounded-sm text-xl font-semibold [&::-webkit-details-marker]:hidden">
                    {question}
                    <span
                      aria-hidden="true"
                      className="text-3xl leading-none font-normal text-plum transition group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="mt-3 max-w-2xl text-lg leading-relaxed text-muted">{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
