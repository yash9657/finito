"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import Link from "next/link";
import FileDropzone from "@/components/workflow/FileDropzone";
import { WORKFLOW_KIND } from "@/components/workflow/status";
import { WORKFLOW_TYPES, type FileType, type WorkflowType } from "@/lib/types";

/* -------------------------------------------------------------------------- */
/* Required files per type (§11.4).                                            */
/* -------------------------------------------------------------------------- */

interface RequiredFile {
  fileType: FileType;
  label: string;
}

interface TypeConfig {
  type: WorkflowType;
  files: RequiredFile[];
}

const TYPE_CONFIG: Record<WorkflowType, TypeConfig> = {
  reconciliation: {
    type: "reconciliation",
    files: [
      {
        fileType: "erp_export",
        label: "ERP export",
      },
      {
        fileType: "bank_statement",
        label: "Bank statement",
      },
    ],
  },
  ap_matching: {
    type: "ap_matching",
    files: [
      {
        fileType: "po",
        label: "Purchase orders",
      },
      {
        fileType: "invoice",
        label: "Invoices",
      },
    ],
  },
  fpa_commentary: {
    type: "fpa_commentary",
    files: [
      { fileType: "budget", label: "Budget" },
      {
        fileType: "actuals",
        label: "Actuals",
      },
    ],
  },
};

function isWorkflowType(v: string | null): v is WorkflowType {
  return v !== null && (WORKFLOW_TYPES as readonly string[]).includes(v);
}

type Stage = 1 | 2 | 3;

/** Info captured when a FileDropzone reports a successful upload (best-effort). */
interface UploadedInfo {
  filename?: string;
  sizeBytes?: number;
  sha256?: string;
}

