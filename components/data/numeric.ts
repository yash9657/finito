const FIGURE = /^\(?[-+]?[$€£]?\s?-?(\d[\d,]*(\.\d+)?|\.\d+)\)?%?$/;

/** True when every filled cell reads as a figure, so the column can line up on the right. */
export function isFigureColumn(values: unknown[]): boolean {
  const filled = values.filter((v) => v !== null && v !== undefined && v !== "");
  return (
    filled.length > 0 &&
    filled.every(
      (v) =>
        typeof v === "number" ||
        (typeof v === "string" && FIGURE.test(v.trim())),
    )
  );
}
