import { v4 as uuid } from 'uuid'
import {
  CURRENCY_PATTERNS, PERCENTAGE_PATTERN, RATIO_PATTERN,
  BARE_NUMBER_PATTERN, YEAR_PATTERN, EXCLUDE_KEYWORDS_PATTERN, DATE_PATTERN,
} from './patterns'
import type { DetectedFigure, FigureType, SensitivityMode, BoundingBox, ParsedPage, ParsedTextItem } from '../types'

export type { ParsedPage, ParsedTextItem }

interface RawMatch { value: string; type: FigureType; startIndex: number; endIndex: number }

function buildContext(text: string, start: number, end: number): string {
  return `${text.slice(Math.max(0, start - 40), start)}[${text.slice(start, end)}]${text.slice(end, Math.min(text.length, end + 40))}`
}

function isExcluded(value: string, type: FigureType, text: string, startIndex: number): boolean {
  if (type !== 'currency') {
    if (YEAR_PATTERN.test(value.replace(/[,\s]/g, ''))) return true
  }
  DATE_PATTERN.lastIndex = 0
  if (DATE_PATTERN.test(value)) return true
  const before = text.slice(Math.max(0, startIndex - 10), startIndex)
  EXCLUDE_KEYWORDS_PATTERN.lastIndex = 0
  if (EXCLUDE_KEYWORDS_PATTERN.test(before)) return true
  return false
}

function findMatches(text: string, pattern: RegExp, type: FigureType): RawMatch[] {
  const matches: RawMatch[] = []; pattern.lastIndex = 0; let m: RegExpExecArray | null
  while ((m = pattern.exec(text)) !== null)
    matches.push({ value: m[0], type, startIndex: m.index, endIndex: m.index + m[0].length })
  return matches
}

function findBbox(items: ParsedTextItem[], startIndex: number): BoundingBox {
  let count = 0
  for (const item of items) {
    if (startIndex >= count && startIndex < count + item.text.length + 1) return item.bbox
    count += item.text.length + 1
  }
  return items[0]?.bbox ?? { x: 0, y: 0, width: 0, height: 0 }
}

export function detect(pages: ParsedPage[], mode: SensitivityMode): DetectedFigure[] {
  const results: DetectedFigure[] = []
  for (const { pageNum, text, items } of pages) {
    const all: RawMatch[] = []
    for (const p of CURRENCY_PATTERNS) all.push(...findMatches(text, p, 'currency'))
    all.push(...findMatches(text, PERCENTAGE_PATTERN, 'percentage'))
    all.push(...findMatches(text, RATIO_PATTERN, 'ratio'))
    if (mode === 'broad') {
      for (const bare of findMatches(text, BARE_NUMBER_PATTERN, 'bare')) {
        if (!all.some(m => bare.startIndex >= m.startIndex && bare.endIndex <= m.endIndex)) all.push(bare)
      }
    }
    all.sort((a, b) => a.startIndex - b.startIndex)
    let lastEnd = -1
    for (const m of all) {
      if (m.startIndex < lastEnd) continue
      if (isExcluded(m.value, m.type, text, m.startIndex)) continue
      results.push({ id: uuid(), page: pageNum, value: m.value, context: buildContext(text, m.startIndex, m.endIndex), bbox: findBbox(items, m.startIndex), type: m.type, approved: true })
      lastEnd = m.endIndex
    }
  }
  return results
}
