import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { WORKFLOW_KIND, WORKFLOW_STATUS } from "@/components/workflow/status";
import { formatDate } from "@/lib/format";
import type { WorkflowStatus, WorkflowType } from "@/lib/types";

export const metadata: Metadata = { title: "Overview" };

/** How many waiting runs are listed at the top before the reader is sent to the full list. */
const WAITING_SHOWN = 8;

const ACTIONS: Record<string, string> = {
  workflow_created: "Run created",
  workflow_launched: "Run started",
  workflow_resumed: "Run resumed",
  workflow_paused: "Paused for approval",
  workflow_suspended: "Paused for approval",
  workflow_awaiting_review: "Ready for review",
  workflow_error: "Run failed",
  file_uploaded: "File uploaded",
  step_started: "Step started",
  step_completed: "Step finished",
  step_failed: "Step failed",
  review_submitted: "Review recorded",
  approval_resolved: "Approval recorded",
  standing_rule_minted: "Standing rule created",
  action_proposed: "Approval requested",
  action_withheld: "Payment withheld",
  action_committed: "Approval recorded",
  action_executed: "Authorization recorded",
  action_verified: "Authorization checked",
  action_failed_verification: "Authorization check failed",
  investigation_created: "Question asked",
  investigation_completed: "Question answered",
};
const actionLabel = (action: string) => {
  const words = action.replaceAll("_", " ");
  return ACTIONS[action] ?? words.charAt(0).toUpperCase() + words.slice(1);
};
const eventTime = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "UTC",
});

