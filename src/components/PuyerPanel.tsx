import { useEffect, useState, useRef } from 'react'
import { CheckIcon, ExclamationTriangleIcon } from '@radix-ui/react-icons'
import { ALL_DRUGS, DrugPreset } from '../data/drugs'
import { DrugGrid } from './DrugGrid'
import { DerivationChain } from './DerivationChain'
import { groupOf } from '../data/categories'
import { usePatient, focusPatientWeight } from '../lib/patient'
import { DosePositionBandCompact, DosePositionBandLegend } from './DosePositionBandCompact'
import { calculate, CalcResult } from '../lib/calculate'
import { suggestForms, describeForms, FormSuggestion } from '../lib/suggest'
import { DoseMode, loadDoseMode, saveDoseMode } from '../lib/storage'
import { scrollBehavior } from '../lib/motion'
import { errorCopy } from '../lib/errorCopy'
import { isInvalidPositiveNumber } from '../lib/validateNumber'
import { fmt, toInput, parseNum } from '../lib/format'

interface PuyerEntry {
  drug: DrugPreset
  dosePerKg: string // value in the active doseMode (per kali / per hari)
  freq: string
  result: CalcResult | null
  suggestions: FormSuggestion[]
  /** Set when this entry's own dose/freq couldn't be calculated, so the
   *  recipe can point at the specific drug instead of just not appearing. */
  error: string | null
}

const r2 = (n: number) => Math.round(n * 100) / 100

// The catalog stores mg/kg/DAY; translate to/from the doctor's entry mode.
function dayToMode(perDay: number | undefined, freq: number, mode: DoseMode): number | undefined {
  if (perDay == null) return undefined
  return mode === 'perDose' ? r2(perDay / freq) : perDay
}
function modeToDay(value: number, freq: number, mode: DoseMode): number {
  return mode === 'perDose' ? value * freq : value
}

function makeEntry(drug: DrugPreset, mode: DoseMode): PuyerEntry {
  return {
    drug,
    dosePerKg: toInput(dayToMode(drug.dosePerKg, drug.freq, mode)),
    freq: toInput(drug.freq),
    result: null,
    suggestions: [],
    error: null,
  }
}

function freqLabel(freq: number): string {
  const map: Record<number, string> = { 1: '1×1', 2: '2×1', 3: '3×1', 4: '4×1', 6: '6×1' }
  return map[freq] ?? `${fmt(freq)}×/hari`
}

function round2(v: number): number {
  return Math.round(v * 100) / 100
}

function formatQty(n: number, unit: string): string {
  const FRAC: Record<number, string> = {
    0.25: '¼', 0.5: '½', 0.75: '¾',
    1: '1', 1.5: '1½', 2: '2', 2.5: '2½', 3: '3', 4: '4',
  }
  // whole numbers
  if (Number.isInteger(n)) return `${fmt(n)} ${unit}`
  // common fractions
  const floor = Math.floor(n)
  const frac = round2(n - floor)
  const fracStr = FRAC[frac]
  if (fracStr) return floor > 0 ? `${fmt(floor)}${fracStr} ${unit}` : `${fracStr} ${unit}`
  return `${fmt(n)} ${unit}`
}

/** Delivered-dose note for a solid form — the fraction a tablet/capsule can
 *  actually be split into, vs. the exact target, already computed by
 *  suggest.ts's describeForms (deliveredMg/deltaMg). Undefined for liquids,
 *  which are measured continuously and carry no meaningful gap. */
function deltaNote(perDose: number, forms: DrugPreset['availableForms']): Map<string, string> {
  const notes = new Map<string, string>()
  if (!forms) return notes
  for (const line of describeForms(forms, perDose)) {
    if (line.deliveredMg == null || line.deltaMg == null || Math.abs(line.deltaMg) < 0.01) continue
    const sign = line.deltaMg > 0 ? '+' : ''
    notes.set(line.key, `≈${fmt(line.deliveredMg)} mg/dosis, target ${fmt(perDose)} mg (selisih ${sign}${fmt(line.deltaMg)} mg)`)
  }
  return notes
}

