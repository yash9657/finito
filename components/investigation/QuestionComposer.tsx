"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Paperclip } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { DataSourceMetadata } from "@/lib/data/types";

export function QuestionComposer({
  parentId,
  sourceIds,
  disabled = false,
  initialQuestion = "",
}: {
  parentId?: string;
  sourceIds?: string[] | null;
  disabled?: boolean;
  initialQuestion?: string;
}) {
  const router = useRouter();
  const [question, setQuestion] = useState(initialQuestion);
  const [sources, setSources] = useState<DataSourceMetadata[]>([]);
  const [selected, setSelected] = useState<string[]>(sourceIds ?? []);
  const [loadingFiles, setLoadingFiles] = useState(true);
  const [fileError, setFileError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [catalogOffset, setCatalogOffset] = useState(0);
  const [moreBusy, setMoreBusy] = useState(false);
  useEffect(() => {
    setQuestion(initialQuestion);
  }, [initialQuestion]);
  useEffect(() => {
    const controller = new AbortController();
    setLoadingFiles(true);
    setFileError("");
    void fetch("/api/data-sources", {
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(60_000)]),
      cache: "no-store",
    })
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) throw new Error(body.error ?? "Files are unavailable.");
        setHasMore(body.hasMore);
        setCatalogOffset(body.sources.length);
        return body.sources as DataSourceMetadata[];
      })
      .then(async (files) => {
        const missing = (sourceIds ?? []).filter(
          (id) => !files.some((file) => file.id === id),
        );
        const inherited = await Promise.all(
          missing.map(async (id) => {
            const res = await fetch(`/api/data-sources/${id}`, {
              signal: AbortSignal.any([
                controller.signal,
                AbortSignal.timeout(60_000),
              ]),
            });
            const body = await res.json();
            // Deleted sources remain visible so a follow-up can deliberately deselect them.
            return res.ok
              ? (body.source as DataSourceMetadata)
              : ({
                  id,
                  filename: "Unavailable earlier file",
                  tables: [],
                  warnings: [],
                } as unknown as DataSourceMetadata);
          }),
        );
        setSources([...inherited, ...files]);
        setSelected(sourceIds ?? []);
      })
      .catch((e) => {
        if (!controller.signal.aborted)
          setFileError(
            e instanceof Error ? e.message : "Files are unavailable.",
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingFiles(false);
      });
    return () => controller.abort();
  }, [sourceIds, loadAttempt]);
  async function loadMore() {
    setMoreBusy(true);
    try {
      const res = await fetch(
        `/api/data-sources?offset=${catalogOffset}&limit=100`,
        { signal: AbortSignal.timeout(60_000) },
      );
      const body = await res.json();
      if (!res.ok)
        throw new Error(body.error ?? "More files could not be loaded.");
      setSources((current) => [
        ...current,
        ...body.sources.filter(
          (item: DataSourceMetadata) =>
            !current.some((source) => source.id === item.id),
        ),
      ]);
      setHasMore(body.hasMore);
      setCatalogOffset((current) => current + body.sources.length);
    } catch (e) {
      setFileError(
        e instanceof Error ? e.message : "More files could not be loaded.",
      );
    } finally {
      setMoreBusy(false);
    }
  }
  async function submit() {
    if (submitting || disabled || loadingFiles || fileError) return;
    if (question.trim().length < 8) {
      setError("Add a little more detail, at least 8 characters.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/investigations", {
        method: "POST",
        signal: AbortSignal.timeout(60_000),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: question.trim(),
          parentId,
          sourceIds: selected,
        }),
      });
      const body = await res.json();
      if (!res.ok || !body.id)
        throw new Error(
          body.error ?? "Could not start this question. Try again.",
        );
      router.push(`/investigations/${body.id}`);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Could not start this question. Try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }
  return (
    <form
      className="question-composer"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <label
        htmlFor={parentId ? "follow-up" : "new-question"}
        className="mb-2 block text-[17px] font-semibold"
      >
        {parentId
          ? "Ask a follow-up"
          : "Your question"}
      </label>
      <Textarea
        id={parentId ? "follow-up" : "new-question"}
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        maxLength={8000}
        rows={4}
        disabled={disabled || submitting}
        placeholder={
          parentId
            ? "For example: leave out the disputed invoices and total it again"
            : "For example: which vendors have balances past due at June 30?"
        }
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            void submit();
          }
        }}
        className="resize-y border-0 bg-transparent p-0 text-[17px] leading-7 sm:text-[17px] focus-visible:outline-none disabled:bg-transparent"
      />
      <details className="mt-3 border-t border-border pt-2">
        <summary className="flex min-h-11 cursor-pointer items-center gap-2 text-[15px]">
          <Paperclip size={17} aria-hidden="true" />
          {loadingFiles
            ? "Loading files…"
            : selected.length ? `${selected.length} ${selected.length === 1 ? "file" : "files"} selected` : "No files chosen"}
          <span className="ml-auto shrink-0 text-accent underline underline-offset-4">
            Choose files
          </span>
        </summary>
        <p className="mb-2 mt-1 max-w-[64ch] text-[14px] leading-6 text-muted">
          Pick up to ten files for it to read. It can also search the workspace
          for older questions and files. Follow-ups keep the same files.
        </p>
        {sources.length > 0 && (
          <div className="max-h-64 overflow-y-auto">
            {sources.map((source) => (
              <label
                key={source.id}
                className="flex min-h-11 cursor-pointer items-start gap-3 py-2.5 text-[15px]"
              >
                <input
                  type="checkbox"
                  className="mt-0.5 size-5 shrink-0 accent-accent"
                  checked={selected.includes(source.id)}
                  disabled={
                    disabled ||
                    submitting ||
                    (!selected.includes(source.id) && selected.length >= 10)
                  }
                  onChange={(e) =>
                    setSelected((s) =>
                      e.target.checked
                        ? [...s, source.id]
                        : s.filter((id) => id !== source.id),
                    )
                  }
                />
                <span className="min-w-0 break-words">
                  {source.filename}
                  <span className="ml-2 text-[13px] text-muted">
                    {source.tables.length}{" "}
                    {source.tables.length === 1 ? "table" : "tables"}
                  </span>
                </span>
              </label>
            ))}
          </div>
        )}
        {hasMore && (
          <Button
            variant="ghost"
            disabled={moreBusy}
            onClick={() => void loadMore()}
          >
            {moreBusy ? "Loading…" : "Load more files"}
          </Button>
        )}
        <Link
          href="/data"
          className="text-link inline-flex min-h-11 items-center text-[15px]"
        >
          Upload or inspect files
        </Link>
      </details>
      {fileError && (
        <div
          role="alert"
          className="mt-3 flex flex-wrap items-center gap-3 text-[15px] text-error"
        >
          <p>{fileError}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setLoadAttempt((n) => n + 1)}>
            Try again
          </Button>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 text-[15px] text-error">
          {error}
        </p>
      )}
      <div className="mt-4 flex flex-col-reverse justify-between gap-4 sm:flex-row sm:items-center">
        <p className="max-w-[52ch] text-[14px] leading-6 text-muted">
          {disabled
            ? "You can ask a follow-up when this one finishes."
            : "It reads the files, runs calculations and lists its sources. It takes up to 20 steps."}
        </p>
        <Button
          type="submit"
          variant="accent"
          disabled={
            submitting ||
            disabled ||
            loadingFiles ||
            !!fileError ||
            question.trim().length < 8
          }
          className="shrink-0"
        >
          {submitting
            ? "Starting…"
            : parentId
              ? "Ask follow-up"
              : "Ask question"}
        </Button>
      </div>
    </form>
  );
}
