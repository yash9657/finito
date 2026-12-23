import type { TapeLine } from "./tape";

export function PrintedLines({ lines }: { lines: TapeLine[] }) {
  return (
    <dl className="tape-lines">
      {lines.map((line, i) => (
        <div key={i} className="tape-line" data-tone={line.tone}>
          <dt>{line.label}</dt>
          <dd>{line.value}</dd>
        </div>
      ))}
    </dl>
  );
}
