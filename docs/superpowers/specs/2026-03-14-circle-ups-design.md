# Circle-Ups: Financial Figure Annotation Tool — Design Spec

**Date:** 2026-03-14
**Version:** v1.0 (Prototype)
**Status:** Approved

---

## Overview

A local web application that automates the legal "circle-up" workflow: ingesting a prospectus document (PDF or Word), detecting financial figures (INR amounts, percentages, ratios), visually marking them with rectangle annotations, and exporting a PDF containing only the pages with approved marks.

Runs entirely in the browser — no server, no network calls, no data leaves the device.

---

## Goals

- Reduce manual circle-up time from 2–3 hours to under 10 minutes
- ≥95% detection precision, ≥90% recall on INR-denominated prospectuses
- ≤5 manual corrections per document on average
- Works offline; zero confidentiality risk

## Non-Goals (v1)

- OCR / scanned PDF support
- Collaborative multi-user review
- Cross-referencing figures against source financials
- Version control or DMS integration
- Excel export log

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Vite + React 18 + TypeScript |
| Styling | Tailwind CSS |
| PDF rendering | pdfjs-dist (pdf.js) |
| PDF annotation/export | pdf-lib |
| Word processing | mammoth.js (.docx → HTML + text) |
| State management | Zustand |
| Build/run | Node.js, `npm run dev` |

---

## Architecture

Four sequential phases, all client-side:

```
Upload → Parse & Detect → Review → Export
```

### Phase 1: Upload
- `UploadZone` component accepts drag-drop or file picker
- Accepts `.pdf` and `.docx` only
- Rejects image-only PDFs (detected by zero text content after extraction)
- On valid file: triggers parsing pipeline

### Phase 2: Parse & Detect
- **PDF path:** pdf.js extracts text content items with bounding boxes per page (coordinates in PDF user space)
- **Word path (v1 — text extraction only):** mammoth.js converts .docx → plain text. Detection runs on the text, but **bounding boxes are not available for Word documents**. Detected figures are listed in the side panel with page/paragraph estimates only. The annotation overlay and PDF export are **disabled for Word files in v1**; the user receives the side panel list and can use it as a reference for manual markup. This limitation is surfaced via an inline banner when a .docx is uploaded.
- `DetectionEngine` runs regex patterns against extracted text → produces `DetectedFigure[]`
- Detection is synchronous per page; large documents processed page-by-page to keep UI responsive

### Phase 3: Review
- Zustand store holds `DetectedFigure[]` as immutable state
- `DocumentViewer` renders PDF pages to canvas; `AnnotationLayer` overlays SVG rectangles for approved figures
- `SidePanel` lists figures grouped by page; each entry has checkbox, value, context snippet, type badge
- Edits (toggle checkbox, click annotation) produce new state snapshots pushed to undo stack
- Auto-save: serialise **figure state only** (not the `File` object, which is not JSON-serialisable) to `localStorage` under key `circle-ups-session`. On reload, if a saved session exists, the app shows a "Resume session" banner prompting the user to re-upload the same file — once the file is loaded, saved figure state (approved/deselected values) is restored. `File` bytes are never persisted.

### Phase 4: Export
- `ExportEngine` loads original PDF bytes via pdf-lib
- Stamps a red rectangle annotation on each approved figure's bounding box
- Filters output to only pages containing ≥1 approved annotation
- Triggers browser download as `[original-filename]-circled.pdf`

---

## Component Inventory

```
src/
  components/
    UploadZone.tsx          # Drag-drop file input
    DocumentViewer.tsx      # pdf.js canvas renderer + page navigation
    AnnotationLayer.tsx     # SVG overlay, click-to-toggle circles
    SidePanel.tsx           # Figure list, checkboxes, type badges
    Toolbar.tsx             # Sensitivity toggle, undo/redo, export button
    FigureListItem.tsx      # Single row in side panel
  engine/
    DetectionEngine.ts      # Pattern matching, returns DetectedFigure[]
    patterns.ts             # Regex constants for currency, percentage, ratio
    ExportEngine.ts         # pdf-lib annotation + page filtering
  parsers/
    PdfParser.ts            # pdf.js text extraction with bboxes
    DocxParser.ts           # mammoth.js extraction
  store/
    useAppStore.ts          # Zustand store with undo stack
  types/
    index.ts                # DetectedFigure, AppState interfaces
  App.tsx
  main.tsx
```

---

## Data Model

```typescript
interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface DetectedFigure {
  id: string;           // uuid
  page: number;         // 1-indexed
  value: string;        // raw matched string e.g. "₹1,234.56 million"
  context: string;      // 40 chars before + 40 chars after the match
  bbox: BoundingBox;    // coordinates in PDF user space (bottom-left origin)
  type: 'currency' | 'percentage' | 'ratio' | 'bare';
  approved: boolean;    // true = will be circled in export
}

interface AppState {
  file: File | null;
  fileName: string;
  figures: DetectedFigure[];
  undoStack: DetectedFigure[][];
  redoStack: DetectedFigure[][];
  mode: 'strict' | 'broad';
  currentPage: number;
  totalPages: number;
  isProcessing: boolean;
  error: string | null;
}
```

---

## Coordinate System

pdf.js returns text items with bounding boxes in **PDF user space** (origin: bottom-left, y increases upward). The canvas renderer applies a transform matrix `[scale, 0, 0, -scale, offsetX, offsetY]` to flip the y-axis for screen rendering.

