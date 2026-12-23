"use client";

import { useEffect, useRef, useState } from "react";
import { figure, type TapeLine } from "./tape";

const ROWS = 11;
const LINE_MS = 55;
const KEYS = ["7", "8", "9", "C", "4", "5", "6", "-", "1", "2", "3", "+", "0", ".", "="];
const NAMES: Record<string, string> = {
  C: "Clear",
  "-": "Subtract",
  "+": "Add",
  "=": "Total",
  ".": "Decimal point",
};
const ALIASES: Record<string, string> = { Enter: "=", Escape: "C", c: "C", ",": "." };

/** "12.5" to 1250. Splits the text so no amount passes through a float. */
function toCents(text: string) {
  const [whole, part = ""] = text.split(".");
  return Number(whole || "0") * 100 + Number(part.padEnd(2, "0"));
}

/** The tape as it stands after a full run, newest line at the slot. */
function finishedRun(entries: [string, number][]): TapeLine[] {
  const shown = entries.slice(-(ROWS - 2));
  const earlier = entries.slice(0, -(ROWS - 2));
  const add = (rows: [string, number][]) => rows.reduce((total, row) => total + row[1], 0);
  return [
    { label: "June ledger total", value: figure(add(entries)), tone: "total" },
    ...shown.map(([label, cents]) => ({ label, value: figure(cents) })).reverse(),
    { label: `${earlier.length} earlier entries`, value: figure(add(earlier)) },
  ];
}

export function AddingMachine({ entries }: { entries: [string, number][] }) {
  const [display, setDisplay] = useState("0.00");
  const [lines, setLines] = useState(() => finishedRun(entries));
  const [announcement, setAnnouncement] = useState("");
  const [pressed, setPressed] = useState("");
  const paper = useRef<HTMLDListElement>(null);
  // Amount being typed, running total in whole cents, and the sign for the next amount.
  const sum = useRef({ typed: "", total: 0, sign: 1 });
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  function print(line: TapeLine) {
    // One spare line below the window, so the bottom row is not blank while the tape moves.
    setLines((current) => [line, ...current].slice(0, ROWS + 1));
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    paper.current?.animate(
      [{ transform: "translateY(-1.75em)" }, { transform: "none" }],
      { duration: LINE_MS, easing: "steps(3)" },
    );
  }

  function stop() {
    if (timer.current === null) return;
    clearInterval(timer.current);
    timer.current = null;
    sum.current = { typed: "", total: 0, sign: 1 };
  }

  function enter(nextSign: number) {
    const s = sum.current;
    if (s.typed) {
      const amount = s.sign * toCents(s.typed);
      s.total += amount;
      print({ label: s.sign < 0 ? "Subtract" : "Add", value: figure(amount) });
    }
    s.typed = "";
    s.sign = nextSign;
    setDisplay(figure(s.total));
  }

  function press(key: string) {
    stop();
    const s = sum.current;
    if (key === "+") enter(1);
    else if (key === "-") enter(-1);
    else if (key === "=") {
      enter(1);
      print({ label: "Total", value: figure(s.total), tone: "total" });
      setAnnouncement(`Total ${figure(s.total)}`);
      s.total = 0;
    } else if (key === "C") {
      sum.current = { typed: "", total: 0, sign: 1 };
      setDisplay("0.00");
      setAnnouncement("Cleared");
      print({ label: "Clear", value: "0.00" });
    } else {
      if (key === "." && s.typed.includes(".")) return;
      if (/\.\d\d$/.test(s.typed) || (key !== "." && s.typed.replace(".", "").length > 8)) return;
      s.typed = s.typed === "0" && key !== "." ? key : s.typed + key;
      setDisplay(s.typed);
    }
  }

  function runJune() {
    stop();
    sum.current = { typed: "", total: 0, sign: 1 };
    setAnnouncement("");
    const finish = (total: number) => {
      setLines(finishedRun(entries));
      setDisplay(figure(total));
      setAnnouncement(`June ledger, ${entries.length} entries. Total ${figure(total)}`);
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finish(entries.reduce((total, entry) => total + entry[1], 0));
      return;
    }
    let next = 0;
    let total = 0;
    timer.current = setInterval(() => {
      if (next === entries.length) {
        stop();
        finish(total);
        return;
      }
      const [label, cents] = entries[next++];
      total += cents;
      print({ label, value: figure(cents) });
      setDisplay(figure(total));
    }, LINE_MS);
  }

  const latestPress = useRef(press);
  useEffect(() => {
    latestPress.current = press;
  });
  useEffect(() => {
    let release: ReturnType<typeof setTimeout>;
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target instanceof Element ? event.target : null;
      const control = target?.closest("a, button, input, textarea, select, summary, [contenteditable]");
      // A focused machine key still accepts typing, but Enter and Space belong to that key.
      if (control && (!control.closest(".machine") || event.key === "Enter")) return;
      const key = ALIASES[event.key] ?? event.key;
      if (!KEYS.includes(key)) return;
      if (event.repeat && !/\d/.test(key)) return;
      latestPress.current(key);
      setPressed(key);
      clearTimeout(release);
      release = setTimeout(() => setPressed(""), 90);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      clearTimeout(release);
      if (timer.current !== null) clearInterval(timer.current);
    };
  }, []);

  return (
    <div className="machine-stand">
      <div className="machine" role="group" aria-label="Adding machine">
        <div className="machine-window">{display}</div>
        <div className="machine-keys">
          {KEYS.map((key) => (
            <button
              key={key}
              type="button"
              data-kind={/\d|\./.test(key) ? undefined : "operation"}
              data-key={key}
              data-pressed={pressed === key || undefined}
              aria-label={NAMES[key]}
              onClick={() => press(key)}
            >
              {key === "-" ? "−" : key}
            </button>
          ))}
          <button type="button" data-kind="run" onClick={runJune}>
            Run June, {entries.length} entries
          </button>
        </div>
        <div className="machine-slot" />
        <p className="sr-only" role="status">
          {announcement}
        </p>
      </div>
      <div className="paper live-paper">
        <div className="live-window">
          {/* Rows keep their place and only their text changes, so printing never shifts layout. */}
          <dl className="tape-lines" ref={paper}>
            {lines.map((line, i) => (
              <div key={i} className="tape-line" data-tone={line.tone}>
                <dt>{line.label}</dt>
                <dd>{line.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  );
}