function buildRecipeText(
  orderedEntries: PuyerEntry[],
  weight: string,
  numDays: number,
  patientLabel: string,
): string {
  const lines: string[] = [
    `RESEP PUYER${patientLabel ? ` — ${patientLabel}` : ''}`,
    `${weight} kg, ${fmt(numDays)} hari`,
    '─'.repeat(36),
  ]
  for (const entry of orderedEntries) {
    if (!entry.result) continue
    const freq = parseNum(entry.freq)
    const totalBungkus = freq * numDays
    const notes = deltaNote(entry.result.perDose, entry.drug.availableForms)
    lines.push(entry.drug.name)
    lines.push(`  ${fmt(entry.result.perDose)} mg/dosis · Signa: ${fmt(freq)}× sehari, 1 bungkus`)
    const solidS = entry.suggestions.filter((s) => s.form === 'tablet' || s.form === 'capsule')
    for (const s of solidS) {
      const totalUnits = round2((entry.result.perDose * totalBungkus) / s.strength)
      const unit = s.form === 'capsule' ? 'kap' : 'tab'
      lines.push(`  → ${s.display} × ${fmt(totalBungkus)} bungkus = ${formatQty(totalUnits, unit)}`)
      const note = notes.get(`${s.form}-${fmt(s.strength)}-${s.label ?? ''}`)
      if (note) lines.push(`     (${note})`)
    }
    const liquidS = entry.suggestions.filter((s) => s.form === 'syrup' || s.form === 'drop')
    for (const s of liquidS) {
      const totalMl = round2((entry.result.perDose * totalBungkus) / s.strength)
      lines.push(`  → ${s.display} × ${fmt(totalBungkus)} bungkus = ${fmt(totalMl)} mL`)
    }
  }
  lines.push('─'.repeat(36))
  lines.push(
    'Dibuat dengan DoseRx — kalkulator dosis, bukan sistem penunjang keputusan klinis. ' +
      'Verifikasi terhadap panduan klinis terkini sebelum digunakan.',
  )
  return lines.join('\n')
}

/**
 * DESIGN-REWORK.md §7: the one output that leaves the screen and goes to a
 * pharmacy, so it should be the best-designed surface in the app, not the
 * only one outside it. Rebuilt on the same ward/mono values index.css's
 * token block defines — literal values, not var() against the app's
 * stylesheet, since this is a standalone document written into a popup via
 * document.write() with no link to index.css. Black on white, hairlines, no
 * background fills (it is going through a clinic printer), and never dark:
 * this document defines no dark-mode rule at all, so the popup can't follow
 * the app's theme even if the browser's own colour scheme is dark.
 */
