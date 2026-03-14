import mammoth from 'mammoth'
import type { ParsedPage } from '../types'

const CHARS_PER_PAGE = 3000

export async function parseDocxText(file: File): Promise<{ pages: ParsedPage[]; totalPages: number }> {
  const arrayBuffer = await file.arrayBuffer()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const result = await mammoth.extractRawText({ arrayBuffer: arrayBuffer as any })
  const fullText = result.value
  if (!fullText.trim()) return { pages: [{ pageNum: 1, text: '', items: [] }], totalPages: 1 }
  const chunks: string[] = []
  for (let i = 0; i < fullText.length; i += CHARS_PER_PAGE) chunks.push(fullText.slice(i, i + CHARS_PER_PAGE))
  const pages: ParsedPage[] = chunks.map((chunk, idx) => ({ pageNum: idx + 1, text: chunk, items: [] }))
  return { pages, totalPages: pages.length }
}
