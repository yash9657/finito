"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { isFigureColumn } from "@/components/data/numeric";
import type { DataRow, DataSourceMetadata } from "@/lib/data/types";

export function DataLibrary() {
  const params = useSearchParams();
  const sourceParam = params.get("source");
  const tableParam = params.get("table");
  const [sources, setSources] = useState<DataSourceMetadata[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState(params.get("source") ?? "");
  const [tableId, setTableId] = useState(params.get("table") ?? "t0");
  const [offset, setOffset] = useState(0);
  const [preview, setPreview] = useState<{
    columns: string[];
    rows: DataRow[];
    total: number;
    preamble: DataRow[];
    trimmed: boolean;
    offset: number;
  } | null>(null);
  const [previewError, setPreviewError] = useState("");
  const [previewLoading, setPreviewLoading] = useState(false);
  const [linkedSource, setLinkedSource] = useState<DataSourceMetadata | null>(
    null,
  );
  const [linkedError, setLinkedError] = useState("");
  const [removeId, setRemoveId] = useState<string | null>(null);
  const [headerRow, setHeaderRow] = useState("");
  const [hasMore, setHasMore] = useState(false);
  const [catalogOffset, setCatalogOffset] = useState(0);
  const [moreBusy, setMoreBusy] = useState(false);
  const [viewer, setViewer] = useState<{
    id: string;
    canUpload: boolean;
    isAdmin: boolean;
  } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (sourceParam) {
      setSelected(sourceParam);
      setTableId(tableParam ?? "t0");
      setOffset(0);
    }
  }, [sourceParam, tableParam]);
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/data-sources", {
        cache: "no-store",
        signal: AbortSignal.timeout(60_000),
      });
      const body = await response.json();
      if (!response.ok)
        throw new Error(body.error ?? "Files could not be loaded.");
      setSources(body.sources);
      setHasMore(body.hasMore);
      setCatalogOffset(body.sources.length);
      setViewer(body.viewer ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Files could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  const source =
    sources.find((s) => s.id === selected) ??
    (linkedSource?.id === selected ? linkedSource : undefined);
  useEffect(() => {
    setLinkedError("");
    if (!selected || loading || sources.some((s) => s.id === selected)) return;
    const controller = new AbortController();
    void fetch(`/api/data-sources/${selected}`, {
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(60_000)]),
    })
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok)
          throw new Error(body.error ?? "The linked source is unavailable.");
        setLinkedSource(body.source);
      })
      .catch((e) => {
        if (!controller.signal.aborted)
          setLinkedError(
            e instanceof Error
              ? e.message
              : "The linked source is unavailable.",
          );
      });
    return () => controller.abort();
  }, [selected, loading, sources]);
  const table = source?.tables.find((t) => t.id === tableId);
  useEffect(() => {
    if (!selected || !table) {
      setPreview(null);
      return;
    }
    const controller = new AbortController();
    setPreviewLoading(true);
    setPreviewError("");
    setPreview(null);
    void fetch(
      `/api/data-sources/${selected}?preview=1&tableId=${encodeURIComponent(tableId)}&offset=${offset}&limit=25${offset === 0 && params.get("source") === selected && params.get("row") ? `&originalRow=${encodeURIComponent(params.get("row")!)}` : ""}`,
      {
        signal: AbortSignal.any([
          controller.signal,
          AbortSignal.timeout(60_000),
        ]),
      },
    )
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.error ?? "Preview unavailable.");
        return body;
      })
      .then((body) =>
        setPreview({
          columns: body.columns ?? body.table?.columns ?? table.columns,
          rows: body.rows ?? body.table?.rows ?? [],
          total: body.total ?? body.table?.rowCount ?? table.rowCount,
          preamble: body.table?.preamble ?? [],
          trimmed: body.table?.previewTruncated ?? false,
          offset: body.table?.offset ?? offset,
        }),
      )
      .catch((e) => {
        if (!controller.signal.aborted)
          setPreviewError(
            e instanceof Error ? e.message : "Preview unavailable.",
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setPreviewLoading(false);
      });
    return () => controller.abort();
  }, [selected, tableId, offset, table, params]);

  async function more() {
    setMoreBusy(true);
    try {
      const res = await fetch(
        `/api/data-sources?offset=${catalogOffset}&limit=100`,
        { signal: AbortSignal.timeout(60_000) },
      );
      const body = await res.json();
      if (!res.ok)
        throw new Error(body.error ?? "More files could not be loaded.");
      setSources((current) => [...current, ...body.sources]);
      setHasMore(body.hasMore);
      setCatalogOffset((current) => current + body.sources.length);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "More files could not be loaded.",
      );
    } finally {
      setMoreBusy(false);
    }
  }
  async function upload(file: File) {
    if (busy) return;
    if (file.size > 20 * 1024 * 1024) {
      setError("This file is larger than 20 MB. Split it into smaller files.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    const form = new FormData();
    form.append("file", file);
    if (headerRow !== "") {
      const row = Number(headerRow);
      if (!Number.isInteger(row) || row < 0 || row > 20000) {
        setBusy(false);
        setError(
          "Header row must be a whole number from 0 to 20,000. Use 0 for a file without headers.",
        );
        return;
      }
      form.append("headerRows", JSON.stringify({ t0: row === 0 ? null : row }));
    }
    try {
      const res = await fetch("/api/data-sources", {
        method: "POST",
        signal: AbortSignal.timeout(60_000),
        body: form,
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Upload failed. Try again.");
      setSelected(body.source.id);
      setTableId(body.source.tables[0]?.id ?? "t0");
      setOffset(0);
      await load();
      setNotice(`${file.name} is ready to inspect and use in a question.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed. Try again.");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }
  async function remove() {
    if (!removeId || busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/data-sources/${removeId}`, {
        method: "DELETE",
        signal: AbortSignal.timeout(60_000),
      });
      if (!res.ok) {
        const body = await res.json();
        throw new Error(body.error ?? "Could not remove this file.");
      }
      if (selected === removeId) setSelected("");
      setRemoveId(null);
      setNotice(
        "File removed. Earlier answers may still contain excerpts from it.",
      );
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not remove this file.");
    } finally {
      setBusy(false);
    }
  }
  const figures = new Set(
    preview?.columns.filter((c) =>
      isFigureColumn(preview.rows.map((row) => row.values[c])),
    ),
  );
  return (
    <div className="page-container space-y-8">
      <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="page-title">Your data</h1>
          <p className="page-description">
            The files people here can ask questions about.
          </p>
        </div>
        <Link
          href="/investigations"
          className="text-link inline-flex min-h-11 items-center text-[15px]"
        >
          Ask a question about them
        </Link>
      </header>
      {!loading && viewer && !viewer.canUpload && (
        <p className="text-[15px] text-muted">
          You can read these files. An administrator or analyst can upload new
          ones.
        </p>
      )}
      <section
        className="rounded-lg bg-card-hover p-5 sm:p-7"
        aria-label="Upload data"
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-2xl">
            <h2 className="section-title">Upload a file</h2>
            <p
              id="file-help"
              className="mt-2 max-w-[64ch] text-[15px] leading-6 text-muted"
            >
              CSV, TSV, XLSX, XLS, JSON, JSONL, TXT, MD or PDF, up to 20 MB. A
              PDF has to contain text, so scanned pages cannot be read.
            </p>
          </div>
          <div className="shrink-0">
            <input
              ref={fileRef}
              type="file"
              className="sr-only"
              aria-label="Upload a data file"
              aria-describedby="file-help"
              accept=".csv,.tsv,.xlsx,.xls,.json,.jsonl,.ndjson,.txt,.md,.pdf"
              disabled={busy || !viewer?.canUpload}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void upload(file);
              }}
            />
            <Button
              variant="accent"
              disabled={busy || !viewer?.canUpload}
              onClick={() => fileRef.current?.click()}
            >
              {busy ? "Working…" : "Choose a file"}
            </Button>
          </div>
        </div>
        <details className="mt-2">
          <summary className="min-h-11 py-3 text-[15px] text-accent">
            Set the header row yourself
          </summary>
          <label className="mt-1 flex max-w-md flex-col gap-1.5 text-[15px] font-semibold">
            Header row in the first table
            <input
              type="number"
              min="0"
              max="20000"
              inputMode="numeric"
              value={headerRow}
              onChange={(e) => setHeaderRow(e.target.value)}
              placeholder="Detect automatically"
              className="field-control font-normal"
              disabled={busy}
            />
            <span className="text-[14px] font-normal leading-6 text-muted">
              Leave it blank to detect it. Use 0 if there is no header. Other
              sheets are always detected.
            </span>
          </label>
        </details>
      </section>
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 text-[15px] text-error"
        >
          <p>{error}</p>
          <Button variant="outline" onClick={() => void load()}>
            Try again
          </Button>
        </div>
      )}
      {notice && (
        <p role="status" className="text-[15px] font-semibold text-accent">
          {notice}
        </p>
      )}
      <div className="workspace-split">
        <section aria-labelledby="files-heading" className="min-w-0">
          <h2 id="files-heading" className="section-title mb-3">
            Files{" "}
            <span className="ml-1 font-normal text-muted">{sources.length}</span>
          </h2>
          {loading && (
            <p role="status" className="py-6 text-[15px] text-muted">
              Loading files…
            </p>
          )}
          {!loading && !sources.length && (
            <p className="border-t-2 border-foreground px-3 py-5 text-[15px] leading-6 text-muted">
              No files yet. Files you upload to a workflow can be used in
              questions without adding them here.
            </p>
          )}
          {sources.length > 0 && (
          <div className="divide-y divide-border border-t-2 border-foreground">
            {sources.map((item) => (
              <button
                type="button"
                key={item.id}
                aria-pressed={selected === item.id}
                onClick={() => {
                  setSelected(item.id);
                  setTableId(item.tables[0]?.id ?? "t0");
                  setOffset(0);
                }}
                className={`block w-full px-3 py-3.5 text-left focus-visible:outline-offset-[-2px] ${selected === item.id ? "bg-card-hover" : "hover:bg-card-hover"}`}
              >
                <span className="block min-w-0">
                  <span
                    className={`block text-[15px] leading-5 [overflow-wrap:anywhere] ${selected === item.id ? "font-bold" : "font-semibold"}`}
                  >
                    {item.filename}
                  </span>
                  <span className="mt-1 block text-[14px] text-muted">
                    {item.tables.length}{" "}
                    {item.tables.length === 1 ? "table" : "tables"},{" "}
                    {item.tables
                      .reduce((n, t) => n + t.rowCount, 0)
                      .toLocaleString()}{" "}
                    rows
                  </span>
                  {item.warnings.length > 0 && (
                    <span className="block text-[14px] text-warning">
                      Has import notes
                    </span>
                  )}
                </span>
              </button>
            ))}
          </div>
          )}
          {hasMore && (
            <Button
              variant="ghost"
              disabled={moreBusy}
              onClick={() => void more()}
              className="mt-3"
            >
              {moreBusy ? "Loading…" : "Load more files"}
            </Button>
          )}
        </section>
        <section className="min-w-0" aria-label="Source preview">
          {linkedError && (
            <p role="alert" className="mb-4 text-[15px] text-error">
              {linkedError}
            </p>
          )}
          {!source ? (
            <p className="max-w-[56ch] text-[15px] leading-6 text-muted">
              {sources.length > 0 || loading
                ? "Choose a file to see its rows, with the row numbers it had in the original."
                : "When you add a file, its rows show here with the row numbers they had in the original."}
            </p>
          ) : (
            <>
              <div className="mb-5 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="section-title [overflow-wrap:anywhere]">
                    {source.filename}
                  </h2>
                  <p className="mt-1 text-[14px] text-muted">
                    {source.format.toUpperCase()},{" "}
                    {(source.byteSize / 1024).toLocaleString(undefined, {
                      maximumFractionDigits: 1,
                    })}{" "}
                    KB
                  </p>
                </div>
                {(viewer?.isAdmin || source.createdBy === viewer?.id) && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="shrink-0"
                    aria-label={`Remove ${source.filename}`}
                    onClick={() => setRemoveId(source.id)}
                  >
                    Remove
                  </Button>
                )}
              </div>
              {removeId === source.id && (
                <div className="mb-6 rounded-md bg-card-hover p-4">
                  <p className="max-w-[64ch] text-[15px] leading-6">
                    Remove this file? New questions will not be able to read it.
                    Earlier answers keep the results they already recorded.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      variant="destructive"
                      disabled={busy}
                      onClick={() => void remove()}
                    >
                      Remove file
                    </Button>
                    <Button
                      variant="outline"
                      disabled={busy}
                      onClick={() => setRemoveId(null)}
                    >
                      Keep file
                    </Button>
                  </div>
                </div>
              )}
              {source.warnings.length > 0 && (
                <details open className="mb-5">
                  <summary className="py-2 text-[15px] font-semibold text-warning">
                    Import notes
                  </summary>
                  <ul className="space-y-1.5 pl-4 text-[14px] leading-6 text-muted [overflow-wrap:anywhere]">
                    {source.warnings.map((warning, i) => (
                      <li key={i}>{warning}</li>
                    ))}
                  </ul>
                </details>
              )}
              <label className="mb-3 flex max-w-md flex-col gap-1.5 text-[15px] font-semibold">
                Table or sheet
                <select
                  className="field-control font-normal"
                  value={tableId}
                  onChange={(e) => {
                    setTableId(e.target.value);
                    setOffset(0);
                  }}
                >
                  {source.tables.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.rowCount.toLocaleString()} rows)
                    </option>
                  ))}
                </select>
              </label>
              {table && (
                <p className="mb-3 text-[14px] leading-6 text-muted">
                  {table.columns.length} columns.{" "}
                  {table.headerRow
                    ? `The header was found in row ${table.headerRow}.`
                    : "No header was found, so the column names are made up."}
                  {table.preambleRowCount
                    ? ` ${table.preambleRowCount} rows above it were kept.`
                    : ""}
                </p>
              )}
              {previewError && (
                <p role="alert" className="py-5 text-[15px] text-error">
                  {previewError}
                </p>
              )}
              {previewLoading && (
                <p role="status" className="py-5 text-[15px] text-muted">
                  Reading source rows…
                </p>
              )}
              {preview && (
                <>
                  {preview.preamble.length > 0 && (
                    <details className="mb-4">
                      <summary className="min-h-11 py-3 text-[15px] text-accent">
                        Rows above the header
                      </summary>
                      <div className="space-y-2">
                        {preview.preamble.map((row) => (
                          <p
                            key={row.sourceId}
                            className="break-words text-[14px] leading-6"
                          >
                            <span className="figure mr-3 text-[13px] text-muted">
                              {row.originalRow}
                            </span>
                            {Object.values(row.values)
                              .filter((v) => v !== null && v !== "")
                              .map(String)
                              .join(", ")}
                          </p>
                        ))}
                      </div>
                    </details>
                  )}
                  {preview.trimmed && (
                    <p className="mb-3 text-[14px] text-warning">
                      Long cells are cut short here. Questions use the full
                      values.
                    </p>
                  )}
                  <div
                    className="data-scroll"
                    tabIndex={0}
                    role="region"
                    aria-label="Source rows"
                  >
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th className="num">Row</th>
                          {preview.columns.map((c, i) => (
                            <th
                              key={i}
                              className={figures.has(c) ? "text-right" : undefined}
                            >
                              {c}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {preview.rows.map((row) => (
                          <tr
                            key={row.sourceId}
                            className={
                              params.get("source") === source.id &&
                              Number(params.get("row")) === row.originalRow
                                ? "is-cited"
                                : undefined
                            }
                          >
                            <td className="num row-number">
                              {row.originalRow}
                            </td>
                            {preview.columns.map((c, i) => (
                              <td
                                key={i}
                                className={figures.has(c) ? "num" : undefined}
                              >
                                {String(row.values[c] ?? "")}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-[14px] text-muted">
                    <span>
                      {preview.total
                        ? `${preview.offset + 1} to ${Math.min(preview.offset + preview.rows.length, preview.total)} of ${preview.total.toLocaleString()} rows`
                        : "No rows"}
                    </span>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={preview.offset === 0}
                        onClick={() =>
                          setOffset(Math.max(0, preview.offset - 25))
                        }
                      >
                        Previous
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={preview.offset + 25 >= preview.total}
                        onClick={() => setOffset(preview.offset + 25)}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