function buildRecipePrintHtml(
  orderedEntries: PuyerEntry[],
  weight: string,
  numDays: number,
  patientLabel: string,
): string {
  const date = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

  const drugsHtml = orderedEntries.map((entry) => {
    if (!entry.result) return ''
    const freq = parseNum(entry.freq)
    const totalBungkus = freq * numDays
    const notes = deltaNote(entry.result.perDose, entry.drug.availableForms)
    const solidS = entry.suggestions.filter((s) => s.form === 'tablet' || s.form === 'capsule')
    const liquidS = entry.suggestions.filter((s) => s.form === 'syrup' || s.form === 'drop')
    const formsHtml = [
      ...solidS.map((s) => {
        const total = round2((entry.result!.perDose * totalBungkus) / s.strength)
        const unit = s.form === 'capsule' ? 'kap' : 'tab'
        const note = notes.get(`${s.form}-${fmt(s.strength)}-${s.label ?? ''}`)
        return (
          `<div class="form-line">→ ${esc(s.display)} × ${fmt(totalBungkus)} bungkus = <strong>${formatQty(total, unit)}</strong></div>` +
          (note ? `<div class="form-note">(${esc(note)})</div>` : '')
        )
      }),
      ...liquidS.map((s) => {
        const total = round2((entry.result!.perDose * totalBungkus) / s.strength)
        return `<div class="form-line">→ ${esc(s.display)} × ${fmt(totalBungkus)} bungkus = <strong>${fmt(total)} mL</strong></div>`
      }),
    ].join('')
    return `
      <div class="drug">
        <div class="drug-name">${esc(entry.drug.name)}</div>
        <div class="dose-line">${fmt(entry.result.perDose)} mg/dosis</div>
        <div class="signa">Signa: ${fmt(freq)}&times; sehari, 1 bungkus &middot; ${fmt(totalBungkus)} bungkus untuk ${fmt(numDays)} hari</div>
        ${formsHtml}
      </div>`
  }).join('')

  return `<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8">
<title>Resep Puyer — DoseRx</title>
<style>
  /* Literal values matching index.css's v3 ink tokens (--ink, --ink-muted, --ink-faint, --line-strong) — kept in
     sync by hand, since this document has no link to that stylesheet. The
     print sheet stays on system fonts: it opens in a popup that cannot see
     the app's self-hosted files, and a printer never needs them. */
  :root {
    --ward-900: #141a22;
    --ward-600: #4f5866;
    --ward-500: #646c79;
    --ward-400: #8a8f98;
    --font-sans: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
    --font-mono: ui-monospace, 'SF Mono', 'Cascadia Code', 'Roboto Mono', monospace;
  }
  * { box-sizing: border-box; }
  body {
    font-family: var(--font-sans);
    color: var(--ward-900);
    background: #ffffff;
    padding: 28px;
    max-width: 560px;
    line-height: 1.5;
  }
  h1 { font-size: 1.25rem; font-weight: 700; margin: 0 0 2px; letter-spacing: -.01em; }
  .meta { color: var(--ward-600); font-size: .875rem; margin-bottom: 4px; }
  .patient { color: var(--ward-900); font-size: .875rem; font-weight: 600; margin-bottom: 20px; }
  .drug { margin-bottom: 14px; border-top: 1px solid var(--ward-400); padding-top: 12px; }
  .drug-name { font-weight: 700; }
  .dose-line {
    font-family: var(--font-mono);
    font-variant-numeric: tabular-nums;
    font-weight: 600;
    font-size: .95rem;
    margin: 3px 0 1px;
  }
  .signa { color: var(--ward-600); font-size: .8rem; margin-bottom: 4px; }
  .form-line {
    font-family: var(--font-mono);
    font-variant-numeric: tabular-nums;
    font-size: .875rem;
    color: var(--ward-900);
    margin: 3px 0 0 12px;
  }
  .form-note { font-size: .75rem; color: var(--ward-500); margin: 0 0 0 24px; }
  .disclaimer {
    margin-top: 20px;
    padding-top: 12px;
    border-top: 1px solid var(--ward-400);
    font-size: .75rem;
    color: var(--ward-600);
    line-height: 1.5;
  }
  .disclaimer strong { color: var(--ward-900); }
  .footer { margin-top: 10px; font-size: .7rem; color: var(--ward-500); }
  @media print { body { padding: 0; max-width: none; } }
</style>
</head><body>
<h1>Resep Puyer</h1>
<div class="meta">${weight} kg &middot; ${fmt(numDays)} hari &middot; ${date}</div>
${patientLabel ? `<div class="patient">Pasien: ${esc(patientLabel)}</div>` : ''}
${drugsHtml}
<div class="disclaimer">
  <strong>Bukan sistem penunjang keputusan klinis.</strong> DoseRx adalah kalkulator dosis —
  nilai di atas dihitung dari data yang dimasukkan dan referensi dosis umum, bukan rekomendasi
  klinis untuk pasien tertentu. Verifikasi terhadap panduan klinis terkini dan penilaian klinis
  langsung sebelum diberikan.
</div>
<div class="footer">Dibuat dengan DoseRx</div>
</body></html>`
}

interface PuyerPanelProps {
  onHistoryUpdated: () => void
}

