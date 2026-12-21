import { describe, expect, it } from 'vitest'
import { fmt, parseNum, toInput, NO_VALUE } from './format'

describe('fmt — decimal comma, no grouping', () => {
  it('uses a comma as the decimal mark', () => {
    expect(fmt(187.5)).toBe('187,5')
    expect(fmt(7.25)).toBe('7,25')
  })

  it('keeps the leading zero and adds no trailing zeros', () => {
    expect(fmt(0.5)).toBe('0,5')
    expect(fmt(0.028)).toBe('0,028')
    expect(fmt(5)).toBe('5')
    expect(fmt(5.0)).toBe('5')
  })

  it('never groups digits, so 1000 cannot be read as one', () => {
    expect(fmt(1000)).toBe('1000')
    expect(fmt(200000)).toBe('200000')
  })

  it('spells out very small numbers instead of exponent form', () => {
    expect(fmt(0.0000005)).toBe('0,0000005')
  })

  it('shows a dash, never NaN or Infinity', () => {
    expect(fmt(NaN)).toBe(NO_VALUE)
    expect(fmt(Infinity)).toBe(NO_VALUE)
    expect(fmt(undefined)).toBe(NO_VALUE)
    expect(fmt(null)).toBe(NO_VALUE)
  })

  it('normalises negative zero', () => {
    expect(fmt(-0)).toBe('0')
  })
})

describe('toInput', () => {
  it('formats like fmt but leaves an empty field empty', () => {
    expect(toInput(2.5)).toBe('2,5')
    expect(toInput(undefined)).toBe('')
    expect(toInput(NaN)).toBe('')
  })
})

describe('parseNum — accepts either decimal mark', () => {
  it('reads a comma or a point', () => {
    expect(parseNum('12,5')).toBe(12.5)
    expect(parseNum('12.5')).toBe(12.5)
    expect(parseNum(' 12,5 ')).toBe(12.5)
    expect(parseNum(',5')).toBe(0.5)
    expect(parseNum('3')).toBe(3)
  })

  it('round-trips with fmt', () => {
    for (const n of [0.028, 1.5, 187.5, 1000]) expect(parseNum(fmt(n))).toBe(n)
  })

  it('rejects anything ambiguous or non-numeric as NaN', () => {
    expect(parseNum('')).toBeNaN()
    expect(parseNum('abc')).toBeNaN()
    expect(parseNum('12kg')).toBeNaN()
    expect(parseNum('1.000,5')).toBeNaN()
    expect(parseNum('1,2,3')).toBeNaN()
    expect(parseNum(undefined)).toBeNaN()
  })
})