To map PDF user-space coordinates to canvas CSS pixels:
```
canvasX = bbox.x * scale + offsetX
canvasY = canvasHeight - (bbox.y + bbox.height) * scale  // y-flip
```

To stamp annotations via pdf-lib (also bottom-left origin, no flip needed):
```
pdfX = bbox.x
pdfY = bbox.y   // pdf-lib matches pdf.js user space directly
```

**Page rotation handling:** pdf.js exposes `page.rotate` (0, 90, 180, 270). For rotated pages, the transform matrix must be composed with a rotation matrix before mapping. This is handled in `PdfParser.ts` via pdf.js's built-in `getViewport({ scale, rotation })` — passing `rotation: page.rotate` produces a correctly oriented viewport, so the above mapping remains valid regardless of page rotation.

---

## Detection Logic

### Patterns

**Currency (always detected)**
```
₹\s*[\d,]+(?:\.\d+)?\s*(?:million|mn|crore|lakh|lakhs|bn|billion|thousand|k)?
INR\s*[\d,]+(?:\.\d+)?\s*(?:million|mn|crore|lakh|bn)?
Rs\.?\s*[\d,]+(?:\.\d+)?\s*(?:million|mn|crore|mn)?
```

**Percentages (always detected)**
```
[\d,]+(?:\.\d+)?\s*%
```

**Ratios (always detected)**
```
[\d,]+(?:\.\d+)?\s*x\b   (e.g. 2.5x)
```

**Bare table numbers (broad mode only)**
```
\b\d{1,3}(?:,\d{3})+(?:\.\d+)?\b   (comma-formatted numbers ≥1,000)
```

### Exclusions (applied post-match)
- 4-digit years: `(19|20)\d{2}` — skip if match is exactly this pattern
- Numbers ≤ 3 digits with no currency prefix, percentage, or ratio suffix
- Strings matching common date patterns (DD/MM/YYYY, Month YYYY)
- Keywords `Exhibit`, `Table`, `Schedule`, `Note`, `Page` (case-insensitive) appearing within 10 characters **before the start of the matched number** (measured in characters in the extracted text string)

### Sensitivity Modes
- **Strict:** currency + explicit qualifier OR percentage OR ratio — no bare numbers
- **Broad:** all of the above + comma-formatted bare numbers ≥ 1,000 (type: `'bare'`)

Switching modes **re-runs detection** on the already-parsed text (no re-upload needed). Re-running replaces the current `figures` array and pushes the previous state onto the undo stack, preserving the user's ability to revert. Previously approved figures whose IDs still exist in the new result retain their `approved: true` state.

**Undo/redo semantics:** The undo stack stores snapshots of `DetectedFigure[]` (figures only — not `mode` or page position). To limit memory use, snapshots store only a diff: `{ id, prevApproved, nextApproved }[]` per action rather than the full array. Undoable actions:
- Toggling a single figure's `approved` state (one diff entry)
- Toggling multiple figures at once via "select all / deselect all" (batch diff)
- Mode switch that re-runs detection (full array snapshot, since figures change)

Uploading a new file clears both stacks.

---

## UI Layout

```
┌─────────────────────────────────────────────────────────────┐
│  circle-ups  [PDF/DOCX drop]  Strict●/Broad  [↩] [↪]  [Export PDF ↓]  │
├────────────────────────────────────┬────────────────────────┤
│                                    │  Figures (47)          │
│                                    │  ─── Page 3 ───        │
│   PDF Canvas                       │  ☑ ₹1,234.56 mn  curr  │
│                                    │  ☑ 12.5%         pct   │
│   [red rectangle overlays          │  ☑ 3.2x          ratio │
│    on approved figures]            │  ─── Page 4 ───        │
│                                    │  ☑ ₹890 mn       curr  │
│   ◀  Page 5 / 42  ▶               │  ☐ 2,019         bare  │
│                                    │                        │
└────────────────────────────────────┴────────────────────────┘
```

- Clicking a side panel row → scrolls viewer to that page, highlights figure
- Clicking a rectangle annotation on the document → toggles approval off
- Clicking an empty area on the document while in "add" mode → no action (v1 only auto-detection)

---

## Export Behaviour

- Input: original PDF bytes + list of approved `DetectedFigure` items
- For each approved figure: `page.drawRectangle({ borderColor: red, borderWidth: 2, ...bbox })`
- Filter pages: only pages where `figures.some(f => f.page === p && f.approved)`
- Output: browser download `[name]-circled.pdf`
- Word documents: export is disabled in v1 (no bounding boxes available — see Phase 2 notes). Side panel list is available for reference only.

---

## Error Handling

| Scenario | Behaviour |
|---|---|
| Image-only PDF | Show error: "This PDF appears to be scanned. Text extraction not available in v1." |
| Unsupported file type | Reject at upload with inline message |
| Zero figures detected | Show empty state with suggestion to switch to Broad mode |
| pdf-lib export failure | Show toast error, preserve state |
| localStorage full | Silently skip auto-save, show warning banner |

---

## Performance Targets

- 200-page PDF: detection complete in < 3 minutes on modern hardware
- UI interaction lag: < 500ms for toggle/undo operations
- Export generation: < 30 seconds for typical prospectus

---

## Testing Plan

- Unit: `DetectionEngine` — pattern match accuracy against fixture text samples
- Unit: `ExportEngine` — correct page filtering and annotation placement
- Integration: upload → detect → export pipeline with sample PDFs
- Manual: pilot test with 2–3 real prospectus documents
