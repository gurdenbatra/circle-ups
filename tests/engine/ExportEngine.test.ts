import { describe, it, expect } from 'vitest'
import { getApprovedPageNums, groupFiguresByPage } from '../../src/engine/ExportEngine'
import type { DetectedFigure } from '../../src/types'

const fig = (id: string, page: number, approved: boolean): DetectedFigure => ({
  id, page, approved, value: '₹100 mn', context: '[₹100 mn]', type: 'currency',
  bbox: { x: 10, y: 20, width: 50, height: 12 },
})

describe('getApprovedPageNums', () => {
  it('returns pages with approved figures', () => {
    expect(getApprovedPageNums([fig('a',1,true),fig('b',2,false),fig('c',3,true)])).toEqual(new Set([1,3]))
  })
  it('empty set when none approved', () => expect(getApprovedPageNums([fig('a',1,false)])).toEqual(new Set()))
  it('empty set for empty input', () => expect(getApprovedPageNums([])).toEqual(new Set()))
})

describe('groupFiguresByPage', () => {
  it('groups by page', () => {
    const g = groupFiguresByPage([fig('a',1,true),fig('b',1,true),fig('c',2,true)])
    expect(g.get(1)?.length).toBe(2); expect(g.get(2)?.length).toBe(1)
  })
  it('empty map for empty input', () => expect(groupFiguresByPage([])).toEqual(new Map()))
})
