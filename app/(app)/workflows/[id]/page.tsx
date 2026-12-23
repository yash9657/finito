"use client";

import { use } from "react";
import Link from "next/link";
import { useWorkflowStatus } from "@/lib/hooks/useWorkflowStatus";
import { LiveWorkflowView } from "@/components/workflow/LiveWorkflowView";
import OutputPanel from "@/components/workflow/OutputPanel";
import ApprovalPanel from "@/components/workflow/ApprovalPanel";
import ReviewBanner from "@/components/workflow/ReviewBanner";
import { Button, buttonStyles } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { WORKFLOW_KIND, WORKFLOW_STATUS } from "@/components/workflow/status";

/**
 * Live workflow view (PLAN §11.5). Client component wrapping `useWorkflowStatus(id)`, which polls
 * every 2s while running. Steps on the left, the result so far on the right, the decision after
 * the result it is about. Payment approvals come first instead, because the run is stopped there.
 */

const BODY =
  "grid gap-x-12 gap-y-10 lg:grid-cols-[300px_minmax(0,1fr)] [&>*]:min-w-0";

function LoadingSkeleton() {
  return (
    <div className="page-container" role="status">
      <span className="sr-only">Loading workflow</span>
      <Skeleton className="mb-3 h-9 w-72 max-w-full" />
      <Skeleton className="mb-10 h-5 w-48" />
      <div className={BODY}>
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-11 w-full" />
          ))}
        </div>
        <Skeleton className="h-72 w-full" />
      </div>
    </div>
  );
}

export default function WorkflowPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data, error, isLoading, refetch } = useWorkflowStatus(id);

  if (!data) {
    if (isLoading) return <LoadingSkeleton />;
    return (
      <div role="alert" className="page-container">
        <h1 className="page-title">This workflow did not load</h1>
        <p className="page-description mb-6">
          {error?.message ?? "Failed to load workflow."}
        </p>
        <div className="flex flex-wrap gap-3">
          <Button variant="accent" onClick={refetch}>
            Try again
          </Button>
          <Link
            href="/dashboard"
            className={buttonStyles({ variant: "outline" })}
          >
            Go to the overview
          </Link>
        </div>
      </div>
    );
  }

  const { workflow, steps, review } = data;
  const actions = data.actions ?? [];

  const canReview = data.viewer?.canReview ?? false;
  const status = WORKFLOW_STATUS[workflow.status];
  const approvals = (
    <ApprovalPanel
      canReview={canReview}
      workflow={workflow}
      actions={actions}
      steps={steps}
      onDecided={refetch}
    />
  );
  const results = (
    <div className={BODY}>
      <LiveWorkflowView steps={steps} />
      <OutputPanel workflow={workflow} steps={steps} />
    </div>
  );

  return (
    <div className="page-container space-y-10">
      <header>
        <h1 className="page-title">{workflow.name}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[16px] text-muted">
          <span>
            {workflow.type === "investigation"
              ? "Question"
              : WORKFLOW_KIND[workflow.type].name}
          </span>
          <Badge variant={status.variant} className="text-[15px]">
            {status.label}
          </Badge>
          {workflow.status === "awaiting_review" && (
            <a
              href="#decision"
              className="text-link inline-flex min-h-11 items-center"
            >
              {canReview ? "Go to your decision" : "See who decides"}
            </a>
          )}
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 text-[15px] text-warning"
        >
          The latest status did not load. This is the last result we have.
          <Button variant="outline" size="sm" onClick={refetch}>
            Try again
          </Button>
        </div>
      )}
      {workflow.status === "idle" && (
        <p className="max-w-[64ch] text-[16px] leading-6">
          This workflow was set up but never run.{" "}
          <Link href="/workflows/new" className="text-link inline-flex min-h-11 items-center">
            Start a new one
          </Link>{" "}
          and upload the files again.
        </p>
      )}
      {workflow.status === "awaiting_approval" ? (
        <>
          {approvals}
          <details>
            <summary className="flex min-h-11 items-center text-[17px] font-semibold text-accent underline underline-offset-4">
              Show the steps and results so far
            </summary>
            <div className="mt-6">{results}</div>
          </details>
        </>
      ) : (
        <>
          {results}
          {approvals}
        </>
      )}
      <ReviewBanner
        canReview={canReview}
        workflow={workflow}
        review={review}
        onDecided={refetch}
      />
    </div>
  );
}
