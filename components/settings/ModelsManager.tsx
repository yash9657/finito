"use client";

/**
 * ModelsManager (Plan 2 §6) — client shell for Settings → Models. Fetches configs +
 * step assignments from /api/llm/configs and composes ProviderConfigList,
 * AddProviderDialog, StepModelMatrix, and UsagePanel. The LLM step list is passed in
 * from the server (generated from dag.ts) so it never drifts from the graphs.
 */

import * as React from "react";
import { Button } from "@/components/ui/button";
import ProviderConfigList from "@/components/settings/ProviderConfigList";
import AddProviderDialog from "@/components/settings/AddProviderDialog";
import StepModelMatrix from "@/components/settings/StepModelMatrix";
import UsagePanel from "@/components/settings/UsagePanel";
import type { LlmStepInfo } from "@/lib/agents/dag";
import type { OrgModelConfigPublic } from "@/lib/types";

interface Assignment {
  workflow_type: string;
  step_key: string;
  assigned_provider_config_id: string;
}

export default function ModelsManager({
  isAdmin,
  llmSteps,
}: {
  isAdmin: boolean;
  llmSteps: LlmStepInfo[];
}) {
  const [configs, setConfigs] = React.useState<OrgModelConfigPublic[]>([]);
  const [assignments, setAssignments] = React.useState<Assignment[]>([]);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<OrgModelConfigPublic | null>(
    null,
  );

  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);
  const reload = React.useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch("/api/llm/configs");
      if (!res.ok) throw new Error("Unable to load model settings. Try again.");
      const body = (await res.json()) as {
        configs: OrgModelConfigPublic[];
        stepAssignments: Assignment[];
      };
      setConfigs(body.configs);
      setAssignments(body.stepAssignments);
    } catch {
      setLoadError(
        "Unable to load model settings. Check your connection and try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void reload();
  }, [reload]);

  return (
    <div className="flex flex-col gap-14">
      {loading && (
        <p role="status" className="text-[15px] text-muted">
          Loading models…
        </p>
      )}
      {loadError && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 text-[15px] text-error"
        >
          {loadError}
          <Button onClick={() => void reload()}>Try again</Button>
        </div>
      )}
      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="section-title">Providers</h2>
          {isAdmin && (
            <Button
              variant="accent"
              onClick={() => {
                setEditing(null);
                setDialogOpen(true);
              }}
            >
              Add provider
            </Button>
          )}
        </div>

        <ProviderConfigList
          configs={configs}
          isAdmin={isAdmin}
          onEdit={(c) => {
            setEditing(c);
            setDialogOpen(true);
          }}
          onChanged={reload}
        />
      </section>

      <section>
        <h2 className="section-title mb-2">Which model does what</h2>
        <p className="mb-5 max-w-[68ch] text-[15px] leading-6 text-muted">
          Each step uses the default unless you pick another model for it.
          Changing the default leaves the ones you picked alone. Run a sample
          before you use a new model for a close.
        </p>
        <StepModelMatrix
          llmSteps={llmSteps}
          configs={configs}
          assignments={assignments}
          isAdmin={isAdmin}
          onChanged={reload}
        />
      </section>

      <section>
        <h2 className="mb-2 section-title">Model usage</h2>
        <p className="mb-5 text-[15px] leading-6 text-muted">
          The last two months with any use. For what it cost, see your
          provider’s bill.
        </p>
        <UsagePanel />
      </section>

      <AddProviderDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editing={editing}
        onSaved={reload}
      />
    </div>
  );
}
