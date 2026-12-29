import type { LeadStatus } from "@tenon/contracts";

const options: { label: string; status: LeadStatus | undefined }[] = [
  { label: "All", status: undefined },
  { label: "New", status: "new" },
  { label: "Contacted", status: "contacted" },
];

type Props = {
  selected: LeadStatus | undefined;
  onSelect: (status: LeadStatus | undefined) => void;
};

export function StatusFilter({ selected, onSelect }: Props) {
  return (
    <div role="group" aria-label="Show enquiries" className="mt-6 flex gap-2">
      {options.map(({ label, status }) => (
        <button
          key={label}
          aria-pressed={status === selected}
          onClick={() => onSelect(status)}
          className="rounded-sm border border-edge px-4 py-2 font-medium hover:border-ink aria-pressed:border-paint aria-pressed:bg-paint aria-pressed:text-white"
        >
          {label}
        </button>
      ))}
    </div>
  );
}
