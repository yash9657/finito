import Link from "next/link";
import type { ReactNode } from "react";
import { PRODUCT_LINKS } from "@/components/marketing/links";
import styles from "./workflow.module.css";

export function Trail({ label }: { label: string }) {
  return (
    <nav aria-label="Breadcrumb" className={styles.trail}>
      <ol>
        <li>
          <Link href="/">FinFlow</Link>
        </li>
        <li aria-current="page">{label}</li>
      </ol>
    </nav>
  );
}

export function Questions({ items }: { items: ReadonlyArray<{ q: string; a: ReactNode }> }) {
  return (
    <div className={styles.questions}>
      {items.map(({ q, a }) => (
        <div key={q}>
          <h3>{q}</h3>
          <p>{a}</p>
        </div>
      ))}
    </div>
  );
}

type ProductPath = (typeof PRODUCT_LINKS)[number]["href"];

/** The other two workflows, each introduced by a sentence written for the page it sits on. */
export function Siblings({ items }: { items: ReadonlyArray<{ href: ProductPath; label: string; text: string }> }) {
  return (
    <ul className={styles.siblings}>
      {items.map(({ href, label, text }) => (
        <li key={href}>
          <Link href={href}>{label}</Link> {text}
        </li>
      ))}
    </ul>
  );
}

export type TapeLine = { label: string; amount: string; kind?: "total" | "red" };

export function Tape({ lines, caption }: { lines: readonly TapeLine[]; caption: string }) {
  return (
    <figure className={styles.tape}>
      <dl>
        {lines.map(({ label, amount, kind }) => (
          <div key={label} data-kind={kind}>
            <dt>{label}</dt>
            <dd>{amount}</dd>
          </div>
        ))}
      </dl>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
