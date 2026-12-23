"use client";

import * as React from "react";
import { ChevronRight } from "lucide-react";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { shortHash } from "@/lib/format";
import type { StepRow, StepStatus } from "@/lib/types";

const STEP_STATUS: Record<
  StepStatus,
  { label: string; variant: NonNullable<BadgeProps["variant"]> }
> = {
  pending: { label: "Not started", variant: "muted" },
  running: { label: "Running", variant: "running" },
  awaiting_approval: { label: "Waiting", variant: "waiting" },
  complete: { label: "Done", variant: "accent" },
  error: { label: "Failed", variant: "error" },
};

function Section({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1">
      <h3 className="text-[13px] font-semibold tracking-normal text-muted">
        {label}
      </h3>
      {children}
    </div>
  );
}

function pretty(value: unknown): string {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

export default function StepCard({ step }: { step: StepRow }) {
  const [open, setOpen] = React.useState(step.status === "running");
  const prevStatus = React.useRef<StepStatus>(step.status);

  // Auto-expand when a step transitions into `running` across polls.
  React.useEffect(() => {
    if (step.status === "running" && prevStatus.current !== "running") {
      setOpen(true);
    }
    prevStatus.current = step.status;
  }, [step.status]);

  // A provenance footer shows once a provider actually ran (D-P14). Deterministic steps
  // and the skip-adjudication path leave provider_used null.
  const hasProvenance =
    step.provider_used !== null && step.provider_used !== undefined;
  const hasInput =
    step.input_snapshot !== null && step.input_snapshot !== undefined;
  const hasOutput = step.output !== null && step.output !== undefined;
  const hasSources = Array.isArray(step.sources) && step.sources.length > 0;
  const hasReasoning = !!step.agent_reasoning;

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={open ? `step-${step.id}` : undefined}
        className="flex min-h-12 w-full items-center gap-2 px-1 py-2.5 text-left text-[15px] hover:bg-card-hover focus-visible:outline-offset-[-2px]"
      >
        <ChevronRight
          aria-hidden="true"
          className={cn(
            "h-4 w-4 shrink-0 text-muted transition-transform",
            open && "rotate-90",
          )}
        />
        <span className="min-w-0 flex-1">{step.name}</span>
        <Badge variant={STEP_STATUS[step.status].variant} className="shrink-0">
          {STEP_STATUS[step.status].label}
        </Badge>
      </button>

      {open && (
        <div
          id={`step-${step.id}`}
          className="space-y-4 pb-5 pl-7 pr-1 pt-1 text-[14px] leading-relaxed"
        >
          {hasReasoning && (
            <Section label="Reasoning">
              <p className="whitespace-pre-wrap text-foreground">
                {step.agent_reasoning}
              </p>
            </Section>
          )}

          {hasInput && (
            <Section label="Input">
              <pre className="code-evidence max-h-48">
                {pretty(step.input_snapshot)}
              </pre>
            </Section>
          )}

          {hasOutput && (
            <Section label="Output">
              <pre className="code-evidence max-h-64">
                {pretty(step.output)}
              </pre>
            </Section>
          )}

          {hasSources && (
            <Section label="Sources">
              <ul className="space-y-0.5">
                {step.sources!.map((s, i) => (
                  <li key={i} className="[overflow-wrap:anywhere]">
                    <span className="font-semibold">{s.file}</span>
                    <span className="text-muted">: {s.note}</span>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {!hasReasoning && !hasInput && !hasOutput && !hasSources && (
            <p className="text-muted">No details recorded for this step.</p>
          )}

          {hasProvenance && (
            <div className="figure flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted">
              <span className="[overflow-wrap:anywhere]">
                {step.provider_used} {step.model}
              </span>
              {step.tokens_in !== null && step.tokens_out !== null && (
                <span>
                  {step.tokens_in.toLocaleString("en-US")} tokens in,{" "}
                  {step.tokens_out.toLocaleString("en-US")} out
                </span>
              )}
              {step.latency_ms !== null && (
                <span>{(step.latency_ms / 1000).toFixed(1)}s</span>
              )}
              {step.input_hash && (
                <span>Input hash {shortHash(step.input_hash)}</span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
