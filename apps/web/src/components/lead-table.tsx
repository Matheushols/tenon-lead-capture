import type { Lead, LeadStatus } from "@tenon/contracts";
import { StatusLabel } from "./status-label";

const nextStep = {
  new: { label: "Mark as contacted", status: "contacted" },
  contacted: { label: "Mark as new", status: "new" },
  quoted: { label: "Mark as new", status: "new" },
  in_workshop: { label: "Mark as new", status: "new" },
  finished: { label: "Mark as new", status: "new" },
  declined: { label: "Mark as new", status: "new" },
} as const;

const empty: Partial<Record<LeadStatus | "all", { title: string; text: string }>> = {
  all: {
    title: "No enquiries yet",
    text: "They appear here as soon as someone sends the form.",
  },
  new: { title: "Nothing is waiting", text: "Every enquiry has been answered." },
  contacted: {
    title: "No one contacted yet",
    text: "Enquiries move here when you mark them as contacted.",
  },
};

const date = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" });

type Props = {
  leads: Lead[];
  filter: LeadStatus | undefined;
  /** The enquiry with an action in progress. */
  busyId: string | undefined;
  onChange: (lead: Lead, status: LeadStatus) => void;
  onDelete: (lead: Lead) => void;
};

const action =
  "rounded-sm border border-edge bg-white px-3 py-2 font-medium whitespace-nowrap hover:border-ink aria-disabled:cursor-progress aria-disabled:text-muted";

export function LeadTable({ leads, filter, busyId, onChange, onDelete }: Props) {
  if (leads.length === 0) {
    return (
      <div className="border-y border-line py-16 text-center">
        <p className="text-xl font-medium">{empty[filter ?? "all"]?.title}</p>
        <p className="mt-2 text-muted">{empty[filter ?? "all"]?.text}</p>
      </div>
    );
  }

  // Below the large size each row is drawn as a card. Changing how a table is displayed hides its
  // structure from screen readers, so the roles say again what each part is.
  return (
    <table role="table" className="block w-full text-left lg:table">
      <thead
        role="rowgroup"
        className="sr-only border-b-2 border-ink lg:not-sr-only lg:table-header-group"
      >
        <tr role="row" className="*:pr-6 *:pb-3 *:font-medium">
          <th role="columnheader" scope="col">
            From
          </th>
          <th role="columnheader" scope="col">
            Message
          </th>
          <th role="columnheader" scope="col">
            Received
          </th>
          <th role="columnheader" scope="col">
            Status
          </th>
          <th role="columnheader" scope="col">
            Actions
          </th>
        </tr>
      </thead>
      <tbody role="rowgroup" className="block space-y-4 lg:table-row-group">
        {leads.map((lead) => (
          <tr
            role="row"
            key={lead.id}
            id={`enquiry-${lead.id}`}
            tabIndex={-1}
            className="block space-y-4 rounded-sm border border-line bg-white p-5 align-top lg:table-row lg:rounded-none lg:border-0 lg:border-b lg:bg-transparent lg:*:py-5 lg:*:pr-6"
          >
            <td role="cell" className="block lg:table-cell lg:max-w-60">
              <p className="text-lg font-medium wrap-anywhere">{lead.name}</p>
              <a href={`mailto:${lead.email}`} className="wrap-anywhere text-paint underline">
                {lead.email}
              </a>
            </td>
            <td
              role="cell"
              className="block max-w-lg lg:table-cell leading-relaxed wrap-anywhere whitespace-pre-line"
            >
              {lead.message}
            </td>
            <td role="cell" className="block whitespace-nowrap lg:table-cell">
              <time dateTime={lead.createdAt}>{date.format(new Date(lead.createdAt))}</time>
            </td>
            <td role="cell" className="block lg:table-cell">
              <StatusLabel status={lead.status} />
            </td>
            <td role="cell" className="block lg:table-cell">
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
