"use client";

import { useEffect, useState } from "react";

const GIVE_UP_AFTER_MS = 12_000;

/**
 * Stands in for the Clerk form, at the same size, until Clerk has drawn it. If Clerk's script is
 * blocked or very slow it says so instead of waiting forever.
 */
export function FormFallback({
  title,
  subtitle,
  form,
  rows,
}: {
  title: string;
  subtitle: string;
  /** Names the form in messages, for example "sign-in form". */
  form: string;
  /** Fields per row, matching what Clerk is about to draw. */
  rows: number[];
}) {
  const [late, setLate] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setLate(true), GIVE_UP_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="auth-fallback">
      <h1>{title}</h1>
      <p>{subtitle}</p>
      {/* One live region that persists, so the change of message is announced. */}
      <div role="status" className={late ? "auth-late" : "sr-only"}>
        {late ? (
          <>
            <p>
              The {form} has not loaded. It comes from Clerk, our sign-in provider, and a slow
              connection or a content blocker can stop it.
            </p>
            <button type="button" onClick={() => window.location.reload()}>
              Reload the page
            </button>
          </>
        ) : (
          `Loading the ${form}`
        )}
      </div>
      <noscript>
        <p className="auth-late">The {form} needs JavaScript. Turn it on and reload the page.</p>
      </noscript>
      {!late && (
        <div className="auth-ghost" aria-hidden="true">
          <span className="auth-ghost-control" />
          <span className="auth-ghost-rule" />
          {rows.map((fields, row) => (
            <div key={row} className="auth-ghost-row">
              {Array.from({ length: fields }, (_, field) => (
                <span key={field} className="auth-ghost-control" />
              ))}
            </div>
          ))}
          <span className="auth-ghost-control is-primary" />
        </div>
      )}
    </div>
  );
}