export default function NewWorkflowPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const preselected = searchParams.get("type");

  const [stage, setStage] = React.useState<Stage>(1);
  const [selectedType, setSelectedType] = React.useState<WorkflowType>(
    isWorkflowType(preselected) ? preselected : "reconciliation",
  );
  const [workflowId, setWorkflowId] = React.useState<string | null>(null);
  const [uploaded, setUploaded] = React.useState<
    Partial<Record<FileType, UploadedInfo>>
  >({});

  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  // Set when /run returns "No LLM provider configured" so we can link to Settings → Models.
  const [needsProvider, setNeedsProvider] = React.useState(false);

  const config = TYPE_CONFIG[selectedType];
  const requiredTypes = config.files.map((f) => f.fileType);
  const allUploaded = requiredTypes.every((ft) => uploaded[ft] !== undefined);

  /* --- Stage 1 → 2: create the workflow row so uploads have an id (§11.4). --- */
  async function enterUploads() {
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/workflows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: selectedType }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(body?.error ?? "Failed to create workflow");
      }
      const { id } = (await res.json()) as { id: string };
      setWorkflowId(id);
      setUploaded({});
      setStage(2);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create workflow");
    } finally {
      setBusy(false);
    }
  }

  /* --- Stage 3: launch the run, then jump to the live view (§11.4). --- */
  async function launch() {
    if (!workflowId || busy) return;
    setNeedsProvider(false);
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/workflows/${workflowId}/run`, {
        method: "POST",
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        const message = body?.error ?? "Failed to launch workflow";
        // The run route returns 400 with this message when no provider resolves (D-P4).
        if (res.status === 400 && /provider configured/i.test(message)) {
          setNeedsProvider(true);
          setBusy(false);
          return;
        }
        throw new Error(message);
      }
      router.push(`/workflows/${workflowId}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to launch workflow");
      setBusy(false);
    }
  }

  const kind = WORKFLOW_KIND[selectedType];

  return (
    <div className="page-container">
      <div className="max-w-3xl">
        <h1 className="page-title">
          {stage === 1 ? "New workflow" : `New ${kind.name.toLowerCase()}`}
        </h1>
        <StageIndicator stage={stage} />

        {error && (
          <p role="alert" className="mb-6 text-[15px] font-semibold text-error">
            {error}
          </p>
        )}

        {/* Stage 1: which job to run */}
        {stage === 1 && (
          <>
            <div className="divide-y divide-border border-y border-border">
              {WORKFLOW_TYPES.map((t) => {
                const active = selectedType === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setSelectedType(t)}
                    className={cn(
                      "grid w-full grid-cols-[22px_minmax(0,1fr)] gap-4 px-4 py-5 text-left transition-colors",
                      active ? "bg-card-hover" : "hover:bg-card-hover",
                    )}
                    aria-pressed={active}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "mt-0.5 h-5 w-5 rounded-full border-2",
                        active
                          ? "border-accent bg-accent shadow-[inset_0_0_0_3px_var(--background)]"
                          : "border-field",
                      )}
                    />
                    <span>
                      <span className="block text-[18px] font-semibold leading-6">
                        {WORKFLOW_KIND[t].name}
                      </span>
                      <span className="mt-1 block text-[15px] leading-6 text-muted">
                        {WORKFLOW_KIND[t].description}
                      </span>
                      <span className="mt-1 block text-[15px] leading-6">
                        You need: {WORKFLOW_KIND[t].files}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="mt-6 flex justify-end">
              <Button variant="accent" onClick={enterUploads} disabled={busy}>
                {busy ? "Setting up…" : "Continue to files"}
              </Button>
            </div>
          </>
        )}

        {/* Stage 2: uploads */}
        {stage === 2 && workflowId && (
          <>
            <p className="mb-7 max-w-[64ch] text-[16px] leading-6 text-muted">
              Both files should cover the same entity, currency and period.
              FinFlow checks the columns now. Compare the totals with your
              source system before you approve the result.
            </p>
            <div className="grid gap-7">
              {config.files.map((f) => (
                <FileDropzone
                  key={f.fileType}
                  fileType={f.fileType}
                  label={f.label}
                  workflowId={workflowId}
                  initial={uploaded[f.fileType]}
                  onUploaded={(info?: UploadedInfo) =>
                    setUploaded((prev) => ({
                      ...prev,
                      [f.fileType]: info ?? {},
                    }))
                  }
                />
              ))}
            </div>
            <div className="mt-8 flex justify-between gap-3">
              <Button
                variant="outline"
                onClick={() => setStage(1)}
                disabled={busy}
              >
                Back
              </Button>
              <Button
                variant="accent"
                onClick={() => setStage(3)}
                disabled={!allUploaded}
              >
                Check and run
              </Button>
            </div>
          </>
        )}

        {/* Stage 3: confirm and launch */}
        {stage === 3 && workflowId && (
          <>
            <dl className="divide-y divide-border border-y border-border">
              {config.files.map((f) => {
                const info = uploaded[f.fileType];
                return (
                  <div
                    key={f.fileType}
                    className="grid gap-x-6 gap-y-1 px-3 py-4 sm:grid-cols-[180px_minmax(0,1fr)]"
                  >
                    <dt className="text-[15px] text-muted">{f.label}</dt>
                    <dd className="min-w-0">
                      <span className="block font-semibold [overflow-wrap:anywhere]">
                        {info?.filename ?? "Uploaded"}
                      </span>
                      <span className="figure text-[13px] text-muted">
                        {typeof info?.sizeBytes === "number" && (
                          <>{(info.sizeBytes / 1024).toFixed(1)} KB </>
                        )}
                        {info?.sha256 && <>SHA-256 {info.sha256.slice(0, 12)}</>}
                      </span>
                    </dd>
                  </div>
                );
              })}
            </dl>
            <p className="mt-5 max-w-[64ch] text-[16px] leading-6 text-muted">
              You can watch each step while it runs. The result waits for a
              reviewer before it becomes a report.
            </p>

            {needsProvider && (
              <p role="alert" className="mt-5 text-[15px] font-semibold text-error">
                This workspace has no AI model connected, so the run cannot
                start.{" "}
                <Link href="/settings/models" className="text-link">
                  Connect a model
                </Link>
              </p>
            )}

            <div className="mt-8 flex justify-between gap-3">
              <Button
                variant="outline"
                onClick={() => setStage(2)}
                disabled={busy}
              >
                Back
              </Button>
              <Button variant="accent" onClick={launch} disabled={busy}>
                {busy ? "Starting…" : `Run ${kind.name.toLowerCase()}`}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

const STAGE_LABELS: Record<Stage, string> = {
  1: "Choose the job",
  2: "Upload files",
  3: "Check and run",
};

function StageIndicator({ stage }: { stage: Stage }) {
  return (
    <p aria-live="polite" className="mb-7 mt-2 text-[16px] text-muted">
      Step {stage} of 3: {STAGE_LABELS[stage]}
    </p>
  );
}
