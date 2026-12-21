import { InfusionDoseUnit, isWeightFreeUnit } from '../data/infusionDrugs'
import { fmt } from './format'

export interface InfusionInput {
  weight: number          // kg
  dose: number            // in doseUnit
  doseUnit: InfusionDoseUnit
  stockConcentration: number  // mcg/mL or mg/mL
  stockUnit: string
  diluentVolume: number   // mL total bag volume
}

/** One link in the infusion derivation, display-ready. See CalcStep. */
export interface InfusionStep {
  expression: string
  result: string
}

export interface InfusionResult {
  valid: true
  ratePerHr: number       // mL/hr
  dropsMacro: number      // drops/min (macro: 20 drops/mL)
  dropsMicro: number      // drops/min (micro: 60 drops/min)
  /** Dose × weight, in the dose's own time base — mcg/kg/min × kg = mcg/min. */
  totalDose: number
  /** e.g. 'mcg/mnt', 'mg/jam' — the dose unit with /kg removed. */
  totalDoseUnit: string
  /**
   * The working. This mode hides the app's most error-prone arithmetic — a
   * mg->mcg factor of 1000 and an hr->min factor of 60 — inside a single
   * mL/jam figure, which is exactly how thousand-fold infusion errors survive
   * unnoticed. Every conversion gets its own visible line.
   */
  steps: InfusionStep[]
}

export interface InfusionError {
  valid: false
  error: string
}

export function calculateInfusion(input: InfusionInput): InfusionResult | InfusionError {
  const { weight, dose, doseUnit, stockConcentration, diluentVolume } = input

  const weightFree = isWeightFreeUnit(doseUnit)
  if (!weightFree && (!isFinite(weight) || weight <= 0)) return { valid: false, error: 'Masukkan berat badan yang valid.' }
  if (!isFinite(dose) || dose <= 0) return { valid: false, error: 'Masukkan dosis yang valid.' }
  if (!isFinite(stockConcentration) || stockConcentration <= 0) return { valid: false, error: 'Masukkan konsentrasi stok yang valid.' }
  if (!isFinite(diluentVolume) || diluentVolume <= 0) return { valid: false, error: 'Masukkan volume pelarut yang valid.' }

  if (weightFree) return calculateWeightFree(input)

  const steps: InfusionStep[] = []
  // Base unit after normalisation — mcg for mass drugs, unit for the rest.
  const baseUnit = doseUnit === 'unit/kg/hr' ? 'unit' : 'mcg'

  // Convert everything to mcg/hr or mg/hr per mL stock
  let dosePerMin_perKg: number  // in the unit's base (mcg or mg) per kg per min

  switch (doseUnit) {
    case 'mcg/kg/min':
      dosePerMin_perKg = dose
      break
    case 'mcg/kg/hr':
      dosePerMin_perKg = dose / 60
      steps.push({
        expression: `${fmt(dose)} mcg/kg/jam ÷ 60 mnt`,
        result: `${fmt(round4(dosePerMin_perKg))} mcg/kg/mnt`,
      })
      break
    case 'mg/kg/hr':
      dosePerMin_perKg = (dose * 1000) / 60  // convert mg→mcg, hr→min
      steps.push({
        expression: `${fmt(dose)} mg/kg/jam × 1000 mcg/mg ÷ 60 mnt`,
        result: `${fmt(round4(dosePerMin_perKg))} mcg/kg/mnt`,
      })
      break
    case 'unit/kg/hr':
      dosePerMin_perKg = dose / 60
      steps.push({
        expression: `${fmt(dose)} unit/kg/jam ÷ 60 mnt`,
        result: `${fmt(round4(dosePerMin_perKg))} unit/kg/mnt`,
      })
      break
    default:
      return { valid: false, error: 'Satuan dosis tidak dikenal.' }
  }

  // Total dose per minute in same unit as stockConcentration
  // stockConcentration is in mcg/mL for mcg-based drugs, mg/mL for mg-based
  const isMg = doseUnit === 'mg/kg/hr'
  const stockConc_base = isMg ? stockConcentration * 1000 : stockConcentration // normalise to mcg/mL

  if (isMg) {
    steps.push({
      expression: `Stok ${fmt(stockConcentration)} mg/mL × 1000 mcg/mg`,
      result: `${fmt(round4(stockConc_base))} mcg/mL`,
    })
  }

  const totalDosePerMin = dosePerMin_perKg * weight // mcg/min total patient dose
  steps.push({
    expression: `${fmt(round4(dosePerMin_perKg))} ${baseUnit}/kg/mnt × ${fmt(weight)} kg`,
    result: `${fmt(round4(totalDosePerMin))} ${baseUnit}/mnt`,
  })

  // Rate = (dose mcg/min) / (concentration mcg/mL) → mL/min → ×60 → mL/hr
  const ratePerHr = round2((totalDosePerMin / stockConc_base) * 60)
  steps.push({
    expression: `${fmt(round4(totalDosePerMin))} ${baseUnit}/mnt ÷ ${fmt(round4(stockConc_base))} ${baseUnit}/mL × 60 mnt`,
    result: `${fmt(ratePerHr)} mL/jam`,
  })

  const dropsMacro = round1((ratePerHr / 60) * 20)  // macro 20 gtt/mL
  const dropsMicro = round1((ratePerHr / 60) * 60)  // micro 60 gtt/mL
  steps.push({
    expression: `${fmt(ratePerHr)} mL/jam ÷ 60 mnt × 20 tetes/mL (makro)`,
    result: `${fmt(dropsMacro)} tpm`,
  })
  steps.push({
    expression: `${fmt(ratePerHr)} mL/jam ÷ 60 mnt × 60 tetes/mL (mikro)`,
    result: `${fmt(dropsMicro)} tpm`,
  })

  // Dose × weight stays in the dose's own time base. This used to relabel
  // mcg/kg/min as "mcg/total hr" while keeping the per-minute number — a
  // 60× mislabel on the total shown beside the drip rate and in the copied
  // text. The total is now per minute for per-minute units, per hour for
  // per-hour ones, and says so.
  const totalDose = round2(dose * weight)
  const totalDoseUnit = doseUnit.replace('/kg', '').replace('/min', '/mnt').replace('/hr', '/jam')

  return { valid: true, ratePerHr, dropsMacro, dropsMicro, totalDose, totalDoseUnit, steps }
}

