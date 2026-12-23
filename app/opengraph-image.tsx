import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt =
  "An orange adding machine printing a paper tape of sample ledger totals, beside the words Check our arithmetic.";

// Totals of the sample files in demo-data/. The bank total leaves out one repeated line.
const TAPE = [
  ["Ledger", "2,254,700.43"],
  ["Bank", "2,260,444.93"],
];
const KEYS = ["7", "8", "9", "-", "4", "5", "6", "+"];

export default async function OpenGraphImage() {
  // Fonts are in the repo so the build needs no network.
  const fonts = join(process.cwd(), "components/seo/fonts");
  const [grotesk, mono] = await Promise.all([
    readFile(join(fonts, "FamiljenGrotesk-Bold.ttf")),
    readFile(join(fonts, "SometypeMono-Medium.ttf")),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background: "#006b6e",
          color: "#fff",
          fontFamily: "Familjen Grotesk",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: 620,
            padding: "60px 0 60px 64px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 48, letterSpacing: "-0.045em" }}>
            {/* Same drawing as BrandMark in components/Brand.tsx. */}
            <svg width="64" height="64" viewBox="0 0 32 32">
              <rect width="32" height="32" rx="7.5" fill="#ff6b2c" />
              <path
                fill="#fff"
                d="M6.5 5h7v22.5l-1.75-2.5L10 27.5 8.25 25 6.5 27.5ZM16 5h10v5.5H16ZM16 13.5h10V19H16Z"
              />
            </svg>
            FinFlow
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 116, lineHeight: 0.95, letterSpacing: "-0.04em" }}>Check our arithmetic</div>
            <div style={{ marginTop: 28, fontSize: 32, lineHeight: 1.3 }}>
              Reconciliation, invoice matching and variance analysis
            </div>
          </div>
        </div>

        <div
          style={{
            position: "absolute",
            left: 700,
            top: -18,
            width: 436,
            height: 372,
            display: "flex",
            borderRadius: 44,
            background: "#d94a10",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 700,
            top: -34,
            width: 436,
            height: 372,
            display: "flex",
            flexDirection: "column",
            padding: "66px 30px 0",
            borderRadius: 44,
            background: "#ff6b2c",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              padding: "14px 20px",
              borderRadius: 14,
              background: "#1b0f0a",
              color: "#ffd9b8",
              fontFamily: "Sometype Mono",
              fontSize: 40,
            }}
          >
            -5,744.50
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 20 }}>
            {KEYS.map((key) => (
              <div
                key={key}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 85,
                  height: 52,
                  borderRadius: 18,
                  fontSize: 28,
                  background: /\d/.test(key) ? "#fff3ea" : "#082a2c",
                  color: /\d/.test(key) ? "#2a0d02" : "#fff",
                }}
              >
                {key}
              </div>
            ))}
          </div>
          <div style={{ display: "flex", height: 16, marginTop: 24, borderRadius: 8, background: "#5a1c03" }} />
        </div>

        <div
          style={{
            position: "absolute",
            left: 738,
            top: 277,
            width: 360,
            height: 360,
            display: "flex",
            flexDirection: "column",
            padding: "36px 24px",
            background: "#fff",
            color: "#082a2c",
            fontFamily: "Sometype Mono",
            fontSize: 26,
          }}
        >
          {TAPE.map(([label, amount]) => (
            <div key={label} style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
              <span>{label}</span>
              <span>{amount}</span>
            </div>
          ))}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              paddingTop: 12,
              borderTop: "3px solid #082a2c",
              color: "#b3201a",
            }}
          >
            <span>Difference</span>
            <span>-5,744.50</span>
          </div>
          <div style={{ display: "flex", marginTop: 40, fontSize: 20, color: "#4b6263" }}>Sample data, June 2026</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Familjen Grotesk", data: grotesk, weight: 700 },
        { name: "Sometype Mono", data: mono, weight: 500 },
      ],
    },
  );
}
