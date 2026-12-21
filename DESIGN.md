---
name: DoseRx
description: A weight-based dose calculator for bedside use, designed as a calibrated clinical instrument (v3)
colors:
  bg: "#f6f6f3"
  surface: "#ffffff"
  surface-sunken: "#edede8"
  line: "#dcddd7"
  line-strong: "#8a8f98"
  ink: "#141a22"
  ink-muted: "#4f5866"
  ink-faint: "#646c79"
  gentian: "#4b36c4"
  on-gentian: "#ffffff"
  gentian-soft: "#ece9fb"
  gentian-ink: "#3a2a9e"
  readout: "#141a22"
  readout-ink: "#ffffff"
  readout-muted: "#aeb6c2"
  readout-accent: "#b9aeff"
  readout-ok: "#6fd39c"
  readout-caution: "#f5b84f"
  readout-danger: "#ff9a90"
  ok: "#17703f"
  ok-soft: "#e4f3ea"
  caution: "#8a5300"
  caution-soft: "#fff1d2"
  danger: "#b3261e"
  danger-soft: "#fce7e5"
  info: "#1e5bb5"
  info-soft: "#e6eefa"
  accent-clay: "#7a4f27"
  accent-clay-bg: "#f5ece2"
colors-dark:
  bg: "#0d1015"
  surface: "#151a21"
  surface-sunken: "#0a0c10"
  line: "#262d37"
  line-strong: "#5e6877"
  ink: "#e9edf2"
  ink-muted: "#a3adba"
  ink-faint: "#8b95a3"
  gentian: "#a497ff"
  on-gentian: "#140e38"
  gentian-soft: "#221c48"
  gentian-ink: "#cbc3ff"
  readout: "#1e2532"
  ok: "#5cc48b"
  caution: "#f0b04a"
  danger: "#ff8a80"
  info: "#83b2ff"
typography:
  sans: "'Atkinson Hyperlegible Next Variable', -apple-system, 'Segoe UI', system-ui, sans-serif"
  mono: "'Atkinson Hyperlegible Mono Variable', ui-monospace, 'SF Mono', monospace"
  serif: "'Source Serif 4 Variable', Georgia, serif"
  body: { family: sans, size: "17px", lineHeight: 1.55 }
  floor: "13px"
  readout: { family: mono, size: "56px", weight: 700 }
  volume: { family: mono, size: "34px", weight: 700 }
  display: { family: serif, size: "clamp(36px, 7vw, 56px)", weight: 600 }
rounded:
  xs: "4px"
  sm: "8px"
  md: "12px"
  xl: "20px"
  full: "9999px"
spacing: [4, 8, 12, 16, 20, 24, 32, 40, 48, 64]
targets:
  min: "48px"
  primary: "56px"
---

# Design System: DoseRx v3 — "a calibrated instrument"

## Overview

In a dose calculator, design is a safety mechanism. Every screen exists to let a tired clinician read the right number, in the right unit, and trust it, within about three seconds. DoseRx should feel like good clinical equipment: quiet, precise and legible. It is never decorative.

This replaced the v2 "Ward Day / Ward Night" system (clinic teal, Plus Jakarta Sans, JetBrains Mono, nine category colours) in December 2026. The research behind each choice is in the design-system artifact ("DoseRx — Design System v3"). The tokens live in `src/index.css`; `npm run contrast` checks every pair below.

Four words: **legible · calm · traceable · fast**.

### Principles

1. **The number is the interface.** One answer per screen, in `--font-mono` on the dark readout slab. Everything else is smaller and quieter.
2. **Colour is a signal, never decoration.** Gentian means "you can act here". `ok`, `caution`, `danger` and `info` each mean one clinical state. There are no category colours.
3. **Never colour alone.** Every state carries a word and an icon shape as well as its colour.
4. **Show the working.** Every dose traces back through the engine's `steps[]`; the UI never recomputes anything.
5. **Thumb first, weight first.** The weight is entered once in the patient bar. Primary actions are 56px and sit in the bottom of the screen on phones.
6. **Calm by default, loud when it matters.** No motion for its own sake, and the dose never animates. `danger` is rare, so it keeps its force.

## Colors

Two themes from one token set: **Ward** (light, default) and **Night shift** (dark, a manual and persisted toggle, never OS-following). Component rules read the semantic aliases (`--c-text`, `--c-primary`, `--c-warn`, …), which point at the tokens above.

| Role | Tokens | Rule |
|---|---|---|
| Ground | `bg`, `surface`, `surface-sunken` | Paper-like in light, blue-black in dark. Never pure white on pure black. |
| Text | `ink`, `ink-muted`, `ink-faint` | Doses are always `ink` or `readout-ink`. `ink-faint` never carries a number someone acts on. `--c-text-faint` is for placeholders and decoration only. |
| Lines | `line`, `line-strong` | `line` for dividers; every control border is `line-strong` (3:1). |
| Brand / action | `gentian`, `on-gentian`, `gentian-soft`, `gentian-ink` | One primary action per view, plus links, the selected tab and the focus ring. Selection (chips, the open drug) is `gentian-soft` with `gentian-ink`. |
| The answer | `readout`, `readout-ink`, `readout-muted`, `readout-*` | The dark slab in both themes. Signals on it use the `readout-` variants, because gentian fails there. |
| Signals | `ok`, `caution`, `danger`, `info` and their `-soft` grounds | One meaning each (below). |
| Solid preparation | `accent-clay` | Tells a tablet/powder line apart from a liquid one. This is the only second accent. |

