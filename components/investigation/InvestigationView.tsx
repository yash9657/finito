"use client";
import Link from "next/link";
import ApprovalPanel from "@/components/workflow/ApprovalPanel";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { TranscriptView } from "@/components/investigation/TranscriptView";
import { QuestionComposer } from "@/components/investigation/QuestionComposer";
import { useInvestigation } from "@/lib/hooks/useInvestigation";
import { formatCents } from "@/lib/format";
import { isFigureColumn } from "@/components/data/numeric";
import { cn } from "@/lib/utils";
import type { InvestigationAnswer, WorkflowRow } from "@/lib/types";

export function InvestigationView({ id }: { id: string }) {
  const { data, error, isLoading, subscribed, refetch } = useInvestigation(id);
  if (isLoading && !data)
    return (
      <div className="page-container" role="status">
        <p className="text-[16px] text-muted">Loading the conversation…</p>
      </div>
    );
  if (!data)
    return (
      <div className="page-container space-y-5">
        <h1 className="page-title">This conversation did not load</h1>
        <p role="alert" className="page-description">
          {error?.message ?? "This question could not be found."}
        </p>
        <div className="flex flex-wrap gap-3">
          <Button variant="accent" onClick={refetch}>
            Try again
          </Button>
          <Link
            className={buttonStyles({ variant: "outline" })}
            href="/investigations"
          >
            Go to your questions
          </Link>
        </div>
      </div>
    );
  const { investigation, workflow, events, actions } = data;
  const live = investigation.status === "running";
  const visibleTurns = Math.max(
    investigation.turns_used,
    ...events.map((e) => e.turn_number ?? 0),
  );
  const all = new Map(
    (data.conversation ?? []).map((item) => [item.workflow_id, item]),
  );
  const previous: NonNullable<typeof data.conversation> = [];
  const seen = new Set<string>();
  let cursor = investigation.parent_workflow_id;
  while (cursor && !seen.has(cursor) && previous.length < 30) {
    seen.add(cursor);
    const item = all.get(cursor);
    if (!item) break;
    previous.unshift(item);
    cursor = item.parent_workflow_id;
  }
  const workflowRow: WorkflowRow = {
    ...workflow,
    type: "reconciliation",
    status: workflow.status as WorkflowRow["status"],
    error_message: null,
  };
  // The page is named after the question that opened the conversation.
  const title = previous[0]?.question ?? investigation.question;
  return (
    <div className="page-container space-y-8">
      <header>
        <Link
          href="/investigations"
          className="text-link mb-2 inline-flex min-h-11 items-center text-[15px]"
        >
          All questions
        </Link>
        <QuestionHeading level="h1" text={title} />
        <p className="mt-3">
          <Badge
            variant={
              live
                ? "running"
                : investigation.status === "answered"
                  ? "accent"
                  : investigation.status === "failed"
                    ? "error"
                    : "warning"
            }
          >
            {live
              ? "Working on it"
              : investigation.status === "answered"
                ? "Answered"
                : investigation.status === "failed"
                  ? "No answer"
                  : "Partial answer"}
          </Badge>
        </p>
      </header>
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 text-[15px] text-warning"
        >
          <span>Updates stopped. {error.message}</span>
          <Button variant="outline" size="sm" onClick={refetch}>
            Try again
          </Button>
        </div>
      )}
      <div className="conversation-layout">
        <section className="min-w-0 space-y-8" aria-label="Conversation">
          {previous.map((item, i) => (
            <section key={item.workflow_id} className="conversation-turn">
              {i > 0 && <QuestionHeading level="h2" text={item.question} />}
              {item.answer ? (
                <AnswerContent answer={item.answer} />
              ) : (
                <p className="text-[15px] text-muted">
                  This earlier question ended without an answer.
                </p>
              )}
              <Link
                href={`/investigations/${item.workflow_id}`}
                className="text-link mt-4 inline-flex min-h-11 items-center text-[14px]"
              >
                See how this was worked out
              </Link>
            </section>
          ))}
          <section className="conversation-turn" aria-label="Current question">
            {previous.length > 0 && (
              <QuestionHeading level="h2" text={investigation.question} />
            )}
            {live && !investigation.answer && (
              <div role="status" className="py-5">
                <p className="text-[17px] font-semibold">
                  Reading your files and checking the figures
                </p>
                <p className="mt-2 text-[15px] text-muted">
                  {visibleTurns > 0 ? `${visibleTurns} steps so far. ` : ""}
                  The steps are listed as they happen.
                </p>
              </div>
            )}
            {investigation.answer ? (
              <AnswerContent answer={investigation.answer} />
            ) : (
              !live && (
                <div className="space-y-3">
                  <p className="text-[17px] font-semibold text-error">
                    This question ended without an answer
                    {investigation.termination_reason
                      ? `: ${investigation.termination_reason.replace(/_/g, " ")}`
                      : ""}
                    .
                  </p>
                  <p className="max-w-[64ch] text-[15px] leading-6 text-muted">
                    The steps show where it stopped. Ask something more
                    specific below, or check that your model is connected.
                  </p>
                  <Link
                    href="/settings/models"
                    className="text-link inline-flex min-h-11 items-center text-[15px]"
                  >
                    Models & usage
                  </Link>
                </div>
              )
            )}
          </section>
          {actions.length > 0 && (
            <ApprovalPanel
              workflow={workflowRow}
              actions={actions}
              canReview={data.viewer?.canReview ?? false}
              onDecided={refetch}
            />
          )}
          <QuestionComposer
            key={id}
            parentId={id}
            sourceIds={investigation.source_ids}
            disabled={live}
          />
        </section>
        <aside className="min-w-0 space-y-6">
          <section>
            <h2 className="text-[17px] font-semibold">How it was worked out</h2>
            <dl className="mt-3 space-y-1.5 text-[15px]">
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Steps</dt>
                <dd className="figure">{visibleTurns}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Tokens used</dt>
                <dd className="figure">
                  {(
                    investigation.tokens_in + investigation.tokens_out
                  ).toLocaleString()}
                </dd>
              </div>
            </dl>
            <p className="mt-4 text-[14px] leading-6 text-muted">
              {live
                ? subscribed
                  ? "New steps appear as they happen."
                  : "Checking for new steps every few seconds."
                : "The sources, tool results and calculations are saved with this question."}
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={refetch}
            >
              Refresh
            </Button>
          </section>
          <details className="activity-disclosure" open={live || undefined}>
            <summary className="min-h-11 py-3 text-[17px] font-semibold">
              Steps
            </summary>
            <TranscriptView
              events={events}
              live={live}
              subscribed={subscribed}
            />
          </details>
        </aside>
      </div>
    </div>
  );
}

