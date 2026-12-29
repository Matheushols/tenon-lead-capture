export type NoticeContent = { text: string; failed?: boolean };

/** The result of the last action. It stays in view, however long the table is. */
export function Notice({ notice }: { notice: NoticeContent | undefined }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 flex justify-center p-4">
      <p
        // Always on the page: a screen reader only announces changes to what it already knows.
        role="status"
        className={`pointer-events-auto max-w-xl rounded-2xl px-6 py-3.5 text-lg text-white shadow-lg wrap-anywhere empty:hidden ${
          notice?.failed ? "bg-alarm" : "bg-ink"
        }`}
      >
        {notice?.text}
      </p>
    </div>
  );
}