**Why gentian violet?** Clinical screens already use red, amber, green and blue for state. A violet brand sits outside all four, so it can never be read as a status.

**Signal meanings (fixed):**
- `ok`: within the published mg/kg range, or clinician-verified.
- `caution`: capped by a maximum, weight estimated from age, or a draft regimen.
- `danger`: blocking only (implausible input, a regimen that does not apply to this patient, high-alert flags).
- `info`: neutral clinical notes, preparation steps, sources, and **the safety disclaimer**. The disclaimer is info, not caution: amber would wear out if it appeared on every screen.

## Typography

| Family | Token | Job |
|---|---|---|
| Atkinson Hyperlegible Next | `--font-sans` | Every word a person reads or operates. Drawn by the Braille Institute so I/l/1, O/0 and rn/m are distinct. |
| Atkinson Hyperlegible Mono | `--font-mono` | Every number a clinician acts on: doses, volumes, weights, rates, the trail. Numbers are also typed in it. |
| Source Serif 4 | `--font-serif` | Landing and About headlines only. Never inside the calculator. |

All three are self-hosted (latin subset) and precached, so the app works offline. Body text is 17px and nothing is smaller than 13px (`--fs-3xs`). Units sit beside their number in the sans face, smaller and muted.

### Numbers (safety-critical)

All display goes through `fmt()` and all input through `parseNum()` (`src/lib/format.ts`).

| Rule | Do | Don't |
|---|---|---|
| Decimal comma | `2,5 mL` | `2.5 mL` |
| Leading zero | `0,5 mg` | `,5 mg` |
| No trailing zero | `5 mg` | `5,0 mg` |
| No digit grouping in a computed dose | `1000 mg` | `1.000 mg` |
| Space before the unit | `20 mg` | `20mg` |
| Safe units | `mcg`, `unit`, `mL` | `µg`, `U`, `cc` |
| Never unvalidated | `—` with a reason | `NaN`, `Infinity`, `187,49999` |

Rounding lives in the engines, never in `fmt()`. Package labels in the catalog keep their printed thousands ("100.000 IU"): with a comma decimal everywhere, a dot can only mean thousands.

## Layout

- 4px grid. The phone gutter is 16px and the tablet gutter 24px.
- **Phone (< 720px):** header (brand, history, About, theme) → sticky patient bar → content → a bottom bar with four tasks (Obat, Darurat, Racik, Cairan).
- **Tablet (720–1099px):** the tasks move inline into the header.
- **Desktop (≥ 1100px):** a fixed 88px left rail (brand, tasks, Riwayat at the foot), with the page left-aligned beside it. On `/obat` and `/obat/:id` the **workspace** keeps the drug list in a sticky column beside the open drug.
- Reading pages are 880px wide; the workspace and the landing are 1200px.
- The landing (`/`, `/en`) has its own shell: no rail, no bottom bar, no patient bar.

## Elevation & shape

Borders before shadows. Cards are bordered surfaces; only floating layers (the hero demo, the sticky bars) get `--sh-md`. Radii: 4 (tags), 8 (controls), 12 (cards, readout), 20 (sheets, landing panels), and pill for chips and the Anak/Dewasa switch only. No coloured edge stripes on cards.

## Components

- **Answer panel (DoseReadout):** the dark slab. The dose is 56px mono with its unit muted; the volume is beside it. A capped dose gets a 2px `readout-caution` ring and "Dibatasi ke dosis maksimum" with a triangle icon. Nothing claims "in range" for an uncapped dose (that is the band's job). Facts are mono chips, and the trail sits below a hairline.
- **Patient bar:** one 64px row with weight (mono), steppers from 480px, and the Anak/Dewasa pill. Its trailing button is "Usia?" when empty and clear when filled. An estimated weight gets a dashed caution border and an "Estimasi" tag.
- **Drug row:** name in bold sans, routes as plain text, dose in mono on the right with a muted volume under it, and a caution "maks" tag when capped. The open drug in the workspace gets `gentian-soft` and a 3px gentian inset.
- **Tags:** 13px, a tinted ground and coloured word, one tone per meaning (`tag--cap`, `tag--alert`, `tag--ok`, `tag--draft` outline).
- **Dose position band:** zones on `ok-soft` (outlined), `caution-soft` and `danger-soft`, with an ink marker. Its domain depends only on the drug. It supplements the numbers and never replaces them.
- **Buttons:** primary is gentian, 56px, at most one per view. Secondary is outlined; ghost is gentian text. Disabled buttons stay legible.
- **Inputs:** 48px with 3:1 borders; numeric fields are `type="text" inputmode="decimal"` in mono.
- **Safety disclaimer:** an info note, visible on every dose surface and directly under the landing hero. Never a tooltip, never dismissible.
- **Print sheet (puyer):** self-contained literal inks matching `--ink`, `--ink-muted` and `--ink-faint`.

## Motion

120ms for state changes and 200ms for panels, easing `cubic-bezier(.2, 0, 0, 1)`. The dose never animates. Everything ends immediately under `prefers-reduced-motion: reduce`.

## Do's and Don'ts

**Do:** send every number through `fmt()`; pair every state colour with a word and an icon; keep one primary action per view; use the readout slab for the answer and only the answer; run `npm run contrast` after touching a token.

**Don't:** add category or decorative colours; use amber for anything but capped, estimated or draft; use the serif inside the app; animate a dose; render a raw number; put a coloured stripe on a card.
