"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { QuestionComposer } from "@/components/investigation/QuestionComposer";
import type { Investigation } from "@/lib/types";
const EXAMPLES = [
  "Explore the files and explain their structure and any data-quality issues.",
  "Compare the periods in my workbook and trace the largest changes to source rows.",
  "Which invoices need attention, and what evidence supports each exception?",
];
export function InvestigationList() {
  const [question, setQuestion] = useState("");
  const [items, setItems] = useState<Investigation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/investigations", { cache: "no-store" });
      const body = await res.json();
      if (!res.ok)
        throw new Error(body.error ?? "Conversations could not be loaded.");
      const seen = new Set<string>();
      setItems(
        body.investigations.filter((i: Investigation) => {
          const key = i.conversation_id ?? i.workflow_id;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        }),
      );
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Conversations could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  return (
    <div className="page-container space-y-9">
      <header>
        <h1 className="page-title">Ask your data</h1>
        <p className="page-description">
          Ask about the files in this workspace. Each answer shows the rows and
          calculations behind it.
        </p>
      </header>
      <div className="investigation-start">
        <section className="min-w-0">
          <QuestionComposer initialQuestion={question} />
        </section>
        <aside className="min-w-0">
          <h2 className="mb-1 text-[17px] font-semibold">Questions to try</h2>
          <div className="divide-y divide-border">
            {EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                className="block w-full py-3 text-left text-[15px] leading-6 text-accent hover:underline"
                onClick={() => setQuestion(example)}
              >
                {example}
              </button>
            ))}
          </div>
          <p className="mt-3 text-[15px] leading-6 text-muted">
            File not here yet?{" "}
            <Link className="text-link inline-flex min-h-11 items-center" href="/data">
              Upload it to Your data
            </Link>
          </p>
        </aside>
      </div>
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="section-title">Earlier questions</h2>
          <Link
            href="/settings/memory"
            className="text-link ml-auto mr-3 inline-flex min-h-11 items-center text-[15px]"
          >
            Search history
          </Link>
          <Button
            variant="outline"
            size="icon"
            aria-label="Refresh conversations"
            onClick={() => void load()}
            disabled={loading}
          >
            <RefreshCw size={16} />
          </Button>
        </div>
        {loading && (
          <p role="status" className="py-6 text-[15px] text-muted">
            Loading your questions…
          </p>
        )}
        {error && (
          <p role="alert" className="py-5 text-[15px] text-error">
            {error}
          </p>
        )}
        {!loading && !error && !items.length && (
          <p className="border-t-2 border-foreground px-3 py-6 text-[15px] leading-6 text-muted">
            Nothing asked yet. Your questions are kept here with their sources
            and calculations.
          </p>
        )}
        {items.length > 0 && (
        <div className="divide-y divide-border border-t-2 border-foreground">
          {items.map((item) => (
            <Link
              key={item.workflow_id}
              href={`/investigations/${item.workflow_id}`}
              className="flex flex-col justify-between gap-x-6 gap-y-2 px-3 py-4 hover:bg-card-hover sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <p className="break-words text-[17px] font-semibold leading-6">
                  {item.question}
                </p>
                <p className="mt-1 text-[14px] text-muted">
                  {new Date(item.created_at).toLocaleString("en-US", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                  , {item.turns_used}{" "}
                  {item.turns_used === 1 ? "step" : "steps"}
                </p>
              </div>
              <Badge
                variant={
                  item.status === "running"
                    ? "running"
                    : item.status === "answered"
                      ? "accent"
                      : item.status === "failed"
                        ? "error"
                        : "warning"
                }
                className="w-fit shrink-0"
              >
                {item.status === "running"
                  ? "Working on it"
                  : item.status === "answered"
                    ? "Answered"
                    : item.status === "failed"
                      ? "No answer"
                      : "Partial answer"}
              </Badge>
            </Link>
          ))}
        </div>
        )}
        {items.length > 0 && (
          <p className="mt-3 px-3 text-[13px] text-muted">
            From the latest 50 questions. Search history to find older ones.
          </p>
        )}
      </section>
    </div>
  );
}
