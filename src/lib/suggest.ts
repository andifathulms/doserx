import { DrugForm } from '../data/drugs'
import { fmt } from './format'

export interface FormSuggestion {
  form: string
  strength: number
  count: number       // e.g. 0.5, 1, 1.5
  display: string     // e.g. "½ tab 500mg"
  actualDose: number  // mg actually delivered
  label?: string
}

// Practical fractions used in Indonesian clinical practice
const SOLID_FRACTIONS = [0.25, 0.5, 0.75, 1, 1.5, 2, 2.5, 3, 4]

const FRACTION_LABEL: Record<number, string> = {
  0.25: '¼',
  0.5: '½',
  0.75: '¾',
  1: '1',
  1.5: '1½',
  2: '2',
  2.5: '2½',
  3: '3',
  4: '4',
}

const FORM_LABEL: Record<string, string> = {
  tablet: 'tab',
  capsule: 'kap',
  syrup: 'mL',
  vial: 'vial',
  nebule: 'nebule',
  ampoule: 'amp',
  rectal: 'supp',
  drop: 'tetes',
}

function roundToFraction(exact: number, fractions: number[]): number {
  let best = fractions[0]
  let bestDiff = Math.abs(exact - fractions[0])
  for (const f of fractions) {
    const diff = Math.abs(exact - f)
    if (diff < bestDiff) {
      bestDiff = diff
      best = f
    }
  }
  return best
}

function round2(v: number): number {
  return Math.round(v * 100) / 100
}

// ── Per-preparation dosing lines (with a range when a dose range is known) ────

const FORM_NAME: Record<string, string> = {
  tablet: 'Tablet',
  capsule: 'Kapsul',
  syrup: 'Sirup',
  drop: 'Drop',
  rectal: 'Supp',
  nebule: 'Nebul',
  vial: 'Vial',
  ampoule: 'Ampul',
  sachet: 'Sachet',
}

export interface FormDoseLine {
  key: string
  name: string // e.g. "Sirup 120mg/5mL"
  unit: string // "mL" | "tab" | ...
  value: string // recommended amount, formatted
  range?: string // e.g. "4.2–6.3" or "¼–½" when min/max differ
  kind: 'solid' | 'liquid'
  /**
   * What this preparation ACTUALLY delivers at the recommended amount, and how
   * far that is from the calculated dose.
   *
   * Solids can only be split into practical fractions, so "½ tab" of a 500mg
   * tablet delivers 250mg whether the calculation said 250 or 320. Every other
   * figure in the app is exact to a decimal; this step silently approximates,
   * and it is the only step that reaches the patient — so the delivered dose
   * and the gap are computed here rather than discarded. Liquids are measured
   * continuously, so they carry no meaningful delta and leave these undefined.
   */
  deliveredMg?: number
  deltaMg?: number
}

function formName(f: DrugForm): string {
  const base = FORM_NAME[f.form] ?? f.form
  if (f.label) return `${base} ${f.label}`
  if (f.form === 'tablet' || f.form === 'capsule' || f.form === 'rectal') {
    return `${base} ${fmt(f.strength)} mg`
  }
  return base
}

function solidCount(mg: number, strength: number): number {
  return roundToFraction(mg / strength, SOLID_FRACTIONS)
}
function solidAmt(mg: number, strength: number): string {
  const c = solidCount(mg, strength)
  return FRACTION_LABEL[c] ?? fmt(c)
}
function liquidAmt(mg: number, strength: number): string {
  return fmt(round2(mg / strength))
}

/**
 * Concrete amount to give for each available preparation at the per-dose value,
 * with a low–high range when perDoseMin/Max are supplied and differ.
 * Injectable-only forms (vial/ampoule/nebule) are left to the main volume calc.
 */
export function describeForms(
  forms: DrugForm[],
  perDose: number,
  perDoseMin?: number,
  perDoseMax?: number,
): FormDoseLine[] {
  if (perDose <= 0) return []
  const hasRange =
    perDoseMin != null && perDoseMax != null && perDoseMin > 0 && perDoseMin !== perDoseMax

  const lines: FormDoseLine[] = []
  for (const f of forms) {
    const solid = f.form === 'tablet' || f.form === 'capsule' || f.form === 'rectal'
    const liquid = f.form === 'syrup' || f.form === 'drop'
    if (!solid && !liquid) continue
    if (f.strength <= 0) continue

    const unit = FORM_LABEL[f.form] ?? f.form
    const value = solid ? solidAmt(perDose, f.strength) : liquidAmt(perDose, f.strength)

    let range: string | undefined
    if (hasRange) {
      const lo = solid ? solidAmt(perDoseMin!, f.strength) : liquidAmt(perDoseMin!, f.strength)
      const hi = solid ? solidAmt(perDoseMax!, f.strength) : liquidAmt(perDoseMax!, f.strength)
      if (lo !== hi) range = `${lo}–${hi}`
    }

    const line: FormDoseLine = {
      key: `${f.form}-${fmt(f.strength)}-${f.label ?? ''}`,
      name: formName(f),
      unit,
      value,
      range,
      kind: solid ? 'solid' : 'liquid',
    }

    if (solid) {
      const delivered = round2(solidCount(perDose, f.strength) * f.strength)
      line.deliveredMg = delivered
      line.deltaMg = round2(delivered - perDose)
    }

    lines.push(line)
  }
  return lines
}

export function suggestForms(perDose: number, forms: DrugForm[]): FormSuggestion[] {
  if (perDose <= 0) return []

  const suggestions: FormSuggestion[] = []

  for (const f of forms) {
    if (f.form === 'tablet' || f.form === 'capsule') {
      const exact = perDose / f.strength
      const count = roundToFraction(exact, SOLID_FRACTIONS)
      const formLabel = FORM_LABEL[f.form]
      const countLabel = FRACTION_LABEL[count] ?? fmt(count)
      const labelPart = f.label ? ` (${f.label})` : ''
      suggestions.push({
        form: f.form,
        strength: f.strength,
        count,
        display: `${countLabel} ${formLabel} ${fmt(f.strength)} mg${labelPart}`,
        actualDose: round2(count * f.strength),
        label: f.label,
      })
    } else if (f.form === 'syrup' || f.form === 'drop') {
      // strength is mg/mL for liquids
      const vol = round2(perDose / f.strength)
      const labelPart = f.label ? ` (${f.label})` : ''
      suggestions.push({
        form: f.form,
        strength: f.strength,
        count: vol,
        display: `${fmt(vol)} mL${labelPart}`,
        actualDose: round2(vol * f.strength),
        label: f.label,
      })
    } else if (f.form === 'rectal') {
      // pick the nearest rectal suppository
      const count = roundToFraction(perDose / f.strength, SOLID_FRACTIONS)
      const countLabel = FRACTION_LABEL[count] ?? fmt(count)
      const labelPart = f.label ? ` — ${f.label}` : ''
      suggestions.push({
        form: f.form,
        strength: f.strength,
        count,
        display: `${countLabel} supp ${fmt(f.strength)} mg${labelPart}`,
        actualDose: round2(count * f.strength),
        label: f.label,
      })
    }
    // vials and ampoules: volume is handled by the main concentration calc
  }

  return suggestions
}
