import { describe, it, expect } from 'vitest'
import { detect } from '../../src/engine/DetectionEngine'
import type { ParsedPage } from '../../src/types'

const page = (text: string, pageNum = 1): ParsedPage => ({
  pageNum, text,
  items: [{ text, bbox: { x: 10, y: 100, width: 200, height: 12 }, itemIndex: 0 }],
})

describe('detect — strict mode', () => {
  it('detects INR million figure', () => {
    const r = detect([page('Revenue: INR 1,234.56 million')], 'strict')
    expect(r).toHaveLength(1); expect(r[0].type).toBe('currency')
  })
  it('detects ₹ crore', () => {
    const r = detect([page('Cost: ₹500 crore')], 'strict')
    expect(r).toHaveLength(1); expect(r[0].type).toBe('currency')
  })
  it('detects percentage', () => {
    const r = detect([page('Gross margin: 34.5%')], 'strict')
    expect(r).toHaveLength(1); expect(r[0].type).toBe('percentage')
  })
  it('detects ratio', () => {
    const r = detect([page('Debt/equity: 2.3x')], 'strict')
    expect(r).toHaveLength(1); expect(r[0].type).toBe('ratio')
  })
  it('excludes 4-digit year', () => expect(detect([page('Incorporated in 2019')], 'strict')).toHaveLength(0))
  it('does NOT exclude ₹2019 (currency overrides year exclusion)', () => {
    const r = detect([page('Amount: ₹2019')], 'strict')
    expect(r).toHaveLength(1); expect(r[0].type).toBe('currency')
  })
  it('excludes keyword-prefixed number', () => expect(detect([page('See Exhibit 12 for details')], 'strict')).toHaveLength(0))
  it('does NOT detect bare number in strict', () => expect(detect([page('Total: 1,234,567')], 'strict')).toHaveLength(0))
})
describe('detect — broad mode', () => {
  it('detects bare comma number', () => {
    const r = detect([page('Assets: 1,234')], 'broad')
    expect(r.some(x => x.type === 'bare')).toBe(true)
  })
  it('does not double-count currency in broad', () => {
    const r = detect([page('₹1,234 million')], 'broad')
    expect(r).toHaveLength(1); expect(r[0].type).toBe('currency')
  })
})
describe('output shape', () => {
  it('approved is true by default', () => expect(detect([page('₹100 mn')], 'strict')[0].approved).toBe(true))
  it('context contains bracketed match', () => {
    const r = detect([page('Total was ₹1,234 million for FY24')], 'strict')
    expect(r[0].context).toContain('['); expect(r[0].context).toContain('₹1,234')
  })
  it('unique ids', () => {
    const ids = detect([page('₹100 mn and ₹200 mn')], 'strict').map(r => r.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
  it('correct page number', () => expect(detect([page('₹100 mn', 5)], 'strict')[0].page).toBe(5))
})
