import type { WorkflowStatus, WorkflowType } from "@/lib/types";
import type { BadgeProps } from "@/components/ui/badge";

/** One set of words for a workflow's state, used on the overview and on the workflow itself. */
export const WORKFLOW_STATUS: Record<
  WorkflowStatus,
  { label: string; variant: NonNullable<BadgeProps["variant"]> }
> = {
  idle: { label: "Not started", variant: "muted" },
  running: { label: "Running", variant: "running" },
  awaiting_approval: { label: "Waiting for approval", variant: "waiting" },
  awaiting_review: { label: "Waiting for review", variant: "waiting" },
  approved: { label: "Approved", variant: "accent" },
  rejected: { label: "Rejected", variant: "error" },
  error: { label: "Failed", variant: "error" },
};

/** What each workflow type is called and which files it needs. */
export const WORKFLOW_KIND: Record<
  WorkflowType,
  { name: string; files: string; description: string }
> = {
  reconciliation: {
    name: "Reconciliation",
    files: "ERP export and bank statement",
    description:
      "Matches your ledger to the bank statement and lists what does not agree.",
  },
  ap_matching: {
    name: "Invoice matching",
    files: "invoices and purchase orders",
    description:
      "Matches invoices to purchase orders and holds the ones that need approval.",
  },
  fpa_commentary: {
    name: "Variance analysis",
    files: "budget and actuals",
    description:
      "Works out budget-to-actual differences and drafts commentary on the largest ones.",
  },
};
