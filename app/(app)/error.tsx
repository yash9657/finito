"use client";
import { Button } from "@/components/ui/button";

export default function WorkspaceError({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div role="alert" className="page-container">
      <h1 className="page-title">This page did not load</h1>
      <p className="page-description mb-6">
        Your data has not been changed. Check your connection and try again. If
        it keeps happening, tell your workspace administrator.
      </p>
      <Button onClick={reset} variant="accent">
        Try again
      </Button>
    </div>
  );
}
