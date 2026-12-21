/**
 * Numbers as an Indonesian clinician writes them: decimal COMMA, no digit
 * grouping, leading zero kept, no trailing zeros.
 *
 *   fmt(187.5)  → "187,5"     fmt(0.05) → "0,05"     fmt(1000) → "1000"
 *
 * Why one module: the UI used to render engine numbers straight into JSX, so
 * the decimal mark was whatever String(n) gave — a point — while Indonesian
 * charts, labels and colleagues write a comma. A dose screen that mixes the
 * two invites the worst kind of misread ("1.000" is one in English and a
 * thousand in Bahasa). Every displayed number goes through fmt(); every typed
 * number comes back through parseNum(), which accepts either mark.
 *
 * Rounding stays where it was — in the engines, per quantity (roundMg,
 * round2, …). fmt() only spells a number that has already been rounded; it
 * never decides precision, so a dose and its volume cannot disagree because
 * of formatting.
 */

/** Shown wherever a number cannot be computed. Never "NaN" or "Infinity". */
export const NO_VALUE = '—'

/** Display form of a number: decimal comma, no grouping. Non-finite → "—". */
export function fmt(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return NO_VALUE
  if (Object.is(n, -0)) n = 0
  let s = String(n)
  // String() switches to exponent form below 1e-6 / above 1e21. Neither is a
  // dose anyone should see as "1e-7"; spell it out and drop trailing zeros.
  if (/e/i.test(s)) s = n.toFixed(12).replace(/\.?0+$/, '')
  return s.replace('.', ',')
}

/**
 * Value for an editable field. Same spelling as fmt(), but empty rather than
 * "—" when there is nothing to show, so the field stays typeable.
 */
export function toInput(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return ''
  return fmt(n)
}

/**
 * Parse what a person typed: "12,5", "12.5", " 12,5 " → 12.5. One decimal
 * mark, either kind; no grouping (a field holding "1.000,5" is ambiguous and
 * is rejected rather than guessed at). Anything else → NaN, which every
 * engine already treats as invalid.
 */
export function parseNum(input: string | null | undefined): number {
  if (input == null) return NaN
  const s = input.trim().replace(/\s+/g, '')
  if (!/^[-+]?(\d+([.,]\d*)?|[.,]\d+)$/.test(s)) return NaN
  return Number(s.replace(',', '.'))
}
