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
- **PDF path:** pdf.js extracts text content items with bounding boxes per page
- **Word path:** mammoth.js converts .docx → HTML; text extracted from HTML with approximate positional context (paragraph index)
- `DetectionEngine` runs regex patterns against extracted text → produces `DetectedFigure[]`
- Detection is synchronous per page; large documents processed page-by-page to keep UI responsive

### Phase 3: Review
- Zustand store holds `DetectedFigure[]` as immutable state
- `DocumentViewer` renders PDF pages to canvas; `AnnotationLayer` overlays SVG rectangles for approved figures
- `SidePanel` lists figures grouped by page; each entry has checkbox, value, context snippet, type badge
- Edits (toggle checkbox, click annotation) produce new state snapshots pushed to undo stack
- Auto-save: serialise state to `localStorage` on every change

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
  context: string;      // ~80 chars of surrounding text
  bbox: BoundingBox;    // coordinates in PDF user space
  type: 'currency' | 'percentage' | 'ratio';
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
- "Exhibit", "Table", "Schedule", "Note", "Page" within 10 chars before the number

### Sensitivity Modes
- **Strict:** currency + explicit qualifier OR percentage OR ratio — no bare numbers
- **Broad:** all of the above + comma-formatted bare numbers ≥ 1,000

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
- Word documents: converted to PDF via pdf-lib blank page layout before export (v1 limitation: layout approximate)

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
