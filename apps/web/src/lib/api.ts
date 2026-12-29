import type { LeadSubmission, Lead, LeadList, LeadStatus, Problem } from "@tenon/contracts";

/** A request that did not succeed. The message can be shown on the screen. */
export class ApiError extends Error {
  /** Zero when there was no answer at all. */
  readonly status: number;
  readonly errors: Record<string, string[]>;
  /** When someone else changed the enquiry first, how it is now. */
  readonly current: Lead | undefined;

  constructor(status: number, message: string, problem?: Problem) {
    super(message);
    this.status = status;
    this.errors = problem?.errors ?? {};
    this.current = problem?.current;
  }
}

export function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : "Something went wrong. Please try again.";
}

type Options = { body?: unknown; headers?: Record<string, string> };

async function send(method: string, path: string, options: Options = {}): Promise<Response> {
  const { body, headers } = options;
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: { ...(body !== undefined && { "Content-Type": "application/json" }), ...headers },
      signal: AbortSignal.timeout(20_000),
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
  } catch {
    throw new ApiError(0, "We could not reach the studio. Check your connection and try again.");
  }
  if (response.ok) return response;

  const problem = await readProblem(response);
  throw new ApiError(
    response.status,
    problem ? `${problem.title}.` : "Something went wrong on our side. Please try again.",
    problem,
  );
}

/** When the API is down, the answer comes from the forwarding and is not a problem document. */
async function readProblem(response: Response): Promise<Problem | undefined> {
  if (!response.headers.get("content-type")?.includes("application/problem+json")) return undefined;
  return (await response.json().catch(() => undefined)) as Problem | undefined;
}

export async function sendEnquiry(lead: LeadSubmission, key: string): Promise<void> {
  await send("POST", "/leads", { body: lead, headers: { "Idempotency-Key": key } });
}

export async function signIn(password: string): Promise<void> {
  await send("POST", "/session", { body: { password } });
}

export async function signOut(): Promise<void> {
  await send("DELETE", "/session");
}

export async function listEnquiries(status?: LeadStatus, cursor?: string): Promise<LeadList> {
  const query = new URLSearchParams({ ...(status && { status }), ...(cursor && { cursor }) });
  return (await (await send("GET", `/leads?${query}`)).json()) as LeadList;
}

export async function changeStatus({ id, version }: Lead, status: LeadStatus): Promise<Lead> {
  const response = await send("PATCH", `/leads/${id}`, {
    body: { status },
    headers: { "If-Match": `"${version}"` },
  });
  return (await response.json()) as Lead;
}

export async function deleteEnquiry({ id }: Lead): Promise<void> {
  await send("DELETE", `/leads/${id}`);
}
