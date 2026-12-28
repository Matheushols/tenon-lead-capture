import type { Lead, LeadStatus } from "@tenon/contracts";
import { StatusLabel } from "./status-label";

const nextStep = {
  new: { label: "Mark as contacted", status: "contacted" },
  contacted: { label: "Mark as new", status: "new" },
} as const;

const date = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" });

type Props = {
  leads: Lead[];
  /** The enquiry with an action in progress. */
  busyId: string | undefined;
  onChange: (lead: Lead, status: LeadStatus) => void;
  onDelete: (lead: Lead) => void;
};

const action =
  "rounded-sm border border-edge bg-white px-3 py-2 font-medium whitespace-nowrap hover:border-ink aria-disabled:cursor-progress aria-disabled:text-muted";

export function LeadTable({ leads, busyId, onChange, onDelete }: Props) {
  if (leads.length === 0) {
    return (
      <div className="border-y border-line py-16 text-center">
        <p className="text-xl font-medium">No enquiries yet</p>
        <p className="mt-2 text-muted">They appear here as soon as someone sends the form.</p>
      </div>
    );
  }

  return (
    <table className="w-full text-left">
      <thead className="border-b-2 border-ink">
        <tr className="*:pr-6 *:pb-3 *:font-medium">
          <th scope="col">From</th>
          <th scope="col">Message</th>
          <th scope="col">Received</th>
          <th scope="col">Status</th>
          <th scope="col">Actions</th>
        </tr>
      </thead>
      <tbody>
        {leads.map((lead) => (
          <tr key={lead.id} className="border-b border-line align-top *:py-5 *:pr-6">
            <td className="max-w-60">
              <p className="text-lg font-medium wrap-anywhere">{lead.name}</p>
              <a href={`mailto:${lead.email}`} className="wrap-anywhere text-paint underline">
                {lead.email}
              </a>
            </td>
            <td className="max-w-lg leading-relaxed wrap-anywhere whitespace-pre-line">
              {lead.message}
            </td>
            <td className="whitespace-nowrap">
              <time dateTime={lead.createdAt}>{date.format(new Date(lead.createdAt))}</time>
            </td>
            <td>
              <StatusLabel status={lead.status} />
            </td>
            <td>
              <div className="flex flex-wrap gap-2">
                <button
                  className={action}
                  aria-disabled={busyId === lead.id || undefined}
                  aria-label={`${nextStep[lead.status].label}, enquiry from ${lead.name}`}
                  onClick={() => onChange(lead, nextStep[lead.status].status)}
                >
                  {nextStep[lead.status].label}
                </button>
                <button
                  className={action}
                  aria-disabled={busyId === lead.id || undefined}
                  aria-label={`Delete enquiry from ${lead.name}`}
                  onClick={() => busyId !== lead.id && onDelete(lead)}
                >
                  Delete
                </button>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
