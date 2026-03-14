import { describe, it, expect } from 'vitest'
import {
  CURRENCY_PATTERNS, PERCENTAGE_PATTERN, RATIO_PATTERN,
  BARE_NUMBER_PATTERN, YEAR_PATTERN, EXCLUDE_KEYWORDS_PATTERN,
} from '../../src/engine/patterns'

const testPattern = (patterns: RegExp | RegExp[], text: string): boolean => {
  const list = Array.isArray(patterns) ? patterns : [patterns]
  return list.some(p => { p.lastIndex = 0; return p.test(text) })
}

describe('Currency patterns', () => {
  it('matches ₹ with million', () => expect(testPattern(CURRENCY_PATTERNS, '₹1,234.56 million')).toBe(true))
  it('matches INR mn', () => expect(testPattern(CURRENCY_PATTERNS, 'INR 500 mn')).toBe(true))
  it('matches Rs. crore', () => expect(testPattern(CURRENCY_PATTERNS, 'Rs. 1,000 crore')).toBe(true))
  it('matches bare ₹ amount', () => expect(testPattern(CURRENCY_PATTERNS, '₹500')).toBe(true))
  it('matches Rs lakh', () => expect(testPattern(CURRENCY_PATTERNS, 'Rs 45 lakh')).toBe(true))
  it('does not match plain number', () => expect(testPattern(CURRENCY_PATTERNS, '500')).toBe(false))
})
describe('Percentage pattern', () => {
  it('matches 12.5%', () => expect(testPattern(PERCENTAGE_PATTERN, '12.5%')).toBe(true))
  it('matches 100%', () => expect(testPattern(PERCENTAGE_PATTERN, '100%')).toBe(true))
  it('does not match 100', () => expect(testPattern(PERCENTAGE_PATTERN, '100')).toBe(false))
})
describe('Ratio pattern', () => {
  it('matches 2.5x', () => expect(testPattern(RATIO_PATTERN, '2.5x')).toBe(true))
  it('matches 3x', () => expect(testPattern(RATIO_PATTERN, '3x')).toBe(true))
  it('does not match 3xtra', () => expect(testPattern(RATIO_PATTERN, '3xtra')).toBe(false))
})
describe('Bare number pattern', () => {
  it('matches 1,234', () => expect(testPattern(BARE_NUMBER_PATTERN, '1,234')).toBe(true))
  it('matches 1,234,567', () => expect(testPattern(BARE_NUMBER_PATTERN, '1,234,567')).toBe(true))
  it('does not match 999', () => expect(testPattern(BARE_NUMBER_PATTERN, '999')).toBe(false))
})
describe('Exclusion patterns', () => {
  it('matches year 2019', () => { YEAR_PATTERN.lastIndex = 0; expect(YEAR_PATTERN.test('2019')).toBe(true) })
  it('matches year 1998', () => { YEAR_PATTERN.lastIndex = 0; expect(YEAR_PATTERN.test('1998')).toBe(true) })
  it('does not match 12345', () => { YEAR_PATTERN.lastIndex = 0; expect(YEAR_PATTERN.test('12345')).toBe(false) })
  it('matches Exhibit keyword', () => { EXCLUDE_KEYWORDS_PATTERN.lastIndex = 0; expect(EXCLUDE_KEYWORDS_PATTERN.test('Exhibit')).toBe(true) })
  it('matches TABLE keyword', () => { EXCLUDE_KEYWORDS_PATTERN.lastIndex = 0; expect(EXCLUDE_KEYWORDS_PATTERN.test('TABLE')).toBe(true) })
})
