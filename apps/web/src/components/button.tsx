import type { ComponentProps } from "react";

const looks = {
  strong: "bg-plum text-white hover:bg-plum-deep",
  bright: "bg-marigold text-ink hover:bg-[#ffc751]",
  quiet: "border border-edge bg-white text-ink hover:border-ink",
  danger: "bg-alarm text-white hover:brightness-90",
};

export const buttonStyle = (look: keyof typeof looks = "strong") =>
  `inline-flex items-center justify-center rounded-full px-6 py-3 text-lg font-semibold transition active:scale-[0.98] aria-disabled:cursor-progress aria-disabled:opacity-60 ${looks[look]}`;

type Props = ComponentProps<"button"> & { busy?: boolean; look?: keyof typeof looks };

/** While busy it ignores clicks, but keeps the focus, which a disabled button would lose. */
export function Button({ busy = false, look, className = "", onClick, ...props }: Props) {
  return (
    <button
      {...props}
      aria-disabled={busy || undefined}
      onClick={(event) => {
        if (busy) event.preventDefault();
        else onClick?.(event);
      }}
      className={`${buttonStyle(look)} ${className}`}
    />
  );
}
