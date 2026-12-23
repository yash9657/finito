import type { Metadata } from "next";
import { getCurrentProfile } from "@/lib/auth";
import ApprovalsManager from "@/components/settings/ApprovalsManager";

export const metadata: Metadata = { title: "Approval controls" };

/**
 * Settings → Approvals (Plan 3 §6) — server shell. Resolves the caller's role to gate the
 * mutating UI (the API enforces regardless); the policy and the standing grants are
 * fetched client-side from /api/approvals/*.
 */
export default async function ApprovalsSettingsPage() {
  const isAdmin = (await getCurrentProfile())?.role === "admin";

  return (
    <div className="page-container min-w-0">
      <header className="mb-8">
        <h1 className="page-title">Approval controls</h1>
        <p className="page-description">
          Who can authorize a payment, and the limits nobody can go over.
          Authorizing here is a record. FinFlow does not send payments.
          {!isAdmin &&
            " Only an administrator can change this."}
        </p>
      </header>

      <ApprovalsManager isAdmin={isAdmin} />
    </div>
  );
}
