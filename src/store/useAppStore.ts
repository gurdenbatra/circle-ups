import { create } from 'zustand'
import type { DetectedFigure, SensitivityMode, FileKind, UndoEntry } from '../types'

const SESSION_KEY = 'circle-ups-session'

interface AppStore {
  file: File | null; fileName: string; fileType: FileKind
  figures: DetectedFigure[]; undoStack: UndoEntry[]; redoStack: UndoEntry[]
  mode: SensitivityMode; currentPage: number; totalPages: number
  isProcessing: boolean; error: string | null; localStorageWarning: boolean
  setFile: (file: File, fileType: FileKind) => void
  setFigures: (figures: DetectedFigure[]) => void
  setModeAndPushSnapshot: (mode: SensitivityMode, newFigures: DetectedFigure[]) => void
  toggleFigure: (id: string) => void
  setCurrentPage: (page: number) => void; setTotalPages: (n: number) => void
  setProcessing: (v: boolean) => void; setError: (msg: string | null) => void
  undo: () => void; redo: () => void; clearSession: () => void
}

function persist(figures: DetectedFigure[], onWarn: () => void): void {
  try { localStorage.setItem(SESSION_KEY, JSON.stringify(figures.map(f => ({ id: f.id, approved: f.approved })))) }
  catch { onWarn() }
}

export const useAppStore = create<AppStore>((set, get) => {
  const warn = () => set({ localStorageWarning: true })
  return {
    file: null, fileName: '', fileType: null, figures: [], undoStack: [], redoStack: [],
    mode: 'strict', currentPage: 1, totalPages: 0, isProcessing: false, error: null, localStorageWarning: false,

    setFile: (file, fileType) => set({ file, fileName: file.name, fileType, figures: [], undoStack: [], redoStack: [], error: null, currentPage: 1, localStorageWarning: false }),

    setFigures: (figures) => { persist(figures, warn); set({ figures, undoStack: [], redoStack: [] }) },

    setModeAndPushSnapshot: (mode, newFigures) => {
      const { figures, undoStack } = get()
      const entry: UndoEntry = { kind: 'snapshot', figures: [...figures] }
      persist(newFigures, warn)
      set({ mode, figures: newFigures, undoStack: [...undoStack, entry], redoStack: [] })
    },

    toggleFigure: (id) => {
      const { figures, undoStack } = get()
      const target = figures.find(f => f.id === id)
      if (!target) return
      const entry: UndoEntry = { kind: 'diff', changes: [{ id, prevApproved: target.approved, nextApproved: !target.approved }] }
      const newFigures = figures.map(f => f.id === id ? { ...f, approved: !f.approved } : f)
      persist(newFigures, warn)
      set({ figures: newFigures, undoStack: [...undoStack, entry], redoStack: [] })
    },

    setCurrentPage: (currentPage) => set({ currentPage }),
    setTotalPages: (totalPages) => set({ totalPages }),
    setProcessing: (isProcessing) => set({ isProcessing }),
    setError: (error) => set({ error }),

    undo: () => {
      const { undoStack, redoStack, figures } = get()
      if (!undoStack.length) return
      const entry = undoStack[undoStack.length - 1]
      const newUndo = undoStack.slice(0, -1)
      if (entry.kind === 'diff') {
        const newFigs = figures.map(f => { const d = entry.changes.find(c => c.id === f.id); return d ? { ...f, approved: d.prevApproved } : f })
        // Push the original entry to redo so redo can reapply nextApproved
        persist(newFigs, warn); set({ figures: newFigs, undoStack: newUndo, redoStack: [...redoStack, entry] })
      } else {
        const redoEntry: UndoEntry = { kind: 'snapshot', figures: [...figures] }
        persist(entry.figures, warn); set({ figures: entry.figures, undoStack: newUndo, redoStack: [...redoStack, redoEntry] })
      }
    },

    redo: () => {
      const { redoStack, undoStack, figures } = get()
      if (!redoStack.length) return
      const entry = redoStack[redoStack.length - 1]
      const newRedo = redoStack.slice(0, -1)
      if (entry.kind === 'diff') {
        const newFigs = figures.map(f => { const d = entry.changes.find(c => c.id === f.id); return d ? { ...f, approved: d.nextApproved } : f })
        // Push original entry back to undo so undo can revert to prevApproved
        persist(newFigs, warn); set({ figures: newFigs, redoStack: newRedo, undoStack: [...undoStack, entry] })
      } else {
        const undoEntry: UndoEntry = { kind: 'snapshot', figures: [...figures] }
        persist(entry.figures, warn); set({ figures: entry.figures, redoStack: newRedo, undoStack: [...undoStack, undoEntry] })
      }
    },

    clearSession: () => {
      localStorage.removeItem(SESSION_KEY)
      set({ file: null, fileName: '', fileType: null, figures: [], undoStack: [], redoStack: [], error: null, currentPage: 1, localStorageWarning: false })
    },
  }
})

export function loadSavedApprovalState(): { id: string; approved: boolean }[] | null {
  try { const raw = localStorage.getItem(SESSION_KEY); return raw ? JSON.parse(raw) : null }
  catch { return null }
}
