"use client";

/**
 * The investigation transcript (Plan 5 §9, G7).
 *
 * The coding-agent terminal-trace analogue, and the thing that makes the feature feel like work
 * being done rather than magic being performed. Three deliberate choices:
 *
 *   1. **Grouped by turn.** `turn_number` exists for this (D-G10). A flat list of forty events is
 *      unreadable; turns are the unit a person actually reasons about.
 *   2. **Tool results collapsed by default.** The full result is on the trail and available on
 *      click, but a 4,000-row payload expanded inline buries the reasoning that surrounds it.
 *   3. **Parallel calls shown as parallel.** `caused_by` pairs each result with its call
 *      (D-G9), so two calls in one turn render side by side rather than as a misleading
 *      sequence. That is the whole reason the column exists.
 */

import { useId, useState } from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { HarnessEvent } from "@/lib/types";

interface Props {
  events: HarnessEvent[];
  live: boolean;
  subscribed: boolean;
}

interface Turn {
  number: number;
  events: HarnessEvent[];
}

/** Group into turns, keeping anything without a turn number in a leading turn 0. */
function toTurns(events: HarnessEvent[]): Turn[] {
  const byTurn = new Map<number, HarnessEvent[]>();
  for (const event of events) {
    const turn = event.turn_number ?? 0;
    const list = byTurn.get(turn);
    if (list) list.push(event);
    else byTurn.set(turn, [event]);
  }
  return [...byTurn.entries()]
    .sort(([a], [b]) => a - b)
    .map(([number, list]) => ({
      number,
      events: list.sort((a, b) => a.sequence_number - b.sequence_number),
    }));
}

export function TranscriptView({ events, live, subscribed }: Props) {
  const turns = toTurns(events);
  const returnsByCause = new Map<string, HarnessEvent>();
  for (const event of events) {
    if (event.event_type === "tool_returned" && event.caused_by)
      returnsByCause.set(event.caused_by, event);
  }

  return (
    <div className="min-w-0 space-y-4">
      <p className="text-[14px] text-muted">
        {/* Said out loud rather than left to guess: a transcript that has quietly stopped
            updating looks identical to one whose run has stalled. */}
        {live
          ? subscribed
            ? "Updating live."
            : "Reconnecting. Checking for updates every 10 seconds."
          : `${events.length} events saved.`}
      </p>

      {turns.map((turn) => (
        <TurnBlock
          key={turn.number}
          turn={turn}
          returnsByCause={returnsByCause}
        />
      ))}

      {live && (
        <p className="py-2 text-[14px] text-running">Working…</p>
      )}
    </div>
  );
}

function TurnBlock({
  turn,
  returnsByCause,
}: {
  turn: Turn;
  returnsByCause: Map<string, HarnessEvent>;
}) {
  const calls = turn.events.filter((e) => e.event_type === "tool_called");
  const reasoning = turn.events.filter(
    (e) => e.event_type === "agent_reasoning",
  );
  const other = turn.events.filter(
    (e) =>
      e.event_type !== "tool_called" &&
      e.event_type !== "tool_returned" &&
      e.event_type !== "agent_reasoning" &&
      e.event_type !== "agent_turn_started",
  );

  if (turn.events.length === 0) return null;

  return (
    <div className="min-w-0 border-t border-border">
      <div className="flex flex-wrap items-center gap-x-3 pb-1 pt-3">
        <span className="text-[15px] font-semibold">
          {turn.number === 0 ? "Preparation" : `Step ${turn.number}`}
        </span>
        {calls.length > 1 && (
          <span className="text-[14px] text-muted">
            {calls.length} tools at once
          </span>
        )}
        <span className="min-w-0 break-all text-[13px] text-muted sm:ml-auto">
          {providerOf(turn.events) ?? ""}
        </span>
      </div>

      <div className="min-w-0 space-y-3 pb-4">
        {reasoning.map((event) => (
          <p
            key={event.id}
            className="whitespace-pre-wrap break-words text-[15px] leading-6"
          >
            {String((event.payload as { text?: string })?.text ?? "")}
          </p>
        ))}

        {calls.length > 0 && (
          <div className="min-w-0 divide-y divide-border">
            {calls.map((call) => (
              <ToolCallCard
                key={call.id}
                call={call}
                result={returnsByCause.get(call.id) ?? null}
              />
            ))}
          </div>
        )}

        {other.map((event) => (
          <SpecialEvent key={event.id} event={event} />
        ))}
      </div>
    </div>
  );
}