interface WorkflowListRow {
  id: string;
  name: string;
  type: WorkflowType;
  status: WorkflowStatus;
  created_at: string;
}
interface FeedRow {
  id: number;
  actor_type: string;
  action: string;
  created_at: string;
  workflow: { name: string } | null;
}
export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const params = await searchParams;
  const q = (params.q ?? "").trim().slice(0, 100);
  const parsedPage = Number(params.page);
  const page =
    Number.isSafeInteger(parsedPage) && parsedPage > 0
      ? Math.min(parsedPage, 10000)
      : 1;
  const pageSize = 20;
  const db = await createClient();
  let query = db
    .from("workflows")
    .select("id,name,type,status,created_at", { count: "exact" })
    .neq("type", "investigation")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1);
  if (q) query = query.ilike("name", `%${q.replace(/[\\%_]/g, "\\$&")}%`);
  const [list, activity, review, running, approved] = await Promise.all([
    query,
    db
      .from("audit_log")
      .select("id,actor_type,action,created_at,workflow:workflows(name)")
      .order("created_at", { ascending: false })
      .limit(8),
    db
      .from("workflows")
      .select("id,name,type,status,created_at", { count: "exact" })
      .neq("type", "investigation")
      .in("status", ["awaiting_approval", "awaiting_review"])
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
      .limit(WAITING_SHOWN),
    db
      .from("workflows")
      .select("id", { count: "exact", head: true })
      .neq("type", "investigation")
      .eq("status", "running"),
    db
      .from("workflows")
      .select("id", { count: "exact", head: true })
      .neq("type", "investigation")
      .eq("status", "approved"),
  ]);
  if (
    list.error ||
    activity.error ||
    review.error ||
    running.error ||
    approved.error
  )
    throw new Error("Workspace data unavailable");
  const workflows = (list.data ?? []) as WorkflowListRow[];
  const feed = (activity.data ?? []) as unknown as FeedRow[];
  const total = list.count ?? 0;
  const waiting = (review.data ?? []) as WorkflowListRow[];
  const waitingCount = review.count ?? waiting.length;
  const isNew = !q && page === 1 && total === 0;
  const pageLink = (p: number) =>
    `/dashboard?${new URLSearchParams({ ...(q ? { q } : {}), page: String(p) })}`;
  return (
    <div className="page-container">
      <header className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <h1 className="page-title">Overview</h1>
          {!isNew && (
            <p className="page-description">
              {running.count ?? 0} running, {approved.count ?? 0} approved.
            </p>
          )}
        </div>
        <Link
          href="/workflows/new"
          className={buttonStyles({ variant: "accent" })}
        >
          New workflow
        </Link>
      </header>

      {isNew ? (
        <section className="mt-10 max-w-2xl">
          <h2 className="section-title">Start with two files</h2>
          <p className="page-description">
            Pick the job, upload the exports it needs, and FinFlow prepares the
            result for you to review. Nothing is final until someone approves it.
          </p>
          <StartLinks />
        </section>
      ) : (
        <>
          <section className="mt-10">
            <h2 className="section-title">
              {waitingCount
                ? `${waitingCount} waiting for a decision`
                : "Nothing is waiting for a decision"}
            </h2>
            {waitingCount > 0 && (
              <ul className="mt-4 divide-y divide-border border-t-2 border-foreground">
                {waiting.map((w) => (
                  <li key={w.id}>
                    <Link
                      href={`/workflows/${w.id}`}
                      className="grid items-center gap-x-6 gap-y-1.5 px-3 py-3.5 hover:bg-card-hover lg:grid-cols-[minmax(0,1fr)_150px_170px]"
                    >
                      <span className="text-[17px] font-semibold">
                        {w.name}
                      </span>
                      <span className="text-[15px] text-muted">
                        {WORKFLOW_KIND[w.type]?.name ?? w.type}
                      </span>
                      <span className="lg:text-right">
                        <Badge variant={WORKFLOW_STATUS[w.status].variant}>
                          {WORKFLOW_STATUS[w.status].label}
                        </Badge>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {waitingCount > waiting.length && (
              <p className="mt-3 px-3 text-[15px] text-muted">
                These are the {waiting.length} oldest. The rest are in the list
                below.
              </p>
            )}
          </section>

          <section className="mt-14">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
              <h2 className="section-title">
                {q ? `${total} matching “${q}”` : `All workflows (${total})`}
              </h2>
              <form
                action="/dashboard"
                role="search"
                className="flex w-full gap-2 sm:w-auto"
              >
                <input
                  type="search"
                  aria-label="Search workflows by name"
                  name="q"
                  defaultValue={q}
                  placeholder="Workflow name"
                  className="field-control sm:w-56"
                />
                <button
                  type="submit"
                  aria-label="Search workflows"
                  className={buttonStyles({ variant: "outline", size: "icon", className: "shrink-0" })}
                >
                  <Search size={18} aria-hidden="true" />
                </button>
              </form>
            </div>
            {workflows.length ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead className="hidden sm:table-cell">Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="hidden text-right lg:table-cell">
                      Created
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {workflows.map((w) => (
                    <TableRow key={w.id}>
                      <TableCell className="py-0 sm:min-w-48">
                        <Link
                          href={`/workflows/${w.id}`}
                          className="flex min-h-11 items-center py-2 text-[15px] font-semibold hover:text-accent hover:underline"
                        >
                          {w.name}
                        </Link>
                      </TableCell>
                      <TableCell className="hidden align-middle text-muted sm:table-cell">
                        {WORKFLOW_KIND[w.type]?.name ?? w.type}
                      </TableCell>
                      <TableCell className="align-middle">
                        <Badge variant={WORKFLOW_STATUS[w.status].variant}>
                          {WORKFLOW_STATUS[w.status].label}
                        </Badge>
                      </TableCell>
                      <TableCell className="num hidden align-middle text-muted lg:table-cell">
                        {formatDate(w.created_at)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="border-t-2 border-foreground px-3 py-6 text-[15px]">
                {q
                  ? "No workflow has that in its name. "
                  : "There is nothing on this page. "}
                <Link className="text-link inline-flex min-h-11 items-center" href="/dashboard">
                  Show all workflows
                </Link>
              </p>
            )}
            {(total > pageSize || page > 1) && (
              <nav
                aria-label="Workflow pages"
                className="mt-3 flex min-h-11 items-center justify-between px-3 text-[15px] text-muted"
              >
                <span>
                  Page {page} of {Math.max(1, Math.ceil(total / pageSize))}
                </span>
                <div className="flex gap-2">
                  {page > 1 && (
                    <Link
                      href={pageLink(page - 1)}
                      className="text-link inline-flex min-h-11 items-center px-2"
                    >
                      Previous
                    </Link>
                  )}
                  {page * pageSize < total && (
                    <Link
                      href={pageLink(page + 1)}
                      className="text-link inline-flex min-h-11 items-center px-2"
                    >
                      Next
                    </Link>
                  )}
                </div>
              </nav>
            )}
          </section>
        </>
      )}

      {feed.length > 0 && (
        <section className="mt-14">
          <h2 className="section-title mb-4">Recent activity</h2>
          <ol className="text-[15px]">
            {feed.map((r) => (
              <li
                key={r.id}
                className="grid gap-x-6 px-3 py-2 lg:grid-cols-[130px_190px_minmax(0,1fr)_110px]"
              >
                <time
                  dateTime={r.created_at}
                  className="figure text-[14px] text-muted"
                >
                  {eventTime.format(new Date(r.created_at))}
                </time>
                <span>{actionLabel(r.action)}</span>
                <span className="min-w-0 text-muted">{r.workflow?.name}</span>
                <span className="text-muted lg:text-right">
                  {r.actor_type === "agent"
                    ? "Agent"
                    : r.actor_type === "human"
                      ? "Team member"
                      : "System"}
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-2 px-3 text-[13px] text-muted">Times are in UTC.</p>
        </section>
      )}
    </div>
  );
}

function StartLinks() {
  return (
    <ul className="mt-6 divide-y divide-border border-y border-border">
      {Object.entries(WORKFLOW_KIND).map(([type, kind]) => (
        <li key={type}>
          <Link
            href={`/workflows/new?type=${type}`}
            className="block px-3 py-4 hover:bg-card-hover"
          >
            <span className="text-[17px] font-semibold text-accent underline underline-offset-4">
              {kind.name}
            </span>
            <span className="mt-1 block text-[15px] text-muted">
              {kind.description} Upload: {kind.files}.
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
