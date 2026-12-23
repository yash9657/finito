import type { Metadata } from "next";
import { getCurrentProfile } from "@/lib/auth";
import ModelsManager from "@/components/settings/ModelsManager";
import { llmStepsForMatrix } from "@/lib/agents/dag";

export const metadata: Metadata = { title: "Models & usage" };

/**
 * Settings → Models (Plan 2 §6) — server shell. Resolves the caller's role (to gate the
 * mutating UI; the API enforces regardless) and hands the client manager the LLM step
 * list generated from dag.ts. All config data is fetched client-side from /api/llm/*.
 */
export default async function ModelsSettingsPage() {
  const isAdmin = (await getCurrentProfile())?.role === "admin";

  const llmSteps = llmStepsForMatrix();

  return (
    <div className="page-container min-w-0">
      <header className="mb-8">
        <h1 className="page-title">Models & usage</h1>
        <p className="page-description">
          Which AI models do the matching, commentary and questions, and how much
          they have been used. API keys are encrypted when saved.
          {!isAdmin &&
            " Only an administrator can change this."}
        </p>
      </header>

      <ModelsManager isAdmin={isAdmin} llmSteps={llmSteps} />
    </div>
  );
}
