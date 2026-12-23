"use client";

/**
 * ApprovalPanel (Plan 3 §6) — the per-action authorization surface.
 *
 * This is what replaces the single end-of-run approve/reject for consequential work: one
 * row per action, each showing what would happen (action type + target + amount), *why*
 * a human is being asked (the engine's reason — no rule covers it, or a rule does but the
 * org's auto-approve ceiling is lower), and what authorizing it is bound to. A denied row
 * has no approve control at all: structural ceilings are not overridable in-band (D-A4).
 *
 * Approving can optionally mint a tiered grant (D-A6/D-A7) — once / this run / standing —
 * pre-bound to that action's counterparty and amount, which is how an org gets from
 * "approve every payment by hand" to "auto-approve this vendor under $X, always ask for
 * new payees" without ever granting an unbounded permission.
 */

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  paymentReviewEvidence,
  approvalScopeTotal,
} from "@/lib/approvals/review-evidence";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { formatCents, formatDateTime } from "@/lib/format";
import { RISK_CLASS_SPECS } from "@/lib/approvals/risk";
import { actionTypeLabel } from "@/lib/approvals/action-types";
import type {
  ActionRequestRow,
  ActionStatus,
  RuleScope,
  WorkflowRow,
  StepRow,
} from "@/lib/types";

interface ApprovalPanelProps {
  workflow: WorkflowRow;
  actions: ActionRequestRow[];
  onDecided: () => void;
  canReview?: boolean;
  steps?: StepRow[];
}

const STATUS_META: Record<
  ActionStatus,
  { label: string; variant: "accent" | "waiting" | "error" }
> = {
  pending: { label: "Waiting for approval", variant: "waiting" },
  auto_approved: { label: "Approved by rule", variant: "accent" },
  approved: { label: "Approved", variant: "accent" },
  rejected: { label: "Rejected", variant: "error" },
  denied: { label: "Not allowed", variant: "error" },
};

const SCOPE_LABEL: Record<RuleScope, string> = {
  once: "This payment only",
  run: "The rest of this run",
  standing: "Every time, until you revoke it",
};

function amount(cents: number | null): string {
  return cents === null ? "No amount" : formatCents(cents);
}

/* -------------------------------------------------------------------------- */
/* Grant form — the tiered, target-bound part (D-A6).                          */
/* -------------------------------------------------------------------------- */

interface GrantDraft {
  scope: RuleScope;
  counterparty: string;
  maxAmountDollars: string;
  note: string;
}