function ToolCallCard({
  call,
  result,
}: {
  call: HarnessEvent;
  result: HarnessEvent | null;
}) {
  const [open, setOpen] = useState(false);
  const detailId = useId();
  const payload = (call.payload ?? {}) as {
    tool?: string;
    arguments?: Record<string, unknown>;
    salvaged?: boolean;
    salvage_strategy?: string;
    refused?: string;
  };
  const resultPayload = (result?.payload ?? {}) as {
    ok?: boolean;
    summary?: string;
    duration_ms?: number;
    truncated_for_model?: boolean;
    total_rows?: number | null;
    result?: unknown;
  };

  const failed = result !== null && resultPayload.ok === false;

  return (
    <div className="min-w-0">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={detailId}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-11 w-full items-start gap-2 py-2.5 text-left hover:bg-card-hover"
      >
        <ChevronRight
          aria-hidden="true"
          className={cn(
            "mt-1 h-4 w-4 shrink-0 text-muted transition-transform",
            open && "rotate-90",
          )}
        />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="break-words text-[15px]">
              {payload.tool
                ?.replace(/_/g, " ")
                .replace(/^./, (c) => c.toUpperCase()) ?? "Tool request"}
            </span>
            {payload.salvaged && (
              /* Never silent (D-G17): a rising salvage rate is the signal a local model is
                 not fit for purpose, and a user should be able to see it here. */
              <span
                className="text-[13px] font-semibold text-warning"
                title={`Recovered from malformed model output (${payload.salvage_strategy})`}
              >
                Request repaired
              </span>
            )}
            {payload.refused && (
              <span className="text-[13px] font-semibold text-warning">
                Not run: {payload.refused.replace(/_/g, " ")}
              </span>
            )}
            {result === null && (
              <span className="text-[13px] text-running">Running</span>
            )}
          </span>
          {result !== null && (
            <span
              className={cn(
                "block break-words text-[14px] leading-6",
                failed ? "text-warning" : "text-muted",
              )}
            >
              {resultPayload.summary}
            </span>
          )}
        </span>
        {result !== null && (
          <span className="figure mt-0.5 shrink-0 text-[13px] text-muted">
            {resultPayload.duration_ms} ms
          </span>
        )}
      </button>

      {open && (
        <div id={detailId} className="min-w-0 space-y-4 pb-4">
          <div>
            <p className="mb-1 text-[13px] font-semibold text-muted">Input</p>
            <pre className="code-evidence max-h-72">
              {JSON.stringify(payload.arguments ?? {}, null, 2)}
            </pre>
          </div>
          {result !== null && (
            <div>
              <p className="mb-1 text-[13px] font-semibold text-muted">
                Result
                {resultPayload.truncated_for_model && (
                  // The trail keeps the full result; the model saw an excerpt (D-G22). Worth
                  // saying, because the two differ and the difference matters when debugging.
                  <span className="ml-2 text-warning">
                    The model was shown only part of this
                    {resultPayload.total_rows
                      ? ` (${resultPayload.total_rows} rows)`
                      : ""}
                  </span>
                )}
              </p>
              <pre className="code-evidence max-h-72">
                {JSON.stringify(resultPayload.result ?? {}, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function SpecialEvent({ event }: { event: HarnessEvent }) {
  const payload = (event.payload ?? {}) as Record<string, unknown>;

  if (event.event_type === "context_compacted") {
    return (
      <Row tone="muted">
        Summarized {String(payload.dropped_messages)} earlier messages (
        about {String(payload.estimated_tokens_before)} tokens down to{" "}
        {String(payload.estimated_tokens_after)}).{" "}
        {String(payload.preserved_source_ids)} source citations carried forward.
      </Row>
    );
  }

  if (event.event_type === "provider_state_dropped") {
    return (
      <Row tone="warn">
        Switched from {String(payload.from_provider)} to{" "}
        {String(payload.to_provider)}. {String(payload.messages_affected)} earlier
        messages lost their private reasoning, so the next steps rely on the
        saved conversation and sources.
      </Row>
    );
  }

  if (event.event_type === "action_proposed") {
    return (
      <Row tone="accent">
        Recommended{" "}
        {String(payload.action_type).replace(/_/g, " ")}, now{" "}
        {String(payload.queued_status).replace(/_/g, " ")}
        {payload.mandatory_human_review ? " (a person has to decide)" : ""}. It
        is listed after the answer.
      </Row>
    );
  }

  if (event.event_type === "action_failed_verification") {
    return (
      <Row tone="warn">
        A recommendation was rejected before anyone was asked:{" "}
        {String(payload.reason)}
      </Row>
    );
  }

  if (event.event_type === "agent_terminated") {
    return (
      <Row tone="warn">
        Stopped: {String(payload.reason).replace(/_/g, " ")}
        {payload.detail ? `. ${String(payload.detail)}` : ""}
      </Row>
    );
  }

  if (event.event_type === "agent_answered") {
    return (
      <Row tone="accent">
        Answered after {String(payload.turns_used)} steps, with{" "}
        {String(payload.citations)} citations and {String(payload.figures)}{" "}
        recalculated figures.
      </Row>
    );
  }

  return (
    <Row tone="muted">
      {event.event_type.replace(/_/g, " ")}
    </Row>
  );
}

function Row({
  tone,
  children,
}: {
  tone: "muted" | "warn" | "accent";
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "min-w-0 break-words py-1.5 text-[14px] leading-6",
        tone === "muted" && "text-muted",
        tone === "warn" && "text-warning",
        tone === "accent" && "text-foreground",
      )}
    >
      {children}
    </div>
  );
}

function providerOf(events: HarnessEvent[]): string | null {
  const attributed = events.find((e) => Boolean(e.provider_used));
  if (!attributed) return null;
  return [attributed.provider_used, attributed.model_used]
    .filter(Boolean)
    .join(" ");
}
