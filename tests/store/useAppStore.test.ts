import { describe, it, expect, beforeEach } from 'vitest'
import { useAppStore } from '../../src/store/useAppStore'
import type { DetectedFigure } from '../../src/types'

const fig = (id: string, approved = true): DetectedFigure => ({
  id, page: 1, value: '₹100 mn', context: '[₹100 mn]',
  bbox: { x: 0, y: 0, width: 100, height: 12 }, type: 'currency', approved,
})

const reset = () => useAppStore.setState({
  file: null, fileName: '', fileType: null, figures: [], undoStack: [], redoStack: [],
  mode: 'strict', currentPage: 1, totalPages: 0, isProcessing: false, error: null, localStorageWarning: false,
})

describe('useAppStore', () => {
  beforeEach(reset)

  it('setFigures replaces figures and clears stacks', () => {
    useAppStore.getState().setFigures([fig('a'), fig('b')])
    expect(useAppStore.getState().figures).toHaveLength(2)
    expect(useAppStore.getState().undoStack).toHaveLength(0)
  })
  it('toggleFigure flips approved and pushes diff', () => {
    useAppStore.getState().setFigures([fig('a', true)])
    useAppStore.getState().toggleFigure('a')
    expect(useAppStore.getState().figures[0].approved).toBe(false)
    expect(useAppStore.getState().undoStack).toHaveLength(1)
  })
  it('undo restores previous state', () => {
    useAppStore.getState().setFigures([fig('a', true)])
    useAppStore.getState().toggleFigure('a')
    useAppStore.getState().undo()
    expect(useAppStore.getState().figures[0].approved).toBe(true)
    expect(useAppStore.getState().redoStack).toHaveLength(1)
  })
  it('redo reapplies undone toggle', () => {
    useAppStore.getState().setFigures([fig('a', true)])
    useAppStore.getState().toggleFigure('a')
    useAppStore.getState().undo()
    useAppStore.getState().redo()
    expect(useAppStore.getState().figures[0].approved).toBe(false)
  })
  it('new toggle clears redo stack', () => {
    useAppStore.getState().setFigures([fig('a', true), fig('b', true)])
    useAppStore.getState().toggleFigure('a')
    useAppStore.getState().undo()
    useAppStore.getState().toggleFigure('b')
    expect(useAppStore.getState().redoStack).toHaveLength(0)
  })
  it('setModeAndPushSnapshot updates mode and preserves undo history', () => {
    useAppStore.getState().setFigures([fig('a', true)])
    useAppStore.getState().setModeAndPushSnapshot('broad', [fig('a', true), fig('b', true)])
    expect(useAppStore.getState().mode).toBe('broad')
    expect(useAppStore.getState().figures).toHaveLength(2)
    expect(useAppStore.getState().undoStack).toHaveLength(1)
    expect(useAppStore.getState().undoStack[0].kind).toBe('snapshot')
  })
  it('undo after mode switch restores previous figures', () => {
    useAppStore.getState().setFigures([fig('a', true)])
    useAppStore.getState().setModeAndPushSnapshot('broad', [fig('a', true), fig('b', true)])
    useAppStore.getState().undo()
    expect(useAppStore.getState().figures).toHaveLength(1)
  })
  it('undo does nothing when stack is empty', () => {
    useAppStore.getState().setFigures([fig('a')])
    useAppStore.getState().undo()
    expect(useAppStore.getState().figures[0].approved).toBe(true)
  })
})
