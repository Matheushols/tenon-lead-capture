import { useId } from "react";

type Props = {
  label: string;
  name: string;
  hint?: string;
  type?: "text" | "email" | "password";
  autoComplete?: string;
  errors?: string[];
  /** With a number of rows, the field accepts several lines. */
  rows?: number;
};

export function Field({ label, hint, type = "text", rows, errors = [], ...props }: Props) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const invalid = errors.length > 0;
  const control = {
    ...props,
    id,
    "aria-invalid": invalid || undefined,
    "aria-describedby": [invalid && errorId, hint && hintId].filter(Boolean).join(" ") || undefined,
    className:
      "mt-2 block w-full rounded-xl border border-edge bg-white px-4 py-3.5 text-lg outline-offset-2 aria-invalid:border-2 aria-invalid:border-alarm",
  };

  return (
    <div>
      <label htmlFor={id} className="text-lg font-semibold">
        {label}
      </label>
      {hint && (
        <p id={hintId} className="text-muted">
          {hint}
        </p>
      )}
      {rows ? <textarea {...control} rows={rows} /> : <input {...control} type={type} />}
      {invalid && (
        <p id={errorId} className="mt-2 font-medium text-alarm">
          {errors.join(". ")}
        </p>
      )}
    </div>
  );
}
