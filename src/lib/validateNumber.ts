import { parseNum } from './format'

/**
 * Live validity check for a numeric text field, shared by every panel's
 * weight/dose/frequency/concentration inputs. Empty is never "invalid" —
 * an untouched field shouldn't flash red before the doctor has typed
 * anything; calculate.ts still rejects an empty/blank submit on its own.
 * Accepts either decimal mark ("12,5" or "12.5") — see lib/format.
 */
export function isInvalidPositiveNumber(value: string): boolean {
  if (value.trim() === '') return false
  const n = parseNum(value)
  return !isFinite(n) || n <= 0
}
