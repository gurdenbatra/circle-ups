// ─── Document parsing ────────────────────────────────────────────────────────

export interface BoundingBox {
  x: number
  y: number
  width: number
  height: number
}

export interface ParsedTextItem {
  text: string
  bbox: BoundingBox
  itemIndex: number
}

export interface ParsedPage {
  pageNum: number
  text: string
  items: ParsedTextItem[]
}

// ─── Detection ───────────────────────────────────────────────────────────────

export type FigureType = 'currency' | 'percentage' | 'ratio' | 'bare'

export interface DetectedFigure {
  id: string
  page: number              // 1-indexed
  value: string             // raw matched string e.g. "₹1,234.56 million"
  context: string           // 40 chars before + "[match]" + 40 chars after
  bbox: BoundingBox         // PDF user space coordinates (bottom-left origin)
  type: FigureType
  approved: boolean
}

export type SensitivityMode = 'strict' | 'broad'

// ─── State ───────────────────────────────────────────────────────────────────

export type FileKind = 'pdf' | 'docx' | null

export interface UndoDiff {
  id: string
  prevApproved: boolean
  nextApproved: boolean
}

export type UndoEntry =
  | { kind: 'diff'; changes: UndoDiff[] }
  | { kind: 'snapshot'; figures: DetectedFigure[] }

export interface RenderState {
  scale: number
  pageWidth: number
  pageHeight: number
}
