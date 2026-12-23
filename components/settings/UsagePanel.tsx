"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PROVIDER_META } from "@/components/settings/providerMeta";
import type { ProviderIdValue } from "@/lib/types";

interface UsageRow {
  provider: string;
  model: string;
  calls: number;
  tokensIn: number;
  tokensOut: number;
}
interface UsageMonth {
  month: string;
  rows: UsageRow[];
}
const num = (n: number) => n.toLocaleString("en-US");
function monthLabel(month: string) {
  const date = new Date(`${month}-01T00:00:00Z`);
  return Number.isNaN(date.getTime())
    ? month
    : new Intl.DateTimeFormat("en-US", {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }).format(date);
}

export default function UsagePanel() {
  const [months, setMonths] = React.useState<UsageMonth[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [attempt, setAttempt] = React.useState(0);
  React.useEffect(() => {
    setError(null);
    const controller = new AbortController();
    fetch("/api/llm/usage", { signal: controller.signal })
      .then(async (r) => {
        if (!r.ok) throw new Error("Usage unavailable");
        return r.json();
      })
      .then((body: { months?: UsageMonth[] }) => {
        if (!controller.signal.aborted) setMonths(body.months ?? []);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError(
            "Unable to load model usage. Check your connection and try again.",
          );
      });
    return () => controller.abort();
  }, [attempt]);
  if (error)
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center gap-3 text-[15px] text-error"
      >
        {error}
        <Button variant="outline" onClick={() => setAttempt((a) => a + 1)}>
          Try again
        </Button>
      </div>
    );
  if (months === null)
    return (
      <p role="status" className="text-[15px] text-muted">
        Loading model usage…
      </p>
    );
  if (months.length === 0)
    return (
      <p className="py-4 text-[15px] leading-6 text-muted">
        No model has been used yet.
      </p>
    );
  return (
    <div className="space-y-8">
      {months.slice(0, 2).map((m) => (
        <section key={m.month}>
          <h3 className="mb-1 text-[17px] font-semibold">{monthLabel(m.month)}</h3>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Model</TableHead>
                <TableHead className="text-right">Calls</TableHead>
                <TableHead className="text-right">Tokens in</TableHead>
                <TableHead className="text-right">Tokens out</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {m.rows.map((r) => (
                <TableRow key={`${r.provider}:${r.model}`}>
                  <TableCell className="min-w-44">
                    {PROVIDER_META[r.provider as ProviderIdValue]?.label ??
                      r.provider}
                    <span className="figure block break-all text-[13px] text-muted">
                      {r.model}
                    </span>
                  </TableCell>
                  <TableCell className="num">{num(r.calls)}</TableCell>
                  <TableCell className="num">{num(r.tokensIn)}</TableCell>
                  <TableCell className="num">{num(r.tokensOut)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>
      ))}
    </div>
  );
}
