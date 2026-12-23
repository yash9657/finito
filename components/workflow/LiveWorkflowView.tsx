"use client";

import * as React from "react";
import { WorkflowTrack } from "./WorkflowTrack";
import type { StepRow } from "@/lib/types";

/**
 * Left-panel execution trace. Renders the grouped, track-aware step list
 * (§11.5). Composes WorkflowTrack; the parent grid owns width/scroll.
 */
export function LiveWorkflowView({ steps }: { steps: StepRow[] }) {
  return (
    <section className="min-w-0">
      <h2 className="section-title mb-4">Steps</h2>
      {steps.length === 0 ? (
        <p className="text-[15px] text-muted">
          No step has started. They are listed here once the run begins.
        </p>
      ) : (
        <WorkflowTrack steps={steps} />
      )}
    </section>
  );
}
