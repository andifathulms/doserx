import { useEffect, useState } from 'react'
import { CalcResult } from './calculate'
import { fmt } from './format'

/**
 * Screen-reader summary of a calculation.
 *
 * The result card is a grid of tiles that reads as disconnected fragments out
 * of context, so the live region gets one spoken sentence with the figures
 * that matter: what to give, how often, and whether a ceiling intervened.
 * Presentation copy only — the numbers come from calculate(), nothing is
 * recomputed here.
 */
export function announceResult(
  drugName: string,
  result: CalcResult,
  freq: number,
): string {
  const parts = [`${drugName}: ${fmt(result.perDose)} miligram per kali, ${fmt(freq)} kali sehari`]
  if (result.volume != null) parts.push(`${fmt(result.volume)} mililiter per kali`)
  parts.push(`total ${fmt(result.dailyDose)} miligram per hari`)
  if (result.cappedByMaxDay) parts.push('dosis harian dibatasi ke maksimum')
  if (result.cappedByMaxSingle) parts.push('dosis per kali dibatasi ke maksimum')
  return `${parts.join(', ')}.`
}

/**
 * The value, once it has stopped changing for `ms`.
 *
 * Results are live now — they update on every keystroke — so a live region
 * fed the raw result would read "1 miligram… 14 miligram… 140 miligram" as
 * the weight is typed. Announcing the settled value says it once.
 */
export function useSettled<T>(value: T, ms = 700): T {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setSettled(value), ms)
    return () => clearTimeout(id)
  }, [value, ms])
  return settled
}
