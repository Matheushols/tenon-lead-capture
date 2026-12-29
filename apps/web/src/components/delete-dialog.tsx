import type { Lead } from "@tenon/contracts";
import { useEffect, useRef } from "react";

type Props = { lead: Lead; onCancel: () => void; onConfirm: () => void };

const button = "rounded-full border px-6 py-3 text-lg font-medium";

export function DeleteDialog({ lead, onCancel, onConfirm }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);

  // showModal keeps the keyboard inside, closes with Escape and gives the focus back.
  useEffect(() => dialog.current?.showModal(), []);

  return (
    <dialog
      ref={dialog}
      onClose={onCancel}
      aria-labelledby="delete-title"
      aria-describedby="delete-text"
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-[2rem] bg-white p-8 text-ink backdrop:bg-ink/60"
    >
      <h2 id="delete-title" className="text-2xl font-semibold tracking-tight wrap-anywhere">
        Delete the enquiry from {lead.name}?
      </h2>
      <p id="delete-text" className="mt-3 text-lg text-muted">
        The name, email, message and photos are removed for good.
      </p>
      <div className="mt-7 flex flex-wrap gap-3">
        <button
          autoFocus
          onClick={() => dialog.current?.close()}
          className={`${button} border-edge hover:border-ink`}
        >
          Keep enquiry
        </button>
        <button
          onClick={onConfirm}
          className={`${button} border-alarm bg-alarm text-white hover:brightness-90`}
        >
          Delete enquiry
        </button>
      </div>
    </dialog>
  );
}
