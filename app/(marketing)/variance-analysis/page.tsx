import Link from "next/link";
import { BreadcrumbJsonLd } from "@/components/seo/JsonLd";
import { pageMetadata } from "@/components/seo/metadata";
import { Questions, Siblings, Trail } from "@/components/workflow-pages/parts";
import styles from "@/components/workflow-pages/workflow.module.css";

export const metadata = pageMetadata({
  path: "/variance-analysis",
  title: "Budget vs actual variance analysis from CSV files | FinFlow",
  description:
    "Compare budget and actuals by department, category and month. Variances are calculated in code and ranked by dollars, with draft commentary to finish.",
});

// The ten lines lib/agents/fpa-commentary.ts ranks highest in demo-data/budget_demo.csv and
// actuals_demo.csv, in whole cents.
const LINES: ReadonlyArray<[line: string, budget: number, actual: number]> = [
  ["R&D payroll", 60000000, 75000000],
  ["Marketing advertising", 50000000, 42000000],
  ["Operations cloud infrastructure", 25000000, 29500000],
  ["Finance payroll", 49469000, 51248328],
  ["Marketing travel", 49826700, 51480703],
  ["Sales software licenses", 51522700, 49879004],
  ["R&D professional services", 48595500, 47122048],
  ["Operations professional services", 39179700, 40503055],
  ["R&D travel", 40337700, 41520435],
  ["IT travel", 27621500, 28707837],
];

