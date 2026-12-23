import { formatCents } from "@/lib/format";

/** One printed line. `flag` lines are red; the two totals carry a rule. */
export interface TapeLine {
  label: string;
  value: string;
  tone?: "total" | "flag" | "flag-total";
}

/** Whole cents as printed on the tape: no currency sign. */
export const figure = (cents: number) => formatCents(cents).replace("$", "");
