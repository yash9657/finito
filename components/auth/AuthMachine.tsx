export interface TapeLine {
  label: string;
  value: string;
  /** Ruled off above, like the result of an addition. */
  total?: boolean;
  /** Printed in red: a figure somebody has to look at. */
  red?: boolean;
}

const KEYS = ["7", "8", "9", "C"];

/** The adding machine with a short printed tape. The machine is a picture; the tape is text. */
export function AuthMachine({
  display,
  caption,
  lines,
}: {
  display: string;
  caption: string;
  lines: TapeLine[];
}) {
  return (
    <figure className="auth-machine">
      <div className="auth-machine-body" aria-hidden="true">
        <div className="auth-machine-display">{display}</div>
        <div className="auth-machine-keys">
          {KEYS.map((key) => (
            <span key={key}>{key}</span>
          ))}
        </div>
        <div className="auth-machine-slot" />
      </div>
      <div className="auth-tape-window">
        <div className="auth-tape auth-torn">
          <figcaption>{caption}</figcaption>
          <dl>
            {lines.map((line) => (
              <div
                key={line.label}
                className={[line.total && "is-total", line.red && "is-red"]
                  .filter(Boolean)
                  .join(" ")}
              >
                <dt>{line.label}</dt>
                <dd>{line.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </figure>
  );
}
