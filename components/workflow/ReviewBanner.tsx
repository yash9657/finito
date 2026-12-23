"use client";

/**
 * ReviewBanner (PLAN §11.5, bottom).
 *
 * The human review gate rendered under the live workflow view. Its
 * visible states, keyed off `workflow.status`:
 *
 *   - `awaiting_approval` → nothing; the decisions live in `ApprovalPanel` at the top of the
 *     page (Plan 3, D-A10).
 *   - `awaiting_review` → prominent warning bar with a comment textarea and the
 *     three decision buttons (Approve / Request revision / Reject). Each POSTs
 *     `{ decision, comment }` to `/api/workflows/[id]/review`, then calls
 *     `onDecided()` so the parent refetches status. `revision_requested` keeps
 *     the workflow `awaiting_review` (the route records the decision only).
 *   - `approved` → "Approved" with the date, and a link to the report.
 *   - `error`    → error banner with `workflow.error_message` + a "Re-run" button
 *     that POSTs `/run` again (resume semantics, D2).
 *   - `rejected` → terminal rejected banner (comment shown if present).
 *
 * Any other status renders nothing.
 */

import * as React from "react";
import Link from "next/link";
import { Button, buttonStyles } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { formatDateTime } from "@/lib/format";
import type { WorkflowRow, ReviewRow, ReviewDecisionValue } from "@/lib/types";

interface ReviewBannerProps {
  workflow: WorkflowRow;
  review: ReviewRow | null;
  onDecided: () => void;
  canReview?: boolean;
}

export default function ReviewBanner({
  workflow,
  review,
  onDecided,
  canReview = false,
}: ReviewBannerProps) {
  const [comment, setComment] = React.useState("");
  const [pending, setPending] = React.useState<ReviewDecisionValue | null>(
    null,
  );
  const [rerunning, setRerunning] = React.useState(false);
  const [needsProvider, setNeedsProvider] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const busy = pending !== null;

  async function decide(decision: ReviewDecisionValue) {
    if (busy || !canReview) return;
    setError(null);
    setPending(decision);
    try {
      const res = await fetch(`/api/workflows/${workflow.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          comment: comment.trim() || undefined,
        }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(body?.error ?? `Review failed (${res.status})`);
      }
      setComment("");
      onDecided();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to submit decision");
    } finally {
      setPending(null);
    }
  }

  async function rerun() {
    if (rerunning) return;
    setNeedsProvider(false);
    setError(null);
    setRerunning(true);
    try {
      const res = await fetch(`/api/workflows/${workflow.id}/run`, {
        method: "POST",
      });
      if (!res.ok && res.status !== 202) {
        const body = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        const message = body?.error ?? `Re-run failed (${res.status})`;
        if (res.status === 400 && /provider configured/i.test(message)) {
          setNeedsProvider(true);
          return;
        }
        throw new Error(message);
      }
      onDecided();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to re-run workflow");
    } finally {
      setRerunning(false);
    }
  }

  /* ---- awaiting review: the decision gate ---- */
  if (workflow.status === "awaiting_review" && !canReview) {
    return (
      <section id="decision" className="rounded-lg bg-card-hover p-6">
        <h2 className="section-title">Waiting for a reviewer</h2>
        <p className="page-description">
          A reviewer or administrator in your workspace has to approve this
          result. You can read it, but not decide it.
        </p>
      </section>
    );
  }
  if (workflow.status === "awaiting_review") {
    return (
      <section
        id="decision"
        aria-labelledby="decision-title"
        className="rounded-lg bg-card-hover p-5 sm:p-7"
      >
        <h2 id="decision-title" className="section-title">
          Your decision
        </h2>
        <p className="page-description mb-5">
          Approving makes this the final report. Asking for a revision records
          your comment and keeps the workflow open.
        </p>
        <label
          htmlFor="review-comment"
          className="mb-1.5 block text-[15px] font-semibold"
        >
          Comment (optional)
        </label>
        <Textarea
          id="review-comment"
          aria-label="Review comment"
          maxLength={5000}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Say what needs to change if you ask for a revision"
          disabled={busy}
          className="mb-4 max-w-3xl"
        />
        {error && (
          <p role="alert" className="mb-4 text-[15px] text-error">
            {error}
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <Button
            variant="accent"
            onClick={() => decide("approved")}
            disabled={busy}
          >
            {pending === "approved" ? "Approving…" : "Approve"}
          </Button>
          <Button
            variant="outline"
            onClick={() => decide("revision_requested")}
            disabled={busy}
          >
            {pending === "revision_requested"
              ? "Sending…"
              : "Request revision"}
          </Button>
          <Button
            variant="destructive"
            onClick={() => decide("rejected")}
            disabled={busy}
          >
            {pending === "rejected" ? "Rejecting…" : "Reject"}
          </Button>
        </div>
      </section>
    );
  }

  /* ---- approved: confirmation + report link ---- */
  if (workflow.status === "approved") {
    return (
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-card-hover p-5 sm:p-7">
        <div>
          <h2 className="section-title">Approved</h2>
          {review && (
            <p className="mt-1 text-[15px] text-muted">
              {formatDateTime(review.decided_at)}
            </p>
          )}
        </div>
        <Link
          href={`/workflows/${workflow.id}/report`}
          className={buttonStyles({ variant: "accent" })}
        >
          Open the report
        </Link>
      </section>
    );
  }

  /* ---- error: failure banner + resume ---- */
  if (workflow.status === "error") {
    return (
      <section className="rounded-lg bg-card-hover p-5 sm:p-7">
        <h2 className="section-title text-error">This run stopped</h2>
        {workflow.error_message && (
          <p className="mt-2 max-w-[72ch] text-[15px] leading-6 [overflow-wrap:anywhere]">
            {workflow.error_message}
          </p>
        )}
        <p className="mb-5 mt-2 max-w-[72ch] text-[15px] leading-6 text-muted">
          Running it again keeps the steps that finished and starts from the one
          that failed.
        </p>
        {error && (
          <p role="alert" className="mb-4 text-[15px] text-error">
            {error}
          </p>
        )}
        {needsProvider && (
          <p role="alert" className="mb-4 text-[15px] font-semibold text-error">
            This workspace has no AI model connected, so the run cannot start.{" "}
            <Link href="/settings/models" className="text-link">
              Connect a model
            </Link>
          </p>
        )}
        <Button variant="accent" onClick={rerun} disabled={rerunning}>
          {rerunning ? "Starting…" : "Run again"}
        </Button>
      </section>
    );
  }

  /* ---- rejected: terminal banner ---- */
  if (workflow.status === "rejected") {
    return (
      <section className="rounded-lg bg-card-hover p-5 sm:p-7">
        <h2 className="section-title text-error">Rejected</h2>
        {review && (
          <p className="mt-1 text-[15px] text-muted">
            {formatDateTime(review.decided_at)}
          </p>
        )}
        {review?.comment && (
          <p className="mt-3 max-w-[72ch] text-[16px] leading-6">
            {review.comment}
          </p>
        )}
      </section>
    );
  }

  return null;
}