function GrantForm({
  action,
  draft,
  setDraft,
}: {
  action: ActionRequestRow;
  draft: GrantDraft;
  setDraft: (d: GrantDraft) => void;
}) {
  return (
    <div className="mt-2 max-w-3xl space-y-4 rounded-md bg-card-hover p-4">
      <p className="max-w-[64ch] text-[15px] leading-6">
        Approving with a rule also authorizes later requests like this one
        ({actionTypeLabel(action.action_type).toLowerCase()}) without asking.
        A standing rule needs a counterparty, an amount limit, or both.
      </p>

      <div className="grid gap-3 sm:grid-cols-3">
        <label className="flex flex-col gap-1.5 text-[14px] font-semibold">
          Applies to
          <select
            value={draft.scope}
            onChange={(e) =>
              setDraft({ ...draft, scope: e.target.value as RuleScope })
            }
            className="field-control font-normal"
          >
            {(["once", "run", "standing"] as RuleScope[]).map((s) => (
              <option key={s} value={s}>
                {SCOPE_LABEL[s]}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1.5 text-[14px] font-semibold">
          Counterparty, exact name
          <input
            value={draft.counterparty}
            onChange={(e) =>
              setDraft({ ...draft, counterparty: e.target.value })
            }
            placeholder="Any"
            className="field-control font-normal"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-[14px] font-semibold">
          Up to and including ($)
          <input
            value={draft.maxAmountDollars}
            onChange={(e) =>
              setDraft({ ...draft, maxAmountDollars: e.target.value })
            }
            inputMode="decimal"
            placeholder="No limit"
            className="field-control font-normal"
          />
        </label>
      </div>

      <input
        aria-label="Rule reason"
        value={draft.note}
        onChange={(e) => setDraft({ ...draft, note: e.target.value })}
        placeholder="Reason for the rule, recorded with your name"
        className="field-control"
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */

export default function ApprovalPanel({
  workflow,
  actions,
  onDecided,
  steps = [],
  canReview = false,
}: ApprovalPanelProps) {
  const [bulkDecision, setBulkDecision] = React.useState<
    "approve" | "reject" | null
  >(null);
  const [visibleCount, setVisibleCount] = React.useState(5);
  const [busy, setBusy] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [comment, setComment] = React.useState("");
  const [grantFor, setGrantFor] = React.useState<string | null>(null);
  const [draft, setDraft] = React.useState<GrantDraft>({
    scope: "standing",
    counterparty: "",
    maxAmountDollars: "",
    note: "",
  });

  const pending = actions.filter((a) => a.status === "pending");
  const resolved = actions.filter((a) => a.status !== "pending");
  const scopeTotal = approvalScopeTotal(pending);
  const evidenceReady = (a: ActionRequestRow) =>
    a.action_type !== "approve_invoice_payment" ||
    paymentReviewEvidence(a, steps).ready;
  const bulkReady = pending.every(evidenceReady) && scopeTotal !== null;
  if (actions.length === 0) return null;

  async function decide(
    actionIds: string[],
    decision: "approve" | "reject",
    withGrant: ActionRequestRow | null,
  ) {
    if (busy || !canReview) return;
    if (
      decision === "approve" &&
      pending.some((a) => actionIds.includes(a.id) && !evidenceReady(a))
    ) {
      setError(
        "Source evidence is incomplete. Review the analysis or rerun this workflow before authorizing.",
      );
      return;
    }
    setError(null);
    setNotice(null);
    setBusy(actionIds.join(","));
    try {
      const body: Record<string, unknown> = {
        actionIds,
        decision,
        comment: comment.trim() || undefined,
      };
      if (withGrant) {
        const dollars = draft.maxAmountDollars.trim().replace(/[$,]/g, "");
        const cents =
          dollars.length > 0 ? Math.round(Number(dollars) * 100) : null;
        if (cents !== null && (!Number.isFinite(cents) || cents <= 0)) {
          throw new Error(
            "Enter a positive amount cap, or leave it blank for no cap.",
          );
        }
        body.grant = {
          scope: draft.scope,
          counterparty: draft.counterparty.trim() || null,
          max_amount_cents: cents,
          target_id: draft.scope === "once" ? withGrant.target_id : null,
          note: draft.note.trim() || null,
        };
      }

      const res = await fetch(`/api/workflows/${workflow.id}/approvals`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = (await res.json().catch(() => null)) as {
        error?: string;
        resolved?: string[];
        alreadyResolved?: string[];
        notOverridable?: string[];
        pendingRemaining?: number;
        resumed?: boolean;
        rule?: { scope: string; binding: string } | null;
      } | null;
      if (!res.ok)
        throw new Error(payload?.error ?? `Request failed (${res.status})`);

      const notices: string[] = [];
      if (payload?.rule)
        notices.push(
          `Rule created: ${payload.rule.binding}.`,
        );
      if (payload?.alreadyResolved?.length) {
        notices.push(
          `${payload.alreadyResolved.length} ${payload.alreadyResolved.length === 1 ? "was" : "were"} already decided by someone else.`,
        );
      }
      if (payload?.resumed)
        notices.push("Everything is decided, so the run has resumed.");
      setNotice(notices.join(" ") || null);
      setComment("");
      setBulkDecision(null);
      setGrantFor(null);
      onDecided();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to submit decision");
    } finally {
      setBusy(null);
    }
  }

  const isPayment = (a: ActionRequestRow) =>
    a.action_type === "approve_invoice_payment";
  const noun = (n: number) =>
    pending.every(isPayment)
      ? n === 1
        ? "payment"
        : "payments"
      : n === 1
        ? "action"
        : "actions";
  const authorizedCount = resolved.filter(
    (a) => a.status === "auto_approved" || a.status === "approved",
  ).length;
  const withheldCount = resolved.length - authorizedCount;

  return (
    <section className="space-y-10">
      {error && (
        <p role="alert" className="text-[15px] font-semibold text-error">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="text-[15px] font-semibold text-accent">
          {notice}
        </p>
      )}

      {pending.length > 0 && (
        <div>
          <h2 className="section-title">
            {pending.length} {noun(pending.length)} to approve
            {scopeTotal === null ? (
              ", total unavailable"
            ) : (
              <>
                , <span className="figure">{amount(scopeTotal)}</span> in total
              </>
            )}
          </h2>
          <p className="page-description">
            Nothing here goes ahead until it has a decision. Approving an
            invoice records your authorization. It does not send a payment. Your
            organization&apos;s limits have already been applied and cannot be
            changed here.
          </p>
          {!canReview && (
            <p className="mt-3 text-[16px] font-semibold">
              A reviewer or administrator has to decide these.
            </p>
          )}
          <div className="mt-6 divide-y divide-border border-t-2 border-foreground">
            {pending.slice(0, visibleCount).map((a) => {
              const evidence =
                a.action_type === "approve_invoice_payment"
                  ? paymentReviewEvidence(a, steps)
                  : null;
              const spec = RISK_CLASS_SPECS[a.risk_class];
              const rowBusy = busy?.includes(a.id) ?? false;
              return (
                <article key={a.id} className="py-6">
                  <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-3">
                    <div className="min-w-0 max-w-[64ch] flex-1 basis-72">
                      <h3 className="text-[19px] font-semibold leading-6">
                        {a.counterparty ?? "No counterparty"}
                        {!isPayment(a) && (
                          <span
                            className="font-normal text-muted"
                            title={spec.description}
                          >
                            , {actionTypeLabel(a.action_type)} ({spec.label})
                          </span>
                        )}
                      </h3>
                      <p className="mt-1 text-[15px] leading-6 text-muted">
                        {a.summary}
                      </p>
                      {a.decision_reason && (
                        <p className="mt-1 text-[15px] leading-6 text-muted">
                          {a.decision_reason}
                        </p>
                      )}
                    </div>
                    <p className="figure text-[21px] font-bold leading-6">
                      {amount(a.amount_cents)}
                    </p>
                  </div>

                  {evidence && (
                    <div className="mt-4">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Source record</TableHead>
                            <TableHead className="hidden sm:table-cell">
                              For
                            </TableHead>
                            <TableHead className="text-right">Amount</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {(
                            [
                              [
                                "Invoice",
                                evidence.invoice?.invoiceNumber ??
                                  a.payload?.invoiceNumber,
                                evidence.invoice,
                              ],
                              [
                                "Purchase order",
                                evidence.po?.poNumber ?? a.payload?.poId,
                                evidence.po,
                              ],
                            ] as const
                          ).map(([kind, ref, record]) => (
                            <TableRow key={kind}>
                              <TableCell>
                                {kind}{" "}
                                <span className="figure">
                                  {String(ref ?? "unknown")}
                                </span>
                                <span className="mt-0.5 block text-muted sm:hidden">
                                  {String(
                                    record?.lineItem ??
                                      "Source record unavailable",
                                  )}
                                </span>
                              </TableCell>
                              <TableCell className="hidden sm:table-cell">
                                {String(
                                  record?.lineItem ??
                                    "Source record unavailable",
                                )}
                              </TableCell>
                              <TableCell className="num">
                                {Number.isSafeInteger(record?.amountCents)
                                  ? amount(record!.amountCents as number)
                                  : "Unavailable"}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                      <dl className="mt-3 grid gap-x-8 gap-y-1 px-3 text-[14px] leading-6 sm:grid-cols-2">
                        {[
                          [
                            "Matched on",
                            String(
                              evidence.match?.matchReason ?? "Not recorded",
                            ),
                          ],
                          [
                            "Confidence",
                            String(evidence.match?.confidence ?? "Unknown"),
                          ],
                          [
                            "Order approved by",
                            String(evidence.po?.approvedBy || "Not recorded"),
                          ],
                          [
                            "Flags",
                            evidence.flags.length
                              ? evidence.flags
                                  .map((f) =>
                                    String(f.category).replaceAll("_", " "),
                                  )
                                  .join(", ")
                              : "None",
                          ],
                        ].map(([label, value]) => (
                          <div key={label} className="flex gap-2">
                            <dt className="shrink-0 text-muted">{label}:</dt>
                            <dd className="min-w-0">{value}</dd>
                          </div>
                        ))}
                      </dl>
                      <details className="px-3">
                        <summary className="flex min-h-11 items-center text-[14px] text-accent underline underline-offset-4">
                          Where these figures came from
                        </summary>
                        <ul className="space-y-1 pb-2 text-[14px] leading-6 text-muted [overflow-wrap:anywhere]">
                          {evidence.sources.map((source, i) => (
                            <li key={i}>
                              {source.file}: {source.note}
                            </li>
                          ))}
                        </ul>
                      </details>
                      {!evidence.ready && (
                        <p className="max-w-[68ch] px-3 pb-2 text-[15px] font-semibold leading-6 text-error">
                          You cannot approve this one. Its source evidence is
                          incomplete, inconsistent or has open flags. Check the
                          source files, then run them through a new workflow.
                        </p>
                      )}
                    </div>
                  )}
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <Button
                      variant="accent"
                      disabled={
                        busy !== null || !canReview || !evidenceReady(a)
                      }
                      onClick={() =>
                        decide([a.id], "approve", grantFor === a.id ? a : null)
                      }
                    >
                      {rowBusy
                        ? "Recording…"
                        : grantFor === a.id
                          ? "Approve with this rule"
                          : "Approve"}
                      <span className="sr-only">
                        {" "}
                        {a.counterparty ?? a.target_id}
                      </span>
                    </Button>
                    <Button
                      variant="destructive"
                      disabled={busy !== null || !canReview}
                      onClick={() => decide([a.id], "reject", null)}
                    >
                      Reject
                      <span className="sr-only">
                        {" "}
                        {a.counterparty ?? a.target_id}
                      </span>
                    </Button>
                  <button
                    type="button"
                    onClick={() => {
                      if (grantFor === a.id) {
                        setGrantFor(null);
                        return;
                      }
                      setGrantFor(a.id);
                      setDraft({
                        scope: "standing",
                        counterparty: a.counterparty ?? "",
                        maxAmountDollars:
                          a.amount_cents === null
                            ? ""
                            : (a.amount_cents / 100).toFixed(2),
                        note: "",
                      });
                    }}
                    disabled={!canReview || busy !== null}
                    aria-expanded={grantFor === a.id}
                    className="inline-flex min-h-11 items-center gap-1 px-2 text-[15px] text-accent underline underline-offset-4 disabled:text-muted disabled:no-underline"
                  >
                    <ChevronDown
                      aria-hidden="true"
                      className={`h-4 w-4 transition-transform ${grantFor === a.id ? "rotate-180" : ""}`}
                    />
                    {grantFor === a.id
                      ? "Leave out the rule"
                      : "Add a rule for next time"}
                  </button>
                  </div>

                  {grantFor === a.id && (
                    <GrantForm action={a} draft={draft} setDraft={setDraft} />
                  )}
                </article>
              );
            })}
          </div>

          {visibleCount < pending.length && (
            <Button
              variant="outline"
              className="mt-4"
              onClick={() => setVisibleCount((n) => n + 5)}
            >
              Show {Math.min(5, pending.length - visibleCount)} more
            </Button>
          )}
          <div className="mt-8 rounded-lg bg-card-hover p-5 sm:p-7">
            <label
              htmlFor="authorization-comment"
              className="mb-1.5 block text-[15px] font-semibold"
            >
              Note (optional)
            </label>
            <Textarea
              id="authorization-comment"
              aria-label="Authorization comment"
              maxLength={5000}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Recorded with the next decision you make on this page"
              className="max-w-3xl"
            />
            {pending.length > 1 && (
              <div className="mt-4 flex flex-wrap gap-3">
                <Button
                  variant="accent"
                  disabled={busy !== null || !canReview}
                  onClick={() => setBulkDecision("approve")}
                >
                  Approve all {pending.length}…
                </Button>
                <Button
                  variant="outline"
                  disabled={busy !== null || !canReview}
                  onClick={() => setBulkDecision("reject")}
                >
                  Reject all {pending.length}…
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {resolved.length > 0 && (
        <div>
          <h2 className="section-title mb-3">
            {authorizedCount} authorized, {withheldCount} withheld
          </h2>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Counterparty</TableHead>
                <TableHead>Record</TableHead>
                <TableHead>Decision</TableHead>
                <TableHead>When</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {resolved.map((a) => {
                const meta = STATUS_META[a.status];
                const basis =
                  a.decision_source === "standing_rule"
                    ? "Standing rule"
                    : a.decision_source === "human"
                      ? "Decided by a reviewer"
                      : a.decision_source === "ceiling"
                        ? "Over your organization's limit"
                        : a.decision_source === "policy"
                          ? "Blocked by your approval controls"
                          : "";
                return (
                  <TableRow key={a.id}>
                    <TableCell className="min-w-36">
                      {a.counterparty ?? "Not named"}
                    </TableCell>
                    <TableCell className="ref">{a.target_id}</TableCell>
                    <TableCell className="min-w-44">
                      <Badge variant={meta.variant}>{meta.label}</Badge>
                      <span className="block text-[13px] text-muted">
                        {basis}
                        {a.committed_at ? ", recorded" : ""}
                      </span>
                    </TableCell>
                    <TableCell className="ref text-muted">
                      {a.decided_at ? formatDateTime(a.decided_at) : ""}
                    </TableCell>
                    <TableCell className="num">
                      {amount(a.amount_cents)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
      <Dialog
        open={bulkDecision !== null}
        onOpenChange={(open) => {
          if (!open && !busy) setBulkDecision(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {bulkDecision === "approve"
                ? `Approve all ${pending.length}?`
                : `Reject all ${pending.length}?`}
            </DialogTitle>
            <DialogDescription>
              This covers everything listed here, including any you have not
              scrolled to. Authorizing an invoice does not send a payment.
            </DialogDescription>
          </DialogHeader>
          <ul className="figure mt-5 max-h-64 space-y-1.5 overflow-y-auto border-t-2 border-foreground py-3 text-[14px]">
            {pending.map((a) => (
              <li key={a.id} className="flex justify-between gap-4">
                <span className="min-w-0">
                  {String(a.payload?.invoiceNumber ?? a.target_id)}{" "}
                  {a.counterparty ?? a.summary}
                </span>
                <span className="shrink-0">{amount(a.amount_cents)}</span>
              </li>
            ))}
          </ul>
          <p className="figure flex justify-between gap-4 border-t-2 border-foreground pt-2 font-bold">
            <span>
              {pending.length} {noun(pending.length)}
            </span>
            <span>
              {scopeTotal === null ? "Total unavailable" : amount(scopeTotal)}
            </span>
          </p>
          {bulkDecision === "approve" && !bulkReady && (
            <p role="alert" className="mt-4 text-[15px] font-semibold leading-6 text-error">
              You cannot approve these together, because at least one has
              incomplete evidence or no amount. Decide them one at a time.
            </p>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setBulkDecision(null)}
              disabled={busy !== null}
            >
              Cancel
            </Button>
            <Button
              variant={bulkDecision === "approve" ? "accent" : "destructive"}
              disabled={
                busy !== null ||
                !canReview ||
                pending.length === 0 ||
                (bulkDecision === "approve" && !bulkReady)
              }
              onClick={() =>
                bulkDecision &&
                decide(
                  pending.map((a) => a.id),
                  bulkDecision,
                  null,
                )
              }
            >
              {busy
                ? "Recording…"
                : `${bulkDecision === "approve" ? "Approve" : "Reject"} ${pending.length}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