/** Questions can run to 8,000 characters, so only a short one is set as a headline. */
function QuestionHeading({
  level: Tag,
  text,
}: {
  level: "h1" | "h2";
  text: string;
}) {
  return (
    <Tag
      className={cn(
        "max-w-[40ch] whitespace-pre-wrap break-words font-bold leading-tight",
        Tag === "h2" && "mb-4",
        text.length > 160
          ? "max-w-[72ch] text-[18px] leading-7 tracking-normal"
          : Tag === "h1"
            ? "text-[26px] sm:text-[30px]"
            : "text-[22px]",
      )}
    >
      {text}
    </Tag>
  );
}

function sourceLink(id: string) {
  const raw = /^src:([^/]+)\/(t\d+)\/r(\d+)$/.exec(id);
  if (raw)
    return `/data?source=${encodeURIComponent(raw[1])}&table=${raw[2]}&row=${raw[3]}`;
  const wf = /^wf:([^/]+)\//.exec(id);
  return wf ? `/workflows/${encodeURIComponent(wf[1])}` : null;
}
function sourceLabel(id: string) {
  const raw = /^src:([^/]+)\/(t\d+)\/r(\d+)$/.exec(id);
  return raw
    ? `File ${raw[1].slice(0, 8)}, table ${Number(raw[2].slice(1)) + 1}, row ${raw[3]}`
    : id;
}
function AnswerContent({ answer }: { answer: InvestigationAnswer }) {
  return (
    <div className="space-y-6">
      {answer.partial && (
        <p className="text-[15px] font-semibold text-warning">
          This answer is partial. The analysis reached its limit, so check what
          is still open.
        </p>
      )}
      <p className="max-w-[72ch] whitespace-pre-wrap break-words text-[17px] leading-7">
        {answer.prose}
      </p>
      {answer.figures.length > 0 && (
        <section>
          <h3 className="mb-2 text-[17px] font-semibold">
            Figures, recalculated from the source rows
          </h3>
          <dl className="divide-y divide-border border-t-2 border-foreground">
            {answer.figures.map((figure) => (
              <div
                key={figure.ref}
                className="flex flex-col justify-between gap-x-6 gap-y-1 px-3 py-3 sm:flex-row"
              >
                <dt className="text-[15px]">
                  {figure.label}
                  <span className="mt-0.5 block text-[13px] text-muted">
                    {figure.operation.charAt(0).toUpperCase() +
                      figure.operation.slice(1)}{" "}
                    of {figure.sourceIds.length} source{" "}
                    {figure.sourceIds.length === 1 ? "row" : "rows"}
                    {figure.column ? `, ${figure.column}` : ""}
                  </span>
                </dt>
                <dd className="figure break-words text-[17px] font-semibold">
                  {figure.decimalValue !== undefined
                    ? figure.decimalValue
                    : figure.operation === "count"
                      ? figure.value
                      : formatCents(figure.valueCents ?? 0)}
                  {figure.decimalValue !== undefined && (
                    <span className="ml-2 font-sans text-[13px] font-normal text-muted">
                      no currency given
                    </span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {(answer.analyses ?? []).map((analysis) => (
        <section key={analysis.id} className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-[17px] font-semibold">{analysis.title}</h3>
            <Button
              variant="outline"
              size="sm"
              aria-label={`Download ${analysis.title} as JSON`}
              onClick={() => {
                const url = URL.createObjectURL(
                  new Blob([JSON.stringify(analysis, null, 2)], {
                    type: "application/json",
                  }),
                );
                const a = document.createElement("a");
                a.href = url;
                a.download = "finflow-analysis.json";
                a.click();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
              }}
            >
              Download JSON
            </Button>
          </div>
          <p className="mb-3 mt-1 max-w-[68ch] text-[14px] leading-6 text-muted">
            An AI model wrote the code for this calculation. Check the method,
            the rows it used and the units before you rely on it.
          </p>
          <AnalysisOutput value={analysis.output} />
          {analysis.warnings.length > 0 && (
            <ul className="mt-3 space-y-1 text-[15px] text-warning">
              {analysis.warnings.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          )}
          <details className="mt-4">
            <summary className="min-h-11 py-3 text-[15px] text-accent">
              Method and rows used
            </summary>
            <ul className="mb-4 space-y-1 text-[14px] leading-6 text-muted">
              {analysis.inputs.map((input, i) => (
                <li key={i} className="break-words">
                  {input.filename}, table {input.tableId}: {input.rowCount} of{" "}
                  {input.totalRows} rows, starting at row offset {input.offset}
                </li>
              ))}
            </ul>
            <pre className="code-evidence">
              <code>{analysis.code}</code>
            </pre>
            <p className="mt-2 figure break-all text-[13px] text-muted">
              SHA-256 {analysis.codeHash}
            </p>
          </details>
        </section>
      ))}
      {answer.citations.length > 0 && (
        <details>
          <summary className="min-h-11 py-3 text-[17px] font-semibold">
            Sources{" "}
            <span className="ml-1 font-normal text-muted">{answer.citations.length}</span>
          </summary>
          <ul className="divide-y divide-border">
            {answer.citations.map((citation, i) => (
              <li key={`${citation.sourceId}-${i}`} className="px-3 py-3 text-[15px]">
                <p className="leading-6">
                  {citation.note}
                </p>
                {sourceLink(citation.sourceId) ? (
                  <Link
                    href={sourceLink(citation.sourceId)!}
                    className="text-link inline-flex min-h-11 items-center break-all text-[14px]"
                  >
                    {sourceLabel(citation.sourceId)}
                  </Link>
                ) : (
                  <span className="figure break-all text-[13px]">
                    {citation.sourceId}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
function AnalysisOutput({
  value,
  depth = 0,
}: {
  value: unknown;
  depth?: number;
}) {
  const cell = (entry: unknown) => {
    if (typeof entry === "string" && sourceLink(entry))
      return (
        <Link
          href={sourceLink(entry)!}
          className="text-link"
        >
          {sourceLabel(entry)}
        </Link>
      );
    if (entry !== null && typeof entry === "object")
      return (
        <details>
          <summary className="text-accent">
            Show details
          </summary>
          <pre className="code-evidence">{JSON.stringify(entry, null, 2)}</pre>
        </details>
      );
    return entry === null || entry === undefined ? (
      <span className="text-muted">Empty</span>
    ) : (
      String(entry)
    );
  };
  if (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every((v) => v && typeof v === "object" && !Array.isArray(v))
  ) {
    const columns = Array.from(new Set(value.flatMap((v) => Object.keys(v))));
    const figures = new Set(
      columns.filter((c) => isFigureColumn(value.map((row) => row[c]))),
    );
    return (
      <>
        <div
          className="data-scroll"
          tabIndex={0}
          role="region"
          aria-label="Computed analysis"
        >
          <table className="data-table">
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c} className={figures.has(c) ? "text-right" : undefined}>
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {value.slice(0, 50).map((row, i) => (
                <tr key={i}>
                  {columns.map((c) => (
                    <td key={c} className={figures.has(c) ? "num" : undefined}>
                      {cell(row[c])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {value.length > 50 && (
          <p className="mt-2 text-[14px] text-muted">
            Showing 50 of {value.length} result rows. Download JSON for the full
            result.
          </p>
        )}
      </>
    );
  }
  if (
    value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    depth < 2
  ) {
    return (
      <dl className="divide-y divide-border">
        {Object.entries(value).map(([key, v]) => (
          <div
            key={key}
            className={`flex min-w-0 flex-col gap-1 px-3 py-2.5 ${v === null || typeof v !== "object" ? "sm:flex-row sm:justify-between" : ""}`}
          >
            <dt className="break-words text-[15px] text-muted">{key}</dt>
            <dd
              className={cn(
                "min-w-0 break-words text-[15px]",
                typeof v === "number" && "figure",
              )}
            >
              {v !== null && typeof v === "object" ? (
                <AnalysisOutput value={v} depth={depth + 1} />
              ) : (
                cell(v)
              )}
            </dd>
          </div>
        ))}
      </dl>
    );
  }
  if (Array.isArray(value) && value.length === 0)
    return <p className="text-[15px] text-muted">None.</p>;
  if (value === null || typeof value !== "object")
    return <p className="break-words py-3 text-[15px]">{cell(value)}</p>;
  return (
    <details>
      <summary className="min-h-11 py-3 text-[15px] text-accent">
        Show the full result
      </summary>
      <pre className="code-evidence">{JSON.stringify(value, null, 2)}</pre>
    </details>
  );
}
