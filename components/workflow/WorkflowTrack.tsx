"use client";

import * as React from "react";
import StepCard from "./StepCard";
import type { StepRow, Track } from "@/lib/types";

const PARALLEL_ORDER: Track[] = ["A", "B", "C"];

function byStepNumber(a: StepRow, b: StepRow) {
  return a.step_number - b.step_number;
}

/**
 * Lists the steps in the order they run: files first (tracks A, B, C run side by side), then
 * the main sequence that uses them.
 */
export function WorkflowTrack({ steps }: { steps: StepRow[] }) {
  const mainSteps = steps.filter((s) => s.track === "main").sort(byStepNumber);

  const parallelTracks = PARALLEL_ORDER.map((track) => ({
    track,
    steps: steps.filter((s) => s.track === track).sort(byStepNumber),
  })).filter((g) => g.steps.length > 0);

  const ordered = [...parallelTracks.flatMap((g) => g.steps), ...mainSteps];

  return (
    <ol className="divide-y divide-border border-y border-border">
      {ordered.map((step) => (
        <li key={step.id}>
          <StepCard step={step} />
        </li>
      ))}
    </ol>
  );
}
