"use client";

import { useId, useState } from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCents, formatPercent } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type {
  ApApprovalQueue,
  ApFlag,
  ApFlagCategory,
  ExceptionCategory,
  ExceptionFlags,
  ExceptionSource,
  FpaLine,
  FpaOutput,
  ReconMatchResult,
  ReconReportSummary,
  StepRow,
  WorkflowRow,
} from "@/lib/types";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                     */
/* -------------------------------------------------------------------------- */

/** Output of the completed step with this step_number, or null. */
function completedOutput(steps: StepRow[], stepNumber: number): unknown | null {
  const s = steps.find(
    (row) => row.step_number === stepNumber && row.status === "complete",
  );
  return s?.output ?? null;
}

/* -------------------------------------------------------------------------- */
/* Flags                                                                        */
/* -------------------------------------------------------------------------- */

const RECON_FLAG_LABELS: Record<ExceptionCategory, string> = {
  timing_difference: "Date differs",
  amount_mismatch: "Amount differs",
  missing_from_erp: "Not in ERP",
  missing_from_bank: "Not on bank statement",
  duplicate: "Duplicate",
};

const AP_FLAG_LABELS: Record<ApFlagCategory, string> = {
  no_matching_po: "No purchase order",
  amount_variance: "Amount differs",
  duplicate_invoice: "Duplicate invoice",
  past_due: "Past due",
  unapproved_po: "PO not approved",
  non_positive_amount: "Zero or negative amount",
  low_confidence_match: "Uncertain match",
};

/* -------------------------------------------------------------------------- */
/* Section shell + collapsible                                                 */
/* -------------------------------------------------------------------------- */

function Heading({ title, count }: { title: string; count?: number }) {
  return (
    <>
      {title}
      {count !== undefined && (
        <span className="ml-2 font-normal text-muted">{count}</span>
      )}
    </>
  );
}

function Section({
  title,
  count,
  children,
}: {
  title: string;
  count?: number;
  children: React.ReactNode;
}) {
  return (
    <section className="min-w-0">
      <h3 className="mb-2 text-[17px] font-semibold">
        <Heading title={title} count={count} />
      </h3>
      {children}
    </section>
  );
}

