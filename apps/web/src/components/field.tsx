import { useId } from "react";

type Props = {
  label: string;
  name: string;
  hint?: string;
  type?: "text" | "email" | "password";
  autoComplete?: string;
  /** With a number of rows, the field accepts several lines. */
  rows?: number;
};

export function Field({ label, hint, type = "text", rows, ...props }: Props) {
  const id = useId();
  const hintId = `${id}-hint`;
  const control = {
    ...props,
    id,
    "aria-describedby": hint ? hintId : undefined,
    className:
      "mt-2 block w-full rounded-sm border border-edge bg-white px-4 py-3 text-lg outline-offset-2",
  };

  return (
    <div>
      <label htmlFor={id} className="text-lg font-medium">
        {label}
      </label>
      {hint && (
        <p id={hintId} className="text-muted">
          {hint}
        </p>
      )}
      {rows ? <textarea {...control} rows={rows} /> : <input {...control} type={type} />}
    </div>
  );
}