/**
 * Whole-patient drips (mcg/min, mg/hr) — the adult way of writing a titrated
 * vasodilator. Same output shape and the same visible working as the
 * weight-based path, minus the × kg step; the working says the weight is not
 * used, so a missing or wrong weight can't be mistaken as having mattered.
 */
function calculateWeightFree(input: InfusionInput): InfusionResult {
  const { dose, doseUnit, stockConcentration } = input
  const steps: InfusionStep[] = []
  let dosePerMin: number // mcg/min
  if (doseUnit === 'mg/hr') {
    dosePerMin = (dose * 1000) / 60
    steps.push({
      expression: `${fmt(dose)} mg/jam × 1000 mcg/mg ÷ 60 mnt (tanpa berat badan)`,
      result: `${fmt(round4(dosePerMin))} mcg/mnt`,
    })
  } else {
    dosePerMin = dose
    steps.push({ expression: `${fmt(dose)} mcg/mnt (tanpa berat badan)`, result: `${fmt(dose)} mcg/mnt` })
  }
  const stockIsMg = doseUnit === 'mg/hr'
  const stockMcg = stockIsMg ? stockConcentration * 1000 : stockConcentration
  if (stockIsMg) {
    steps.push({
      expression: `Stok ${fmt(stockConcentration)} mg/mL × 1000 mcg/mg`,
      result: `${fmt(round4(stockMcg))} mcg/mL`,
    })
  }
  const ratePerHr = round2((dosePerMin / stockMcg) * 60)
  steps.push({
    expression: `${fmt(round4(dosePerMin))} mcg/mnt ÷ ${fmt(round4(stockMcg))} mcg/mL × 60 mnt`,
    result: `${fmt(ratePerHr)} mL/jam`,
  })
  const dropsMacro = round1((ratePerHr / 60) * 20)
  const dropsMicro = round1((ratePerHr / 60) * 60)
  steps.push({ expression: `${fmt(ratePerHr)} mL/jam ÷ 60 mnt × 20 tetes/mL (makro)`, result: `${fmt(dropsMacro)} tpm` })
  steps.push({ expression: `${fmt(ratePerHr)} mL/jam ÷ 60 mnt × 60 tetes/mL (mikro)`, result: `${fmt(dropsMicro)} tpm` })
  return {
    valid: true,
    ratePerHr,
    dropsMacro,
    dropsMicro,
    totalDose: round2(dose),
    totalDoseUnit: doseUnit === 'mg/hr' ? 'mg/jam' : 'mcg/mnt',
    steps,
  }
}

function round2(v: number): number { return Math.round(v * 100) / 100 }
/** Intermediate values keep more precision than the displayed result, so the
 *  working never looks like it disagrees with itself. */
function round4(v: number): number { return Math.round(v * 10000) / 10000 }
function round1(v: number): number { return Math.round(v * 10) / 10 }