export function PuyerPanel({ onHistoryUpdated: _onHistoryUpdated }: PuyerPanelProps) {
  // The weight comes from the patient bar. The recipe is a snapshot taken at
  // "Hitung Puyer", so a weight change afterwards invalidates it rather than
  // leaving a recipe on screen computed for a different weight.
  const { weightKg } = usePatient()
  const weight = weightKg != null ? toInput(weightKg) : ''
  const [days, setDays] = useState('3')
  const [patientLabel, setPatientLabel] = useState('')
  const [doseMode, setDoseMode] = useState<DoseMode>(() => loadDoseMode())
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [entries, setEntries] = useState<Record<string, PuyerEntry>>({})
  const [gridOpen, setGridOpen] = useState(true)
  const [calculated, setCalculated] = useState(false)
  const [weightError, setWeightError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  // True only when the grid is reopened by "Ubah pilihan" — the initial page
  // load must NOT steal focus into search.
  const [returningToGrid, setReturningToGrid] = useState(false)
  // Per-drug override rows are collapsed by default — for a 4-5 drug batch,
  // showing every dose/freq field flat undercuts the app's own
  // progressive-disclosure pattern (monograph, derivation). A row a
  // calculation failed for expands itself so the doctor doesn't have to
  // hunt for which one.
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set())

  useEffect(() => {
    setCalculated(false)
    setWeightError(null)
  }, [weightKg])

  const formRef = useRef<HTMLDivElement>(null)

  const doseUnit = doseMode === 'perDose' ? 'mg/kg/kali' : 'mg/kg/hari'

  function handleToggle(drug: DrugPreset) {
    setCalculated(false)
    setSelectedIds((prev) => {
      if (prev.includes(drug.id)) return prev.filter((id) => id !== drug.id)
      setEntries((e) => ({ ...e, [drug.id]: e[drug.id] ?? makeEntry(drug, doseMode) }))
      return [...prev, drug.id]
    })
  }

  function handleToggleMode(mode: DoseMode) {
    if (mode === doseMode) return
    setEntries((prev) => {
      const next: Record<string, PuyerEntry> = {}
      for (const [id, e] of Object.entries(prev)) {
        const f = parseNum(e.freq)
        const val = parseNum(e.dosePerKg)
        const dosePerKg =
          isFinite(val) && isFinite(f) && f > 0
            ? toInput(dayToMode(modeToDay(val, f, doseMode), f, mode))
            : toInput(dayToMode(e.drug.dosePerKg, e.drug.freq, mode))
        next[id] = { ...e, dosePerKg, result: null, suggestions: [], error: null }
      }
      return next
    })
    setDoseMode(mode)
    saveDoseMode(mode)
    setCalculated(false)
  }

  function handleProceed() {
    setGridOpen(false)
    setReturningToGrid(false)
    requestAnimationFrame(() =>
      formRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: 'nearest' })
    )
  }

  // Reopening the grid unmounts the focused button; send focus to search.
  function handleChangeSelection() {
    setGridOpen(true)
    setReturningToGrid(true)
    setCalculated(false)
  }

  function updateEntry(id: string, patch: Partial<Pick<PuyerEntry, 'dosePerKg' | 'freq'>>) {
    setCalculated(false)
    setEntries((prev) => ({ ...prev, [id]: { ...prev[id], ...patch, result: null, suggestions: [], error: null } }))
  }

  function resetDose(id: string) {
    const drug = entries[id]?.drug
    if (!drug) return
    updateEntry(id, { dosePerKg: toInput(dayToMode(drug.dosePerKg, drug.freq, doseMode)) })
  }

  function handleCalculate() {
    const w = weightKg
    if (w == null) {
      setWeightError('Isi berat pasien di bagian atas dulu.')
      focusPatientWeight()
      return
    }
    setWeightError(null)

    const updated: Record<string, PuyerEntry> = {}
    for (const id of selectedIds) {
      const entry = entries[id]
      if (!entry) continue
      const fq = parseNum(entry.freq)
      const out = calculate({
        weight: w,
        dosePerKg: modeToDay(parseNum(entry.dosePerKg), fq, doseMode),
        freq: fq,
        maxDay: entry.drug.maxDay,
        maxSingle: entry.drug.maxSingle,
      })
      const result = out.valid ? out : null
      const suggestions = result && entry.drug.availableForms
        ? suggestForms(result.perDose, entry.drug.availableForms)
        : []
      // A dose/freq that fails to parse or validate for THIS drug must not
      // silently drop the whole recipe — the doctor needs to know which
      // drug it was, at the row where they'd fix it.
      updated[id] = { ...entry, result, suggestions, error: out.valid ? null : errorCopy(out.error) }
    }
    setEntries((prev) => ({ ...prev, ...updated }))
    setCalculated(true)
    setExpandedIds((prev) => {
      const next = new Set(prev)
      for (const [id, e] of Object.entries(updated)) if (e.error) next.add(id)
      return next
    })
  }

  function toggleExpanded(id: string, open: boolean) {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (open) next.add(id)
      else next.delete(id)
      return next
    })
  }

  const orderedEntries = selectedIds.map((id) => entries[id]).filter(Boolean)
  // The recipe renders for whichever drugs calculated successfully; a
  // failed drug gets a per-row error instead of voiding the whole batch.
  const anyCalculated = calculated && orderedEntries.some((e) => e.result !== null)
  const failedEntries = calculated ? orderedEntries.filter((e) => e.error) : []
  const numDays = Math.max(1, parseInt(days) || 1)

  function handleCopyRecipe() {
    navigator.clipboard.writeText(buildRecipeText(orderedEntries, weight, numDays, patientLabel.trim()))
      .then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000) })
  }

  function handlePrintRecipe() {
    const popup = window.open('', '_blank', 'width=600,height=700')
    if (!popup) return
    popup.document.write(buildRecipePrintHtml(orderedEntries, weight, numDays, patientLabel.trim()))
    popup.document.close()
    popup.focus()
    popup.print()
  }

  return (
    <div className="panel">
      {/* Mode description now lives on the tab control (see App.tsx TABS). */}
      {/* ── Drug selection grid ────────────────────────── */}
      {gridOpen ? (
        <div className="puyer-grid-section">
          <DrugGrid
            mode="multi"
            drugs={ALL_DRUGS}
            selectedIds={selectedIds}
            onToggle={handleToggle}
            autoFocusSearch={returningToGrid}
          />

          {selectedIds.length > 0 && (
            <button className="btn btn--primary puyer-proceed-btn" onClick={handleProceed}>
              Lanjut dengan {fmt(selectedIds.length)} obat →
            </button>
          )}

          {selectedIds.length === 0 && (
            <p className="empty-hint" style={{ marginTop: 4 }}>
              Pilih minimal 2 obat untuk membuat resep puyer.
            </p>
          )}
        </div>
      ) : (
        <div className="selected-drugs-summary">
          <div className="selected-drugs-summary__chips">
            {orderedEntries.map((e) => (
              <span key={e.drug.id} className="drug-chip" data-group={groupOf(e.drug)}>
                {e.drug.name}
              </span>
            ))}
          </div>
          <button className="btn btn--ghost btn--sm" onClick={handleChangeSelection}>
            Ubah pilihan ↓
          </button>
        </div>
      )}

      {/* ── Form section ───────────────────────────────── */}
      {!gridOpen && (
        <div ref={formRef}>

          {weightError && <p className="error" role="alert">{weightError}</p>}

          {/* Days row — the weight lives in the patient bar */}
          <div className="puyer-meta-row">
            <div className="field">
              <label className="label" htmlFor="puyer-days">Jumlah hari</label>
              <input
                id="puyer-days"
                className={`input${isInvalidPositiveNumber(days) ? ' input--invalid' : ''}`}
                type="number"
                min="1"
                step="1"
                value={days}
                aria-invalid={isInvalidPositiveNumber(days)}
                onChange={(e) => { setDays(e.target.value); setCalculated(false) }}
              />
            </div>
          </div>

          {/* Optional — only carried on the printed/copied recipe, never sent
              anywhere. Same "initials only" nudge as history's patient field. */}
          <div className="field puyer-patient-field">
            <label className="label" htmlFor="puyer-patient">
              Inisial pasien <span className="label--optional">opsional</span>
            </label>
            <input
              id="puyer-patient"
              className="input"
              type="text"
              maxLength={20}
              placeholder="misal AB"
              value={patientLabel}
              onChange={(e) => setPatientLabel(e.target.value)}
            />
          </div>

          {/* Dose entry mode — puyer content per bungkus = per kali */}
          <div className="dose-mode">
            <span className="dose-mode__label">Cara hitung dosis</span>
            {/* Real radios: the browser supplies arrow-key selection, the
                grouping (shared name) and the checked state for free. The
                previous role="radio" buttons promised all three and delivered
                none of them. */}
            <div className="dose-mode__toggle">
              <input
                type="radio"
                id="puyer-mode-perdose"
                name="puyer-dose-mode"
                className="sr-only dose-mode__input"
                checked={doseMode === 'perDose'}
                onChange={() => handleToggleMode('perDose')}
              />
              <label className="dose-mode__btn" htmlFor="puyer-mode-perdose">Per kali</label>
              <input
                type="radio"
                id="puyer-mode-perday"
                name="puyer-dose-mode"
                className="sr-only dose-mode__input"
                checked={doseMode === 'perDay'}
                onChange={() => handleToggleMode('perDay')}
              />
              <label className="dose-mode__btn" htmlFor="puyer-mode-perday">Per hari</label>
            </div>
            {/* The convention was only explained after a result, inside a
                collapsed panel. The ambiguity bites HERE, at the toggle, on
                the one number the user might override. */}
            <p className="dose-mode__hint">
              Katalog menyimpan dosis sebagai <strong>mg/kg/hari</strong> (total sehari).
              Mode “Per kali” hanya mengubah cara angka ditampilkan — dibagi frekuensi —
              bukan besar dosisnya.
            </p>
          </div>

          {/* Per-drug dose overrides */}
          <div className="puyer-section-label">Sesuaikan dosis (opsional)</div>
          <div className="puyer-drug-list">
            {orderedEntries.map((entry) => {
              const defaultDose = dayToMode(entry.drug.dosePerKg, entry.drug.freq, doseMode)!
              const isOverridden = entry.dosePerKg !== toInput(defaultDose)
              const rMin = dayToMode(entry.drug.dosePerKgMin, entry.drug.freq, doseMode)
              const rMax = dayToMode(entry.drug.dosePerKgMax, entry.drug.freq, doseMode)
              const open = expandedIds.has(entry.drug.id)
              return (
                <details
                  key={entry.drug.id}
                  className="puyer-drug-row"
                  open={open}
                  onToggle={(e) => toggleExpanded(entry.drug.id, e.currentTarget.open)}
                >
                  <summary className="puyer-drug-row__summary">
                    <span className="puyer-drug-row__name">{entry.drug.name}</span>
                    <span className="puyer-drug-row__summary-dose">
                      {entry.dosePerKg} {doseUnit} · {entry.freq}×/hari
                    </span>
                    {isOverridden && <span className="override-badge">diubah</span>}
                    {entry.error && (
                      <ExclamationTriangleIcon
                        className="puyer-drug-row__error-flag"
                        width="1em"
                        height="1em"
                        aria-label="Ada kesalahan pada dosis obat ini"
                      />
                    )}
                  </summary>
                  <div className="puyer-drug-row__body">
                    <div className="puyer-drug-row__inputs">
                      <div className="field">
                        <div className="label-row">
                          <label className="label">{doseUnit}</label>
                          {isOverridden && (
                            <button
                              className="reset-btn"
                              onClick={() => resetDose(entry.drug.id)}
                              aria-label={`Reset dosis ${entry.drug.name} ke ${fmt(defaultDose)} ${doseUnit}`}
                            >
                              <span aria-hidden="true">↺ {fmt(defaultDose)}</span>
                            </button>
                          )}
                        </div>
                        <input
                          className={`input input--sm${isOverridden ? ' input--overridden' : ''}${isInvalidPositiveNumber(entry.dosePerKg) ? ' input--invalid' : ''}`}
                          type="text"
                          inputMode="decimal"
                          value={entry.dosePerKg}
                          aria-invalid={isInvalidPositiveNumber(entry.dosePerKg)}
                          onChange={(e) => updateEntry(entry.drug.id, { dosePerKg: e.target.value })}
                        />
                      </div>
                      <div className="field">
                        <label className="label">×/hari</label>
                        <input
                          className={`input input--sm${isInvalidPositiveNumber(entry.freq) ? ' input--invalid' : ''}`}
                          type="text"
                          inputMode="decimal"
                          value={entry.freq}
                          aria-invalid={isInvalidPositiveNumber(entry.freq)}
                          onChange={(e) => updateEntry(entry.drug.id, { freq: e.target.value })}
                        />
                      </div>
                      {rMin != null && rMax != null && (
                        <span className="puyer-dose-range">
                          [{fmt(rMin)}–{fmt(rMax)}]
                        </span>
                      )}
                    </div>
                    {/* Named at the exact row that caused it — a failed drug
                        used to just make "Hitung Puyer" produce nothing. */}
                    {entry.error && (
                      <p className="error puyer-drug-row__error" role="alert">
                        {entry.drug.name}: {entry.error}
                      </p>
                    )}
                  </div>
                </details>
              )
            })}
          </div>

          <button className="btn btn--primary" onClick={handleCalculate}>
            Hitung Puyer
          </button>

          {/* Mounted before the recipe exists, so the announcement fires on
              text change rather than on insertion. */}
          <p className="sr-only" role="status">
            {anyCalculated
              ? failedEntries.length > 0
                ? `Resep puyer siap untuk ${fmt(orderedEntries.length - failedEntries.length)} dari ${fmt(orderedEntries.length)} obat, ${weight} kilogram, ${fmt(numDays)} hari.`
                : `Resep puyer siap: ${fmt(orderedEntries.length)} obat, ${weight} kilogram, ${fmt(numDays)} hari.`
              : ''}
          </p>

          {/* A batch-level summary when some — or all — drugs failed. The
              per-row errors above name the specifics; this says how many
              were affected without requiring a re-scroll, and covers the
              all-failed case where there's no recipe card to anchor to. */}
          {calculated && failedEntries.length > 0 && (
            <p className="error" role="alert" style={{ marginTop: 4 }}>
              {anyCalculated
                ? `${fmt(failedEntries.length)} dari ${fmt(orderedEntries.length)} obat tidak bisa dihitung — perbaiki dosis/frekuensi yang ditandai di atas.`
                : 'Belum ada resep — perbaiki dosis/frekuensi yang ditandai di atas.'}
            </p>
          )}

          {/* ── Recipe card ───────────────────────────────── */}
          {anyCalculated && (
            <div className="puyer-recipe">
              <div className="puyer-recipe__header">
                <span className="puyer-recipe__title">Resep Puyer</span>
                <div className="puyer-recipe__meta">
                  <span className="puyer-recipe__weight">{weight} kg</span>
                  <span className="puyer-recipe__days">{fmt(numDays)} hari</span>
                </div>
              </div>

              {/* Pointless above a batch where every drug lacks a published
                  range — every row would show only the "—" placeholder. */}
              {orderedEntries.some(
                (e) => e.result && e.drug.dosePerKgMin != null && e.drug.dosePerKgMax != null,
              ) && <DosePositionBandLegend />}

              <ul className="puyer-recipe__list">
                {orderedEntries.map((entry) => {
                  if (!entry.result) return null
                  const freq = parseNum(entry.freq)
                  const totalBungkus = freq * numDays
                  const solidS = entry.suggestions.filter(
                    (s) => s.form === 'tablet' || s.form === 'capsule',
                  )
                  const liquidS = entry.suggestions.filter(
                    (s) => s.form === 'syrup' || s.form === 'drop',
                  )

                  return (
                    <li key={entry.drug.id} className="puyer-recipe__item">
                      <div className="puyer-recipe__drug-name">
                        {entry.drug.name}
                        {/* Citation at the rule, not in a footnote block. */}
                        {entry.drug.source && (
                          <span className="puyer-recipe__cite"> · {entry.drug.source}</span>
                        )}
                      </div>
                      <div className="puyer-recipe__dose-line">
                        <span className="puyer-recipe__perdose">{fmt(entry.result.perDose)} mg/dosis</span>
                        <span className="puyer-recipe__freq">{freqLabel(freq)}</span>
                        {(entry.result.cappedByMaxDay || entry.result.cappedByMaxSingle) && (
                          <span className="badge badge--warn">cap</span>
                        )}
                      </div>

                      <DerivationChain steps={entry.result.steps} />

                      <DosePositionBandCompact
                        drugName={entry.drug.name}
                        dosePerKgPerDay={modeToDay(parseNum(entry.dosePerKg), freq, doseMode)}
                        rangeMin={entry.drug.dosePerKgMin}
                        rangeMax={entry.drug.dosePerKgMax}
                        maxDailyCap={entry.drug.maxDay}
                        capFromWeightKg={entry.result.capFromWeightKg}
                        weightKg={parseNum(weight)}
                      />

                      {/* Where the bungkus count comes from — it drives every
                          total below and appeared as a bare number. */}
                      <div className="puyer-recipe__working">
                        {fmt(freq)}× sehari × {fmt(numDays)} hari = <strong>{fmt(totalBungkus)} bungkus</strong>
                        {' · '}total bahan = {fmt(entry.result.perDose)} mg × {fmt(totalBungkus)}
                        {' = '}<strong>{fmt(round2(entry.result.perDose * totalBungkus))} mg</strong>
                      </div>

                      {solidS.length > 0 && (
                        <div className="puyer-recipe__forms-block">
                          {solidS.map((s, i) => {
                            // Total tabs = exact mg needed ÷ tablet strength
                            // NOT rounded-fraction × bungkus (that inflates the total)
                            const totalUnits = round2((entry.result!.perDose * totalBungkus) / s.strength)
                            const unit = s.form === 'capsule' ? 'kap' : 'tab'
                            return (
                              <div key={i} className="puyer-form-row">
                                <span className="suggestion-chip suggestion-chip--solid">{s.display}</span>
                                <span className="puyer-form-total">
                                  × {fmt(totalBungkus)} bungkus = <strong>{formatQty(totalUnits, unit)}</strong>
                                </span>
                              </div>
                            )
                          })}
                        </div>
                      )}

                      {liquidS.length > 0 && (
                        <div className="puyer-recipe__forms-block">
                          {liquidS.map((s, i) => {
                            const totalMl = round2((entry.result!.perDose * totalBungkus) / s.strength)
                            return (
                              <div key={i} className="puyer-form-row">
                                <span className="suggestion-chip suggestion-chip--liquid">{s.display}</span>
                                <span className="puyer-form-total">
                                  × {fmt(totalBungkus)} bungkus = <strong>{fmt(totalMl)} mL</strong>
                                </span>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>

              {/* The assumption the whole mode rests on, stated where the
                  recipe is read rather than nowhere at all. */}
              <p className="puyer-recipe__assumption">
                Perhitungan mengasumsikan bahan tercampur rata dan terbagi sama banyak ke
                setiap bungkus. Ketepatan tiap bungkus bergantung pada peracikan — untuk obat
                dengan rentang aman sempit, pertimbangkan sediaan jadi.
              </p>

              {/* ── Bungkus summary ──── */}
              <div className="puyer-recipe__bungkus-summary">
                {orderedEntries
                  .filter((e) => e.result)
                  .map((entry) => {
                    const freq = parseNum(entry.freq)
                    const totalBungkus = freq * numDays
                    return (
                      <div key={entry.drug.id} className="puyer-bungkus-row">
                        <span className="puyer-bungkus-drug">{entry.drug.name}</span>
                        <span className="puyer-bungkus-count">
                          {freqLabel(freq)} × {fmt(numDays)} hari = <strong>{fmt(totalBungkus)} bungkus</strong>
                        </span>
                      </div>
                    )
                  })}
              </div>

              <div className="puyer-recipe__actions">
                <button className="btn btn--ghost btn--sm" onClick={handleCopyRecipe}>
                  {copied ? <><CheckIcon width="1em" height="1em" aria-hidden="true" /> Disalin</> : 'Salin Resep'}
                </button>
                <button className="btn btn--ghost btn--sm" onClick={handlePrintRecipe}>
                  Cetak
                </button>
              </div>

              <div className="puyer-recipe__footer">
                Campur semua bahan untuk tiap bungkus, berikan sesuai frekuensi masing-masing obat.
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
