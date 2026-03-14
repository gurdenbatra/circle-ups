import { describe, it, expect, vi } from 'vitest'
import { parseDocxText } from '../../src/parsers/DocxParser'

vi.mock('mammoth', () => ({
  default: {
    extractRawText: vi.fn().mockResolvedValue({
      value: 'Revenue was INR 500 mn. Gross margin was 34.5%. Debt/equity 2.3x.',
    }),
  },
}))

describe('parseDocxText', () => {
  it('returns pages with correct shape', async () => {
    const file = new File(['dummy'], 'test.docx', { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })
    const result = await parseDocxText(file)
    expect(result.totalPages).toBeGreaterThan(0)
    expect(result.pages.length).toBe(result.totalPages)
    expect(result.pages[0]).toHaveProperty('pageNum', 1)
    expect(typeof result.pages[0].text).toBe('string')
    expect(result.pages[0].text.length).toBeGreaterThan(0)
  })
  it('items array is always empty for DOCX', async () => {
    const file = new File(['dummy'], 'test.docx')
    const result = await parseDocxText(file)
    result.pages.forEach(p => expect(p.items).toHaveLength(0))
  })
})