function CollapsibleSection({
  title,
  count,
  defaultOpen = false,
  children,
}: {
  title: string;
  count?: number;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const contentId = useId();
  return (
    <section className="min-w-0">
      <h3 className="text-[17px] font-semibold">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={contentId}
          onClick={() => setOpen((value) => !value)}
          className="flex min-h-11 w-full items-center gap-2 text-left hover:text-accent"
        >
          <ChevronRight
            aria-hidden="true"
            className={cn(
              "no-print h-4 w-4 shrink-0 text-muted transition-transform",
              open && "rotate-90",
            )}
          />
          <span>
            <Heading title={title} count={count} />
          </span>
        </button>
      </h3>
      <div
        id={contentId}
        className={cn("min-w-0 pt-1 print:block", !open && "hidden")}
      >
        {children}
      </div>
    </section>
  );
}

function EmptyRow({ span, label }: { span: number; label: string }) {
  return (
    <TableRow>
      <TableCell colSpan={span} className="text-muted">
        {label}
      </TableCell>
    </TableRow>
  );
}

/* -------------------------------------------------------------------------- */
/* Totals tape                                                                 */
/* -------------------------------------------------------------------------- */

interface TapeLine {
  label: string;
  value: string;
  total?: boolean;
  bad?: boolean;
}

/** Totals in the order they are worked out, ending on the one that matters. */
function Tape({ label, lines }: { label: string; lines: TapeLine[] }) {
  return (
    <dl className="tape" aria-label={label}>
      {lines.map((l) => (
        <div
          key={l.label}
          className={cn(l.total && "total", l.bad && "text-error")}
        >
          <dt>{l.label}</dt>
          <dd>{l.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/* -------------------------------------------------------------------------- */
/* Reconciliation: findings                                                     */
/* -------------------------------------------------------------------------- */

interface ReconFinding {
  key: string;
  category: ExceptionCategory;
  id: string;
  description: string;
  amountCents: number;
  explanation: string;
  recommendation: string;
}

/**
 * Turn the computed exceptions (each already carrying a category, explanation and
 * recommendation from the flag step) into a prioritized, scannable list — ordered by
 * absolute amount so the most material item leads. Deterministic: built from the
 * summary, not re-derived from the narrative paragraph.
 */
function buildReconFindings(summary: ReconReportSummary): ReconFinding[] {
  const findings: ReconFinding[] = [];
  for (const t of summary.unmatchedErp) {
    findings.push({
      key: `erp-${t.id}`,
      category: t.flag.category,
      id: t.id,
      description: t.description,
      amountCents: t.amountCents,
      explanation: t.flag.explanation,
      recommendation: t.flag.recommendation,
    });
  }
  for (const t of summary.unmatchedBank) {
    findings.push({
      key: `bank-${t.id}`,
      category: t.flag.category,
      id: t.id,
      description: t.description,
      amountCents: t.amountCents,
      explanation: t.flag.explanation,
      recommendation: t.flag.recommendation,
    });
  }
  for (const d of summary.duplicates) {
    findings.push({
      key: `dup-${d.id}`,
      category: "duplicate",
      id: d.id,
      description: d.description,
      amountCents: d.amountCents,
      explanation: `Same amount, date and description as ${d.duplicateOf}.`,
      recommendation: "Remove the duplicate entry before period close.",
    });
  }

  return findings.sort(
    (a, b) => Math.abs(b.amountCents) - Math.abs(a.amountCents),
  );
}

function FindingsTable({ findings }: { findings: ReconFinding[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>What does not agree</TableHead>
          <TableHead className="text-right">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {findings.map((f) => (
          <TableRow key={f.key}>
            <TableCell>
              <p className="text-[15px] font-semibold">{f.description}</p>
              <p className="mt-0.5 text-[13px] text-muted">
                <span className="figure">{f.id}</span>,{" "}
                {RECON_FLAG_LABELS[f.category].toLowerCase().replace("erp", "ERP")}
              </p>
              <p className="mt-2 max-w-[68ch] leading-6">
                {f.explanation} {f.recommendation}
              </p>
            </TableCell>
            <TableCell className="num font-semibold">
              {formatCents(f.amountCents)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

interface TxnRow {
  id: string;
  date: string;
  description: string;
  amountCents: number;
  /** Last column: why it is listed, or what it repeats. */
  note: string;
}

function TxnTable({
  rows,
  noteLabel,
  noteIsRef = false,
}: {
  rows: TxnRow[];
  noteLabel: string;
  noteIsRef?: boolean;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>ID</TableHead>
          <TableHead>Date</TableHead>
          <TableHead>Description</TableHead>
          <TableHead>{noteLabel}</TableHead>
          <TableHead className="text-right">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.length === 0 ? (
          <EmptyRow span={5} label="None" />
        ) : (
          rows.map((t) => (
            <TableRow key={t.id}>
              <TableCell className="ref">{t.id}</TableCell>
              <TableCell className="ref">{t.date}</TableCell>
              <TableCell className="min-w-44">{t.description}</TableCell>
              <TableCell className={noteIsRef ? "ref" : undefined}>
                {t.note}
              </TableCell>
              <TableCell className="num">{formatCents(t.amountCents)}</TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}

/* -------------------------------------------------------------------------- */
/* Reconciliation                                                              */
/* -------------------------------------------------------------------------- */

function ReconciliationOutput({ steps }: { steps: StepRow[] }) {
  const summary = completedOutput(steps, 5) as ReconReportSummary | null;
  const match = completedOutput(steps, 3) as ReconMatchResult | null;
  const flagsOut = completedOutput(steps, 4) as ExceptionFlags | null;

  if (!summary && !match) return null;

  // Flag lookup from step 4 (used when only step 3 is available).
  const flagFor = (source: ExceptionSource, id: string) =>
    flagsOut?.flags.find((f) => f.source === source && f.id === id) ?? null;

  const matchedPairs = summary?.matchedPairs ?? match?.matchedPairs ?? [];
  const duplicates = summary?.duplicates ?? match?.duplicates ?? [];
  const findings = summary ? buildReconFindings(summary) : [];
  const duplicateCents = duplicates.reduce((n, d) => n + d.amountCents, 0);
  const flagNote = (source: ExceptionSource, id: string) => {
    const flag = flagFor(source, id);
    return flag ? RECON_FLAG_LABELS[flag.category] : "Not yet explained";
  };
  const unmatchedErp: TxnRow[] = summary
    ? summary.unmatchedErp.map((t) => ({
        ...t,
        note: RECON_FLAG_LABELS[t.flag.category],
      }))
    : (match?.unmatchedErp ?? []).map((t) => ({
        ...t,
        note: flagNote("erp", t.id),
      }));
  const unmatchedBank: TxnRow[] = summary
    ? summary.unmatchedBank.map((t) => ({
        ...t,
        note: RECON_FLAG_LABELS[t.flag.category],
      }))
    : (match?.unmatchedBank ?? []).map((t) => ({
        ...t,
        note: flagNote("bank", t.id),
      }));

  return (
    <div className="flex flex-col gap-8">
      {summary && (
        <>
          <Tape
            label="Reconciliation totals"
            lines={[
              {
                label: "ERP total",
                value: formatCents(summary.totals.erpAmountCents),
              },
              {
                label: "Bank total",
                value: formatCents(summary.totals.bankAmountCents),
              },
              ...(duplicates.length
                ? [
                    {
                      label:
                        duplicates.length === 1
                          ? "Less duplicate"
                          : `Less ${duplicates.length} duplicates`,
                      value: formatCents(-duplicateCents),
                    },
                  ]
                : []),
              {
                label: "Difference",
                value: formatCents(summary.netDifferenceCents),
                total: true,
                bad: summary.netDifferenceCents !== 0,
              },
            ]}
          />
          <p className="max-w-[64ch] text-[17px] leading-7">
            {matchedPairs.length} pairs matched, worth{" "}
            <span className="figure">
              {formatCents(summary.matched.amountCents)}
            </span>
            .{" "}
            {summary.status === "CLEAN"
              ? "Every transaction agrees."
              : `${findings.length} ${findings.length === 1 ? "item does" : "items do"} not agree and ${findings.length === 1 ? "needs" : "need"} a look.`}
          </p>

          {findings.length > 0 && (
            <Section title="To check, largest first" count={findings.length}>
              <FindingsTable findings={findings} />
            </Section>
          )}

          {summary.narrative && (
            <CollapsibleSection title="Written summary">
              <p className="max-w-[68ch] text-[16px] leading-7">
                {summary.narrative}
              </p>
            </CollapsibleSection>
          )}
        </>
      )}

      <div className="flex flex-col gap-3">
        <CollapsibleSection title="Matched" count={matchedPairs.length}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ERP</TableHead>
                <TableHead>Bank</TableHead>
                <TableHead>Why they match</TableHead>
                <TableHead>Confidence</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {matchedPairs.length === 0 ? (
                <EmptyRow span={5} label="No matched pairs" />
              ) : (
                matchedPairs.map((p) => (
                  <TableRow key={`${p.erpId}-${p.bankId}`}>
                    <TableCell className="ref">{p.erpId}</TableCell>
                    <TableCell className="ref">{p.bankId}</TableCell>
                    <TableCell className="min-w-44">{p.matchReason}</TableCell>
                    <TableCell className="capitalize">{p.confidence}</TableCell>
                    <TableCell className="num">
                      {formatCents(p.amountCents)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CollapsibleSection>
        {/* Once the findings are written up above, these tables are reference. */}
        <CollapsibleSection
          title="In the ERP, not matched to the bank"
          count={unmatchedErp.length}
          defaultOpen={!summary}
        >
          <TxnTable rows={unmatchedErp} noteLabel="Reason" />
        </CollapsibleSection>
        <CollapsibleSection
          title="On the bank statement, not matched to the ERP"
          count={unmatchedBank.length}
          defaultOpen={!summary}
        >
          <TxnTable rows={unmatchedBank} noteLabel="Reason" />
        </CollapsibleSection>
        <CollapsibleSection
          title="Duplicates on the bank statement"
          count={duplicates.length}
          defaultOpen={!summary}
        >
          <TxnTable
            rows={duplicates.map((t) => ({ ...t, note: t.duplicateOf }))}
            noteLabel="Repeats"
            noteIsRef
          />
        </CollapsibleSection>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* AP Matching                                                                 */
/* -------------------------------------------------------------------------- */

function ApMatchingOutput({ steps }: { steps: StepRow[] }) {
  const queue = completedOutput(steps, 5) as ApApprovalQueue | null;
  if (!queue) return null;

  return (
    <div className="flex flex-col gap-8">
      <Tape
        label="Invoice totals"
        lines={[
          {
            label: `${queue.stats.autoApproveCount} authorized`,
            value: formatCents(queue.stats.autoApproveAmountCents),
          },
          {
            label: `${queue.stats.holdCount} held`,
            value: formatCents(queue.stats.holdAmountCents),
          },
          {
            label: `${queue.stats.autoApproveCount + queue.stats.holdCount} invoices`,
            value: formatCents(
              queue.stats.autoApproveAmountCents + queue.stats.holdAmountCents,
            ),
            total: true,
          },
        ]}
      />

      {queue.narrative && (
        <p className="max-w-[68ch] break-words text-[17px] leading-7">
          {queue.narrative}
        </p>
      )}

      <Section title="Held" count={queue.holdForReview.length}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Invoice</TableHead>
              <TableHead>Vendor</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Purchase order</TableHead>
              <TableHead>Why it is held</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {queue.holdForReview.length === 0 ? (
              <EmptyRow span={5} label="None" />
            ) : (
              queue.holdForReview.map((item) => (
                <TableRow key={item.invoice.id}>
                  <TableCell className="ref">
                    {item.invoice.invoiceNumber}
                  </TableCell>
                  <TableCell className="min-w-28">
                    {item.invoice.vendorName}
                  </TableCell>
                  <TableCell className="num">
                    {formatCents(item.invoice.amountCents)}
                  </TableCell>
                  <TableCell className={item.poId ? "ref" : "text-muted"}>
                    {item.poId ?? "None"}
                  </TableCell>
                  <TableCell className="min-w-40">
                    {item.flags.length > 0 ? (
                      item.flags
                        .map((f: ApFlag) => AP_FLAG_LABELS[f.category])
                        .join(", ")
                    ) : item.authorization ? (
                      // Held by an authorization decision, not a data flag (D-A5).
                      <span title={item.authorization.reason ?? undefined}>
                        {item.authorization.status === "denied"
                          ? "Not allowed by your approval controls"
                          : item.authorization.status === "rejected"
                            ? "Rejected by a reviewer"
                            : "Not authorized"}
                      </span>
                    ) : (
                      <span className="text-muted">Not recorded</span>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Section>

      <Section title="Authorized" count={queue.autoApprove.length}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Invoice</TableHead>
              <TableHead>Vendor</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Purchase order</TableHead>
              <TableHead>Authorized by</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {queue.autoApprove.length === 0 ? (
              <EmptyRow span={5} label="None" />
            ) : (
              queue.autoApprove.map((item) => (
                <TableRow key={item.invoiceId}>
                  <TableCell className="ref">{item.invoiceId}</TableCell>
                  <TableCell className="min-w-28">{item.vendor}</TableCell>
                  <TableCell className="num">
                    {formatCents(item.amountCents)}
                  </TableCell>
                  <TableCell className="ref">{item.poId}</TableCell>
                  {/* How the payment was authorized (Plan 3, D-A3). */}
                  <TableCell>
                    {item.authorization?.source === "standing_rule" ? (
                      "Standing rule"
                    ) : item.authorization?.source === "human" ? (
                      "Reviewer"
                    ) : (
                      <span className="text-muted">Not recorded</span>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Section>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Variance analysis                                                             */
/* -------------------------------------------------------------------------- */

function VarianceRow({ line }: { line: FpaLine }) {
  return (
    <TableRow>
      <TableCell className="min-w-52">
        <span className="text-[15px] font-semibold">
          {line.department}, {line.category}
        </span>
        {line.commentary && (
          <p className="mt-1 max-w-[52ch] leading-6">{line.commentary}</p>
        )}
      </TableCell>
      <TableCell className="num">
        {formatCents(line.budgetedAmountCents)}
      </TableCell>
      <TableCell className="num">
        {formatCents(line.actualAmountCents)}
      </TableCell>
      <TableCell className="num">
        {formatCents(line.varianceCents)}
      </TableCell>
      <TableCell className="num">
        {formatPercent(line.variancePct)}
      </TableCell>
    </TableRow>
  );
}

function FpaOutputView({ steps }: { steps: StepRow[] }) {
  const full = completedOutput(steps, 5) as FpaOutput | null;
  const ranked = completedOutput(steps, 3) as {
    variances: FpaLine[];
    materialVariances: FpaLine[];
  } | null;

  const materialVariances =
    full?.materialVariances ?? ranked?.materialVariances ?? null;
  if (!full && !materialVariances) return null;

  const top10 = (materialVariances ?? []).slice(0, 10);

  const total = (key: "budgetedAmountCents" | "actualAmountCents") =>
    (full?.variances ?? []).reduce((n, line) => n + line[key], 0);
  const budget = total("budgetedAmountCents");
  const actual = total("actualAmountCents");

  return (
    <div className="flex flex-col gap-8">
      {full && full.variances.length > 0 && (
        <Tape
          label="Budget and actual totals"
          lines={[
            { label: "Actual", value: formatCents(actual) },
            { label: "Budget", value: formatCents(budget) },
            {
              label:
                actual === budget
                  ? "Difference"
                  : actual > budget
                    ? "Over budget"
                    : "Under budget",
              value: formatCents(Math.abs(actual - budget)),
              total: true,
            },
          ]}
        />
      )}
      {full?.executiveSummary && (
        <p className="max-w-[68ch] break-words text-[17px] leading-7">
          {full.executiveSummary}
        </p>
      )}

      <Section title="Largest variances" count={top10.length}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Line</TableHead>
              <TableHead className="text-right">Budget</TableHead>
              <TableHead className="text-right">Actual</TableHead>
              <TableHead className="text-right">Variance</TableHead>
              <TableHead className="text-right">Percent</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {top10.length === 0 ? (
              <EmptyRow span={5} label="No material variances" />
            ) : (
              top10.map((line) => <VarianceRow key={line.id} line={line} />)
            )}
          </TableBody>
        </Table>
      </Section>

      {full && full.departmentSummaries.length > 0 && (
        <Section title="By department">
          <dl className="max-w-[72ch] divide-y divide-border border-t-2 border-foreground">
            {full.departmentSummaries.map((d) => (
              <div key={d.department} className="px-3 py-4">
                <dt className="text-[15px] font-semibold">{d.department}</dt>
                <dd className="mt-1 text-[15px] leading-6">{d.summary}</dd>
              </div>
            ))}
          </dl>
        </Section>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Skeleton / empty                                                            */
/* -------------------------------------------------------------------------- */

function OutputSkeleton() {
  return (
    <div>
      <p className="mb-5 text-[16px] text-muted">
        The first results appear when matching finishes.
      </p>
      <div className="space-y-2" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* OutputPanel                                                                 */
/* -------------------------------------------------------------------------- */

export default function OutputPanel({
  workflow,
  steps,
  report = false,
}: {
  workflow: WorkflowRow;
  steps: StepRow[];
  report?: boolean;
}) {
  let body: React.ReactNode = null;

  if (workflow.type === "reconciliation") {
    body = <ReconciliationOutput steps={steps} />;
  } else if (workflow.type === "ap_matching") {
    body = <ApMatchingOutput steps={steps} />;
  } else if (workflow.type === "fpa_commentary") {
    body = <FpaOutputView steps={steps} />;
  }

  const ready =
    workflow.type === "ap_matching"
      ? completedOutput(steps, 5) !== null
      : completedOutput(steps, 3) !== null ||
        completedOutput(steps, 5) !== null;
  if (!body || !ready) {
    body =
      workflow.status === "running" ? (
        <OutputSkeleton />
      ) : workflow.status === "awaiting_approval" ? (
        <p className="max-w-[64ch] text-[16px] leading-6 text-muted">
          The report is prepared once every payment above has a decision.
          Authorizing an invoice records the decision. It does not send a
          payment.
        </p>
      ) : (
        <p className="text-[16px] text-muted">This run has no results yet.</p>
      );
  }

  return (
    <section className="min-w-0">
      <h2 className={cn("section-title mb-4", report && "sr-only")}>Results</h2>
      {body}
    </section>
  );
}
