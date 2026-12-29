"use client";

import { MAX_PHOTOS } from "@tenon/contracts";
import { useId, useState } from "react";
import { reducePhoto } from "@/lib/photos";

type Props = {
  /** Data addresses, ready to be shown. */
  photos: string[];
  onChange: (change: (photos: string[]) => string[]) => void;
  errors?: string[];
};

export function PhotoPicker({ photos, onChange, errors = [] }: Props) {
  const id = useId();
  const [reading, setReading] = useState(false);
  const [problem, setProblem] = useState("");
  const message = problem || errors.join(". ");
  const full = photos.length >= MAX_PHOTOS;

  async function add(files: File[]) {
    setReading(true);
    const results = await Promise.allSettled(
      files.slice(0, MAX_PHOTOS - photos.length).map(reducePhoto),
    );
    const read = results.flatMap((result) => (result.status === "fulfilled" ? [result.value] : []));
    // The same photo chosen twice is kept once.
    onChange((current) => [...new Set([...current, ...read])]);
    setProblem(
      read.length < results.length
        ? "One of the files could not be read. Use JPG or PNG photos."
        : files.length > results.length
          ? `Only the first ${MAX_PHOTOS} photos were added.`
          : "",
    );
    setReading(false);
  }

  return (
    <div>
      <p id={`${id}-label`} className="text-lg font-semibold">
        Photos <span className="font-normal text-muted">(optional, up to {MAX_PHOTOS})</span>
      </p>
      <div className="mt-3 grid grid-cols-3 gap-3">
        {photos.map((photo, index) => (
          <div key={photo} className="relative aspect-square overflow-hidden rounded-2xl">
            {/* eslint-disable-next-line @next/next/no-img-element -- it only exists in this browser */}
            <img src={photo} alt={`Photo ${index + 1}`} className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => onChange((all) => all.filter((other) => other !== photo))}
              aria-label={`Remove photo ${index + 1}`}
              className="absolute top-2 right-2 grid size-9 place-items-center rounded-full bg-white text-2xl leading-none text-ink shadow"
            >
              ×
            </button>
          </div>
        ))}
        {!full && (
          <label className="grid aspect-square cursor-pointer place-content-center justify-items-center gap-1 rounded-2xl border-2 border-dashed border-edge p-2 text-center font-medium text-plum transition hover:bg-mist has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-plum">
            <span aria-hidden="true" className="text-4xl leading-none">
              +
            </span>
            {reading ? "Reading…" : "Add photos"}
            <input
              type="file"
              accept="image/*"
              multiple
              disabled={reading}
              aria-describedby={`${id}-error`}
              onChange={(event) => {
                const files = [...(event.target.files ?? [])];
                // So that the same file can be chosen again after it is removed.
                event.target.value = "";
                void add(files);
              }}
              className="sr-only"
            />
          </label>
        )}
      </div>
      <p id={`${id}-error`} role="status" className="mt-2 font-medium text-alarm empty:hidden">
        {message}
      </p>
    </div>
  );
}
