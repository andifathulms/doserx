#!/usr/bin/env node
/**
 * Contrast audit for the v3 token layer.
 *
 * Pure arithmetic on the token values actually declared in src/index.css, no
 * browser involved. Parses the light `:root` block and the
 * `:root[data-theme="dark"]` override block the way the cascade resolves them
 * (dark = light values with the overridden subset replacing them), resolves
 * var() chains, composites translucent colours over the ground they sit on,
 * and checks every pair DESIGN.md promises:
 *   text            ≥ 4.5:1
 *   large text/UI   ≥ 3:1  (control borders, focus ring, the 56px readout)
 *
 * Exits non-zero on any failure, so it can gate a change.
 * Usage: node scripts/contrast-check.mjs [--json]
 */

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const css = readFileSync(path.join(__dirname, '..', 'src', 'index.css'), 'utf8')

function block(selector) {
  const m = selector.exec(css)
  if (!m) throw new Error(`Selector not found: ${selector}`)
  const open = css.indexOf('{', m.index)
  let depth = 0
  for (let i = open; i < css.length; i++) {
    if (css[i] === '{') depth++
    else if (css[i] === '}' && --depth === 0) return css.slice(open + 1, i)
  }
  throw new Error('Unbalanced braces')
}

function vars(text) {
  const out = {}
  for (const m of text.matchAll(/--([a-zA-Z0-9-]+)\s*:\s*([^;]+);/g)) out[m[1]] = m[2].trim()
  return out
}

const light = vars(block(/:root\s*\{/))
const dark = { ...light, ...vars(block(/:root\[data-theme="dark"\]\s*\{/)) }

function resolve(name, v, depth = 0) {
  if (depth > 12) throw new Error(`var() too deep: --${name}`)
  const raw = v[name]
  if (raw == null) throw new Error(`Undefined --${name}`)
  const m = /^var\(\s*--([a-zA-Z0-9-]+)\s*\)$/.exec(raw)
  return m ? resolve(m[1], v, depth + 1) : raw
}

function rgb(value) {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value)
  if (hex) {
    let h = hex[1]
    if (h.length === 3) h = [...h].map((c) => c + c).join('')
    const n = parseInt(h, 16)
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, a: 1 }
  }
  const f = /^rgba?\(([^)]+)\)$/.exec(value)
  if (f) {
    const [r, g, b, a = 1] = f[1].split(',').map((x) => Number(x.trim()))
    return { r, g, b, a }
  }
  throw new Error(`Unparseable colour: ${value}`)
}

const over = (fg, bg) =>
  fg.a >= 1 ? fg : { r: fg.a * fg.r + (1 - fg.a) * bg.r, g: fg.a * fg.g + (1 - fg.a) * bg.g, b: fg.a * fg.b + (1 - fg.a) * bg.b, a: 1 }

function lum({ r, g, b }) {
  const c = (x) => ((x /= 255) <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)
  return 0.2126 * c(r) + 0.7152 * c(g) + 0.0722 * c(b)
}

function ratio(fgName, bgName, v) {
  const bg = rgb(resolve(bgName, v))
  const fg = over(rgb(resolve(fgName, v)), bg)
  const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x)
  return (a + 0.05) / (b + 0.05)
}

const TEXT = 4.5
const UI = 3
// [foreground, background, minimum] — every pair a token's usage note claims.
const PAIRS = [
  ['ink', 'bg', TEXT], ['ink', 'surface', TEXT], ['ink', 'surface-sunken', TEXT],
  ['ink-muted', 'bg', TEXT], ['ink-muted', 'surface', TEXT], ['ink-muted', 'surface-sunken', TEXT],
  ['ink-faint', 'bg', TEXT], ['ink-faint', 'surface', TEXT], ['ink-faint', 'surface-sunken', TEXT],
  ['line-strong', 'surface', UI], ['line-strong', 'bg', UI],
  ['gentian', 'surface', TEXT], ['gentian', 'bg', TEXT],
  ['on-gentian', 'gentian', TEXT], ['gentian-ink', 'gentian-soft', TEXT],
  ['readout-ink', 'readout', TEXT], ['readout-muted', 'readout', TEXT],
  ['readout-accent', 'readout', TEXT], ['readout-ok', 'readout', TEXT],
  ['readout-caution', 'readout', TEXT], ['readout-danger', 'readout', TEXT],
  ['ok', 'ok-soft', TEXT], ['ok', 'surface', TEXT],
  ['caution', 'caution-soft', TEXT], ['caution', 'surface', TEXT],
  ['danger', 'danger-soft', TEXT], ['danger', 'surface', TEXT],
  ['info', 'info-soft', TEXT], ['info', 'surface', TEXT],
  ['c-accent', 'c-accent-bg', TEXT], ['c-accent', 'surface', TEXT],
  ['ink', 'caution-soft', TEXT], ['ink', 'danger-soft', TEXT], ['ink', 'info-soft', TEXT], ['ink', 'ok-soft', TEXT],
  ['c-focus', 'bg', UI], ['c-focus', 'surface', UI],
]

const results = []
for (const [theme, v] of [['light', light], ['dark', dark]]) {
  for (const [fg, bg, min] of PAIRS) {
    const r = ratio(fg, bg, v)
    results.push({ theme, fg, bg, min, ratio: Math.round(r * 100) / 100, pass: r >= min })
  }
}

if (process.argv.includes('--json')) {
  console.log(JSON.stringify(results, null, 2))
} else {
  for (const r of results) {
    console.log(`${r.pass ? 'ok  ' : 'FAIL'} ${r.theme.padEnd(5)} ${r.fg.padStart(15)} on ${r.bg.padEnd(15)} ${String(r.ratio).padStart(5)}:1 (min ${r.min})`)
  }
  const failed = results.filter((r) => !r.pass)
  console.log(`\n${results.length - failed.length}/${results.length} pairs pass`)
}
process.exit(results.some((r) => !r.pass) ? 1 : 0)