const format = (cents: number) =>
  (cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// The centre line sits at 40%, so the largest overspend fills the 60% to its right.
const CENTRE = 40;
const SCALE = 60 / 15000000;

export default function VarianceAnalysisPage() {
  return (
    <main id="main" className={styles.page}>
      <BreadcrumbJsonLd path="/variance-analysis" label="Variance analysis" />
      <section className={`pad ${styles.section} ${styles.blue}`} style={{ paddingTop: 24 }}>
        <Trail label="Variance analysis" />
        <h1 className={styles.title}>Budget versus actual variances, largest first</h1>
        <p className={styles.lead}>
          Upload a budget and the actuals for the same period. FinFlow works out every difference in code, puts the
          largest at the top, and drafts the commentary around the figures.
        </p>
        <Link className={`button ${styles.dark}`} href="/sign-up">
          Create an account
        </Link>

        <div className={styles.sheet}>
          <table className={`${styles.ledger} ${styles.stackable}`}>
            <caption>
              <p>
                Sample data, June 2026: the ten largest of 48 budget lines.
                <span className={styles.barNote}> Orange bars moved more than 5% from budget.</span>
              </p>
            </caption>
            <thead>
              <tr>
                <th scope="col">Line</th>
                <td className={styles.barCell} aria-hidden="true" />
                <th scope="col" className={styles.num}>
                  Difference
                </th>
                <th scope="col" className={styles.num}>
                  Percent
                </th>
              </tr>
            </thead>
            <tbody>
              {LINES.map(([line, budget, actual]) => {
                const difference = actual - budget;
                const percent = (difference / budget) * 100;
                const width = Math.abs(difference) * SCALE;
                return (
                  <tr key={line}>
                    <th scope="row">
                      {line}
                      <small>
                        {format(actual)} against {format(budget)}
                      </small>
                    </th>
                    <td className={styles.barCell} aria-hidden="true">
                      <span className={styles.bar}>
                        <i
                          className={Math.abs(percent) > 5 ? styles.past : undefined}
                          style={{ width: `${width}%`, left: `${difference > 0 ? CENTRE : CENTRE - width}%` }}
                        />
                      </span>
                    </td>
                    <td className={styles.num}>{format(difference)}</td>
                    <td className={styles.num}>{percent.toFixed(1)}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className={`pad ${styles.section} ${styles.split}`}>
        <div className={styles.stack}>
          <h2>Three lines did most of it</h2>
          <p>
            Across all 48 lines the sample company spent 14,406,822.47 against a budget of 14,258,396.00. That is
            148,426.47 over, or about 1%.
          </p>
          <p>
            The total hides the detail. R&amp;D payroll alone ran 150,000.00 over, and Marketing offset part of it by
            spending 80,000.00 less on advertising. Operations went 45,000.00 past its cloud budget. The other 45
            lines all landed within 5%.
          </p>
        </div>
        <div className={styles.stack}>
          <h2>The arithmetic</h2>
          <p>
            Budget and actuals are joined on department, category and month. If a line appears more than once in a
            file, its amounts are added together first.
          </p>
          <div className={styles.formula}>
            difference = actual - budget
            <br />
            percent = difference / budget
          </div>
          <p>
            A line within 5% of budget is marked on track. The rest are over or under. The ten largest differences
            in dollars, whatever their percentage, are marked material and get commentary.
          </p>
        </div>
      </section>

      <section className={`pad ${styles.section} ${styles.orange}`}>
        <div className={styles.split}>
          <h2>The reason still has to come from you</h2>
          <div>
            <p>
              A spreadsheet can show that payroll ran 25% over. It cannot show whether that was three new hires, a
              bonus or a posting error. The language model that writes the draft is told to state the size and
              direction of each variance, say the cause is unconfirmed, and name the evidence that would settle it.
            </p>
            <p>
              It also writes a short summary for each department and one for the whole period. You check the draft
              against what you know, then a reviewer approves the report, rejects it or asks for changes. Once
              approved, it downloads as an Excel workbook.
            </p>
          </div>
        </div>
      </section>

      <section className={`pad ${styles.section} ${styles.white}`}>
        <div className={styles.split}>
          <div className={styles.stack}>
            <h2>Four columns in each file</h2>
            <p>
              Department, category, amount and period. The amount can be headed “budget” in one file and “actual” in
              the other. Write periods as 2026-06, or use any date in the month.
            </p>
            <p>
              Names have to match between the files, apart from capital letters. “R&amp;D” and “Research” will be
              treated as two departments.
            </p>
          </div>
          <div className={styles.stack}>
            <h2>When one side is missing</h2>
            <p>
              A line in the budget with no actuals, or the reverse, is kept. The absent amount counts as zero and
              the line is marked as missing its counterpart, because an empty cell may mean the data never arrived.
            </p>
            <p>
              Where the budget is zero, the percentage is left blank and the dollar difference still counts toward
              the ranking.
            </p>
          </div>
        </div>
      </section>

      <section className={`pad ${styles.section}`}>
        <h2>Questions about the numbers</h2>
        <Questions
          items={[
            {
              q: "Does it say whether a variance is favorable?",
              a: "No. The files do not say which lines are revenue and which are costs, so FinFlow reports over or under and leaves that judgment to you.",
            },
            {
              q: "Can I set my own materiality threshold?",
              a: "Not at present. The cutoff is the ten largest differences by dollar amount. Every other line is still in the report, without commentary.",
            },
            {
              q: "Can I load more than one month?",
              a: "Yes. Each month is compared with its own budget. Department totals then cover all the months you supplied.",
            },
            {
              q: "Does it forecast?",
              a: "No. This workflow compares two sets of figures you already have, in US dollars. It does not project the rest of the year.",
            },
          ]}
        />
        <div className={styles.split} style={{ marginTop: 80 }}>
          <div className={styles.stack}>
            <h2>Start with last month’s budget</h2>
            <Link className="button" href="/sign-up">
              Create an account
            </Link>
          </div>
          <Siblings
            items={[
              {
                href: "/reconciliation",
                label: "Reconciliation",
                text: "is worth doing first, so the actuals you compare agree with the bank.",
              },
              {
                href: "/invoice-matching",
                label: "Invoice matching",
                text: "helps when a cost line is over and you want to know which bill did it.",
              },
            ]}
          />
        </div>
      </section>
    </main>
  );
}
