import type { ReactNode } from "react";
import { Wordmark } from "./wordmark";

type Props = { title: string; introduction: ReactNode; children: ReactNode };

/** The painted panel says where the visitor is. The panel joined to it holds what they do. */
export function JointLayout({ title, introduction, children }: Props) {
  return (
    <main className="flex min-h-dvh flex-col lg:grid lg:grid-cols-[2fr_3fr]">
      <header className="tenon flex flex-col gap-8 bg-paint px-6 py-8 text-white sm:px-10 lg:justify-between lg:p-14">
        <Wordmark />
        <div className="max-w-md lg:pb-6">
          <h1 className="text-4xl leading-[1.05] font-semibold tracking-tight text-balance lg:text-6xl">
            {title}
          </h1>
          <div className="mt-5 text-lg leading-relaxed text-white/85">{introduction}</div>
        </div>
      </header>
      <div className="px-6 pt-16 pb-14 sm:px-10 lg:flex lg:items-center lg:py-14 lg:pr-14 lg:pl-28">
        <div className="w-full max-w-xl">{children}</div>
      </div>
    </main>
  );
}
