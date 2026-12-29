"use client";

import { type CSSProperties, useState } from "react";
import { useHydrated } from "@/lib/use-hydrated";
import { Armchair } from "./armchair";

/** Drag the line, or use the arrow keys, to see the same chair before and after the repair. */
export function BeforeAfter() {
  const hydrated = useHydrated();
  const [split, setSplit] = useState(50);
  const [touched, setTouched] = useState(false);
  // It opens on the worn chair, and the line then uncovers the repaired one.
  const style = { "--split": `${hydrated ? split : 92}%` } as CSSProperties;

  return (
    <div
      style={style}
      className={`relative isolate aspect-[6/5.4] overflow-hidden rounded-[2.5rem] bg-[#d5ccda] select-none ${
        touched ? "" : "transition-[--split] duration-[1400ms] ease-out"
      }`}
    >
      <div className="absolute inset-0 p-[7%]">
        <Armchair worn />
      </div>
      <div className="absolute inset-0 bg-marigold p-[7%] [clip-path:inset(0_0_0_var(--split))]">
        <Armchair />
      </div>
      <span className="absolute top-6 left-7 text-lg font-semibold">Before</span>
      <span className="absolute top-6 right-7 text-lg font-semibold">After</span>

      <input
        type="range"
        min={0}
        max={100}
        value={split}
        aria-label="Compare the chair before and after the repair"
        aria-valuetext={`${100 - split}% repaired`}
        onChange={(event) => {
          setTouched(true);
          setSplit(event.target.valueAsNumber);
        }}
        className="peer absolute inset-0 z-10 h-full w-full cursor-ew-resize touch-pan-y opacity-0"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-(--split) w-1 -translate-x-1/2 bg-white peer-focus-visible:bg-plum"
      >
        <span className="absolute top-1/2 left-1/2 grid size-14 -translate-1/2 place-items-center rounded-full bg-white text-plum shadow-lg">
          <svg
            viewBox="0 0 24 24"
            className="size-7"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M8 7l-5 5 5 5M16 7l5 5-5 5" />
          </svg>
        </span>
      </div>
    </div>
  );
}
