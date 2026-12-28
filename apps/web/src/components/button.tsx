import type { ComponentProps } from "react";

type Props = ComponentProps<"button"> & { busy?: boolean };

/** While busy it ignores clicks, but keeps the focus, which a disabled button would lose. */
export function Button({ busy = false, className = "", onClick, ...props }: Props) {
  return (
    <button
      {...props}
      aria-disabled={busy || undefined}
      onClick={(event) => {
        if (busy) event.preventDefault();
        else onClick?.(event);
      }}
      className={`rounded-sm bg-paint px-6 py-3 text-lg font-medium text-white hover:bg-paint-deep aria-disabled:cursor-progress aria-disabled:bg-muted ${className}`}
    />
  );
}
