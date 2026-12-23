---
name: FinFlow
description: An adding machine and its paper tape. Flat colour, real objects, every figure shown.
colors:
  background: "#ffffff"
  card: "#ffffff"
  card-hover: "#e8f3f2"
  border: "#c5d6d5"
  foreground: "#082a2c"
  muted: "#4b6263"
  accent: "#006b6e"
  accent-strong: "#00474b"
  on-accent: "#ffffff"
  warning: "#9a4200"
  error: "#b3201a"
  running: "#1f55b5"
  machine: "#ff6b2c"
  machine-deep: "#d94a10"
  machine-ink: "#2a0d02"
  key: "#fff3ea"
  key-blue: "#a9dfe6"
typography:
  prose: "Familjen Grotesk, system-ui, sans-serif"
  figures: "Sometype Mono, ui-monospace, monospace"
rounded:
  control: "10px"
  panel: "16px"
---

# Design System: FinFlow

`app/globals.css` is the authority for token values. This file explains how to use them.

## Idea

FinFlow is a desk adding machine: code does the arithmetic and prints every step. The public site
shows the machine and its tape. The signed-in app is the quieter desk it sits on.

## Colour

- Teal is the field on public pages and the primary action in the app.
- Orange is the machine. In the app it marks things waiting on a person.
- White is paper: tape, ledger sheets, forms and working surfaces.
- Pale blue is the one special key, and a section ground on public pages.
- `.on-teal` re-maps the tokens for anything standing on teal. Use it instead of one-off light text.
- Warning, error and running always come with words. Colour is never the only signal.

## Type

- Familjen Grotesk for headings, prose, labels and buttons, in sentence case.
- Sometype Mono only for amounts, references, file fingerprints and printed tape.
- Amounts are right-aligned with tabular figures.

## The mark

An F. The stem is a strip of torn paper tape and the two equal arms are an equals sign, in white on
an orange tile. `BrandMark` in `components/Brand.tsx` and `app/icon.svg` hold the same path;
`favicon.ico` and `apple-icon.png` are rendered from the SVG. Do not recolour it or remove the tile.

## Surfaces

- Flat fields and real objects. Paper may cast one hard offset shadow; dialogs use `--shadow-dialog`.
- No cards inside cards. Separate records with a rule or with space.
- Motion belongs to the object: keys press, tape feeds. Respect `prefers-reduced-motion`.

## Words

Say what happens, in plain sentences. State limits. Label sample data as sample data. An approval
records authorization and never implies that a payment was sent.

## Avoid

Eyebrow labels, tracked capitals, 01/02/03 markers, arrows on links, rows of three icons, pill badges
as decoration, a second colour or italic word in a headline, gradients, glass, glow, fade-up on
scroll, count-ups, bento grids, left accent stripes, paired slogans, and invented customers, metrics
or testimonials.
