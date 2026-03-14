# Circle-Ups Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a local React web app that ingests prospectus PDFs, detects financial figures, marks them with rectangle annotations, and exports a filtered PDF containing only annotated pages.

**Architecture:** Vite + React + TypeScript SPA. Three core subsystems: DetectionEngine (regex pattern matching on pdf.js text extraction output), Zustand store (diff-based undo/redo + localStorage auto-save), ExportEngine (pdf-lib annotation stamping + page filtering). Word documents supported for detection only (no annotation/export in v1). Parsed pages are cached in a React ref to avoid re-parsing on mode toggle.

**Spec:** `docs/superpowers/specs/2026-03-14-circle-ups-design.md`

**Tech Stack:** React 18, TypeScript 5, Vite 5, Tailwind CSS 3, pdfjs-dist 4, pdf-lib 1.17, mammoth 1.8, Zustand 5, Vitest 2, @testing-library/react 16

---

## File Map

| File | Responsibility |
|---|---|
| `src/types/index.ts` | All shared TypeScript interfaces including ParsedPage/ParsedTextItem |
| `src/engine/patterns.ts` | Regex constants for figure detection |
| `src/engine/DetectionEngine.ts` | Match figures in text, apply exclusions, return DetectedFigure[] |
| `src/engine/ExportEngine.ts` | Annotate PDF and filter pages via pdf-lib |
| `src/parsers/pdfWorker.ts` | Configure pdf.js worker once |
| `src/parsers/PdfParser.ts` | pdf.js text extraction with bounding boxes + page rendering |
| `src/parsers/DocxParser.ts` | mammoth.js text extraction (no bboxes) |
| `src/store/useAppStore.ts` | Zustand store: figures, undo/redo, localStorage |
| `src/components/UploadZone.tsx` | Drag-drop / file picker |
| `src/components/DocumentViewer.tsx` | pdf.js canvas + inline SVG annotation overlay |
| `src/components/SidePanel.tsx` | Figure list with checkboxes grouped by page |
| `src/components/FigureListItem.tsx` | Single figure row |
| `src/components/Toolbar.tsx` | Mode toggle, undo/redo, export button |
| `src/App.tsx` | Layout, wiring, parsed-pages cache ref |
| `src/test-setup.ts` | Vitest + @testing-library/jest-dom setup |
| `tests/engine/patterns.test.ts` | Pattern regex unit tests |
| `tests/engine/DetectionEngine.test.ts` | Detection + exclusion logic tests |
| `tests/engine/ExportEngine.test.ts` | Page filtering and annotation tests |
| `tests/store/useAppStore.test.ts` | Store action and undo/redo tests |
| `tests/parsers/DocxParser.test.ts` | DocxParser integration contract test |

---

## Chunk 1: Project Scaffold & Types

### Task 1: Initialize Project

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/test-setup.ts`

- [ ] **Step 1: Scaffold Vite + React + TypeScript**

```bash
cd /Users/gurden/Documents/code/circle-ups
npm create vite@latest . -- --template react-ts --force 2>/dev/null || npx create-vite@latest . --template react-ts --force
```

If `--force` is not available, answer "y" to all overwrite prompts. Do NOT overwrite `docs/`.

- [ ] **Step 2: Install runtime dependencies**

```bash
npm install pdfjs-dist pdf-lib mammoth zustand uuid
```

- [ ] **Step 3: Install dev dependencies**

```bash
npm install -D vitest @testing-library/react @testing-library/jest-dom @vitejs/plugin-react jsdom @types/uuid @types/node tailwindcss postcss autoprefixer
```

- [ ] **Step 4: Initialize Tailwind**

```bash
npx tailwindcss init -p
```

- [ ] **Step 5: Replace `tailwind.config.js`**

```js
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: { extend: {} },
  plugins: [],
}
```

- [ ] **Step 6: Replace `src/index.css`**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

- [ ] **Step 7: Replace `vite.config.ts`**

```ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    exclude: ['pdfjs-dist'],
  },
  // Ensure pdf.js worker .mjs file is served correctly in dev and copied in build
  assetsInclude: ['**/*.mjs'],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    globals: true,
  },
})
```

- [ ] **Step 8: Create `src/test-setup.ts`**

```ts
import '@testing-library/jest-dom'
```

- [ ] **Step 9: Replace `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "types": ["vitest/globals", "@testing-library/jest-dom"]
  },
  "include": ["src", "tests"]
}
```

- [ ] **Step 10: Update `package.json` scripts**

Ensure scripts block contains:
```json
"scripts": {
  "dev": "vite",
  "build": "tsc && vite build",
  "preview": "vite preview",
  "test": "vitest",
  "test:run": "vitest run"
}
```

- [ ] **Step 11: Update `index.html` title**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>circle-ups — Financial Figure Annotation</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 12: Replace `src/App.tsx` with a minimal placeholder** (will be fully replaced in Task 13)

```tsx
export default function App() {
  return <div>circle-ups loading…</div>
}
```

- [ ] **Step 13: Replace `src/main.tsx`**

```tsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
```

- [ ] **Step 14: Verify dev server starts**

```bash
npm run dev
```

Expected: Vite dev server starts on http://localhost:5173, no errors.

Kill the server with Ctrl+C.

- [ ] **Step 15: Commit**

```bash
git add -A
git commit -m "chore: scaffold vite react-ts project with tailwind and vitest"
```

---

### Task 2: Define Shared Types

**Files:**
- Create: `src/types/index.ts`

- [ ] **Step 1: Create `src/types/index.ts`**

```ts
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
```

- [ ] **Step 2: Commit**

```bash
git add src/types/index.ts
git commit -m "feat: define shared TypeScript types"
```

---

## Chunk 2: Detection Engine (TDD)

### Task 3: Detection Patterns

**Files:**
- Create: `src/engine/patterns.ts`
- Create: `tests/engine/patterns.test.ts`

- [ ] **Step 1: Write the failing tests**

```ts
// tests/engine/patterns.test.ts
import { describe, it, expect } from 'vitest'
import {
  CURRENCY_PATTERNS,
  PERCENTAGE_PATTERN,
  RATIO_PATTERN,
  BARE_NUMBER_PATTERN,
  YEAR_PATTERN,
  EXCLUDE_KEYWORDS_PATTERN,
} from '../../src/engine/patterns'

const testPattern = (patterns: RegExp | RegExp[], text: string): boolean => {
  const list = Array.isArray(patterns) ? patterns : [patterns]
  return list.some(p => { p.lastIndex = 0; return p.test(text) })
}

describe('Currency patterns', () => {
  it('matches ₹ with million', () => expect(testPattern(CURRENCY_PATTERNS, '₹1,234.56 million')).toBe(true))
  it('matches INR mn', () => expect(testPattern(CURRENCY_PATTERNS, 'INR 500 mn')).toBe(true))
  it('matches Rs. crore', () => expect(testPattern(CURRENCY_PATTERNS, 'Rs. 1,000 crore')).toBe(true))
  it('matches bare ₹ amount', () => expect(testPattern(CURRENCY_PATTERNS, '₹500')).toBe(true))
  it('matches Rs lakh', () => expect(testPattern(CURRENCY_PATTERNS, 'Rs 45 lakh')).toBe(true))
  it('does not match plain number', () => expect(testPattern(CURRENCY_PATTERNS, '500')).toBe(false))
})

describe('Percentage pattern', () => {
  it('matches 12.5%', () => expect(testPattern(PERCENTAGE_PATTERN, '12.5%')).toBe(true))
  it('matches 100%', () => expect(testPattern(PERCENTAGE_PATTERN, '100%')).toBe(true))
  it('does not match 100', () => expect(testPattern(PERCENTAGE_PATTERN, '100')).toBe(false))
})

describe('Ratio pattern', () => {
  it('matches 2.5x', () => expect(testPattern(RATIO_PATTERN, '2.5x')).toBe(true))
  it('matches 3x', () => expect(testPattern(RATIO_PATTERN, '3x')).toBe(true))
  it('does not match 3xtra (word boundary)', () => expect(testPattern(RATIO_PATTERN, '3xtra')).toBe(false))
})

describe('Bare number pattern', () => {
  it('matches 1,234', () => expect(testPattern(BARE_NUMBER_PATTERN, '1,234')).toBe(true))
  it('matches 1,234,567', () => expect(testPattern(BARE_NUMBER_PATTERN, '1,234,567')).toBe(true))
  it('does not match 999', () => expect(testPattern(BARE_NUMBER_PATTERN, '999')).toBe(false))
})

describe('Exclusion patterns', () => {
  it('matches year 2019', () => { YEAR_PATTERN.lastIndex = 0; expect(YEAR_PATTERN.test('2019')).toBe(true) })
  it('matches year 1998', () => { YEAR_PATTERN.lastIndex = 0; expect(YEAR_PATTERN.test('1998')).toBe(true) })
  it('does not match 12345', () => { YEAR_PATTERN.lastIndex = 0; expect(YEAR_PATTERN.test('12345')).toBe(false) })
  it('matches Exhibit keyword', () => { EXCLUDE_KEYWORDS_PATTERN.lastIndex = 0; expect(EXCLUDE_KEYWORDS_PATTERN.test('Exhibit')).toBe(true) })
  it('matches table keyword case-insensitive', () => { EXCLUDE_KEYWORDS_PATTERN.lastIndex = 0; expect(EXCLUDE_KEYWORDS_PATTERN.test('TABLE')).toBe(true) })
})
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npm run test:run -- tests/engine/patterns.test.ts
```

Expected: `FAIL — Cannot find module '../../src/engine/patterns'`

- [ ] **Step 3: Create `src/engine/patterns.ts`**

```ts
// All patterns use the global flag. Always reset lastIndex before use: pattern.lastIndex = 0

export const CURRENCY_PATTERNS: RegExp[] = [
  /[₹]\s*[\d,]+(?:\.\d+)?(?:\s*(?:million|mn|crore|lakh|lakhs|bn|billion|thousand|k))?/gi,
  /\bINR\s*[\d,]+(?:\.\d+)?(?:\s*(?:million|mn|crore|lakh|bn|billion))?/gi,
  /\bRs\.?\s*[\d,]+(?:\.\d+)?(?:\s*(?:million|mn|crore|lakh|bn))?/gi,
]

export const PERCENTAGE_PATTERN = /[\d,]+(?:\.\d+)?\s*%/g

export const RATIO_PATTERN = /\b[\d,]+(?:\.\d+)?\s*x\b/gi

// Broad mode only: comma-formatted numbers >= 1,000
export const BARE_NUMBER_PATTERN = /\b\d{1,3}(?:,\d{3})+(?:\.\d+)?\b/g

// Exclusion: exactly a 4-digit year (19xx or 20xx)
export const YEAR_PATTERN = /^(19|20)\d{2}$/

// Exclusion: keywords that precede irrelevant numbers (case-insensitive)
export const EXCLUDE_KEYWORDS_PATTERN = /\b(exhibit|table|schedule|note|page)\b/i

// Exclusion: date patterns
export const DATE_PATTERN = /\b\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}\b/g
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npm run test:run -- tests/engine/patterns.test.ts
```

Expected: all 14 tests PASS

- [ ] **Step 5: Commit**

```bash
git add src/engine/patterns.ts tests/engine/patterns.test.ts
git commit -m "feat: add detection regex patterns with tests"
```

---

### Task 4: DetectionEngine

**Files:**
- Create: `src/engine/DetectionEngine.ts`
- Create: `tests/engine/DetectionEngine.test.ts`

- [ ] **Step 1: Write the failing tests**

```ts
// tests/engine/DetectionEngine.test.ts
import { describe, it, expect } from 'vitest'
import { detect } from '../../src/engine/DetectionEngine'
import type { ParsedPage } from '../../src/types'

const page = (text: string, pageNum = 1): ParsedPage => ({
  pageNum,
  text,
  items: [{ text, bbox: { x: 10, y: 100, width: 200, height: 12 }, itemIndex: 0 }],
})

describe('detect — strict mode', () => {
  it('detects INR million figure', () => {
    const results = detect([page('Revenue: INR 1,234.56 million')], 'strict')
    expect(results).toHaveLength(1)
    expect(results[0].type).toBe('currency')
    expect(results[0].value).toContain('INR')
  })

  it('detects ₹ crore', () => {
    const results = detect([page('Cost: ₹500 crore')], 'strict')
    expect(results).toHaveLength(1)
    expect(results[0].type).toBe('currency')
  })

  it('detects percentage', () => {
    const results = detect([page('Gross margin: 34.5%')], 'strict')
    expect(results).toHaveLength(1)
    expect(results[0].type).toBe('percentage')
  })

  it('detects ratio', () => {
    const results = detect([page('Debt/equity: 2.3x')], 'strict')
    expect(results).toHaveLength(1)
    expect(results[0].type).toBe('ratio')
  })

  it('excludes 4-digit year', () => {
    const results = detect([page('Incorporated in 2019')], 'strict')
    expect(results).toHaveLength(0)
  })

  it('does NOT exclude ₹2019 (currency overrides year exclusion)', () => {
    const results = detect([page('Amount: ₹2019')], 'strict')
    expect(results).toHaveLength(1)
    expect(results[0].type).toBe('currency')
  })

  it('excludes keyword-prefixed number', () => {
    const results = detect([page('See Exhibit 12 for details')], 'strict')
    expect(results).toHaveLength(0)
  })

  it('does NOT detect bare comma number in strict mode', () => {
    const results = detect([page('Total shares: 1,234,567')], 'strict')
    expect(results).toHaveLength(0)
  })
})

describe('detect — broad mode', () => {
  it('detects bare comma number', () => {
    const results = detect([page('Total assets: 1,234')], 'broad')
    expect(results.some(r => r.type === 'bare')).toBe(true)
  })

  it('does not double-count a currency figure in broad mode', () => {
    const results = detect([page('₹1,234 million')], 'broad')
    expect(results).toHaveLength(1)
    expect(results[0].type).toBe('currency')
  })
})

describe('detect — output shape', () => {
  it('sets approved to true by default', () => {
    const results = detect([page('Revenue: ₹100 mn')], 'strict')
    expect(results[0].approved).toBe(true)
  })

  it('includes context with match bracketed', () => {
    const results = detect([page('Total revenue was ₹1,234 million for FY24')], 'strict')
    expect(results[0].context).toContain('[')
    expect(results[0].context).toContain('₹1,234')
  })

  it('assigns unique ids', () => {
    const results = detect([page('₹100 mn and ₹200 mn')], 'strict')
    const ids = results.map(r => r.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('assigns correct page number', () => {
    const results = detect([page('₹100 mn', 5)], 'strict')
    expect(results[0].page).toBe(5)
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npm run test:run -- tests/engine/DetectionEngine.test.ts
```

Expected: `FAIL — Cannot find module`

- [ ] **Step 3: Create `src/engine/DetectionEngine.ts`**

```ts
import { v4 as uuid } from 'uuid'
import {
  CURRENCY_PATTERNS,
  PERCENTAGE_PATTERN,
  RATIO_PATTERN,
  BARE_NUMBER_PATTERN,
  YEAR_PATTERN,
  EXCLUDE_KEYWORDS_PATTERN,
  DATE_PATTERN,
} from './patterns'
import type { DetectedFigure, FigureType, SensitivityMode, BoundingBox, ParsedPage, ParsedTextItem } from '../types'

// Re-export ParsedPage/ParsedTextItem so parsers can import from one place
export type { ParsedPage, ParsedTextItem }

interface RawMatch {
  value: string
  type: FigureType
  startIndex: number
  endIndex: number
}

function buildContext(text: string, start: number, end: number): string {
  const before = text.slice(Math.max(0, start - 40), start)
  const matched = text.slice(start, end)
  const after = text.slice(end, Math.min(text.length, end + 40))
  return `${before}[${matched}]${after}`
}

function isExcluded(value: string, type: FigureType, text: string, startIndex: number): boolean {
  // Never exclude currency matches by year pattern (e.g. ₹2019 is valid)
  if (type !== 'currency') {
    const clean = value.replace(/[,\s]/g, '')
    if (YEAR_PATTERN.test(clean)) return true
  }

  DATE_PATTERN.lastIndex = 0
  if (DATE_PATTERN.test(value)) return true

  // Check for exclude keywords within 10 chars before the match start
  const before = text.slice(Math.max(0, startIndex - 10), startIndex)
  EXCLUDE_KEYWORDS_PATTERN.lastIndex = 0
  if (EXCLUDE_KEYWORDS_PATTERN.test(before)) return true

  return false
}

function findMatches(text: string, pattern: RegExp, type: FigureType): RawMatch[] {
  const matches: RawMatch[] = []
  pattern.lastIndex = 0
  let m: RegExpExecArray | null
  while ((m = pattern.exec(text)) !== null) {
    matches.push({ value: m[0], type, startIndex: m.index, endIndex: m.index + m[0].length })
  }
  return matches
}

function findBboxForMatch(items: ParsedTextItem[], startIndex: number): BoundingBox {
  let charCount = 0
  for (const item of items) {
    const end = charCount + item.text.length + 1 // +1 for space join
    if (startIndex >= charCount && startIndex < end) {
      return item.bbox
    }
    charCount = end
  }
  return items[0]?.bbox ?? { x: 0, y: 0, width: 0, height: 0 }
}

export function detect(pages: ParsedPage[], mode: SensitivityMode): DetectedFigure[] {
  const results: DetectedFigure[] = []

  for (const { pageNum, text, items } of pages) {
    const allMatches: RawMatch[] = []

    for (const pattern of CURRENCY_PATTERNS) {
      allMatches.push(...findMatches(text, pattern, 'currency'))
    }
    allMatches.push(...findMatches(text, PERCENTAGE_PATTERN, 'percentage'))
    allMatches.push(...findMatches(text, RATIO_PATTERN, 'ratio'))

    if (mode === 'broad') {
      for (const bare of findMatches(text, BARE_NUMBER_PATTERN, 'bare')) {
        const alreadyCovered = allMatches.some(
          m => bare.startIndex >= m.startIndex && bare.endIndex <= m.endIndex
        )
        if (!alreadyCovered) allMatches.push(bare)
      }
    }

    allMatches.sort((a, b) => a.startIndex - b.startIndex)
    let lastEnd = -1

    for (const match of allMatches) {
      if (match.startIndex < lastEnd) continue
      if (isExcluded(match.value, match.type, text, match.startIndex)) continue

      results.push({
        id: uuid(),
        page: pageNum,
        value: match.value,
        context: buildContext(text, match.startIndex, match.endIndex),
        bbox: findBboxForMatch(items, match.startIndex),
        type: match.type,
        approved: true,
      })
      lastEnd = match.endIndex
    }
  }

  return results
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npm run test:run -- tests/engine/DetectionEngine.test.ts
```

Expected: all tests PASS (including the `₹2019` currency-overrides-year test)

- [ ] **Step 5: Commit**

```bash
git add src/engine/DetectionEngine.ts tests/engine/DetectionEngine.test.ts
git commit -m "feat: implement DetectionEngine with full TDD"
```

---

## Chunk 3: Parsers, Store, Export

### Task 5: PdfParser

**Files:**
- Create: `src/parsers/pdfWorker.ts`
- Create: `src/parsers/PdfParser.ts`

Note: pdf.js requires a real browser environment — unit tests are impractical. Covered via smoke test in Task 13.

- [ ] **Step 1: Create `src/parsers/pdfWorker.ts`**

```ts
import * as pdfjsLib from 'pdfjs-dist'

// Configure worker using import.meta.url — resolves correctly in Vite dev and build
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString()

export { pdfjsLib }
```

- [ ] **Step 2: Create `src/parsers/PdfParser.ts`**

```ts
import type { ParsedPage, ParsedTextItem } from '../types'
import { pdfjsLib } from './pdfWorker'
import type { PDFDocumentProxy } from 'pdfjs-dist'

// Cache loaded PDF documents to avoid re-loading on each page render or mode switch
const docCache = new WeakMap<File, PDFDocumentProxy>()

async function getDoc(file: File): Promise<PDFDocumentProxy> {
  if (docCache.has(file)) return docCache.get(file)!
  const buffer = await file.arrayBuffer()
  const task = pdfjsLib.getDocument({ data: new Uint8Array(buffer) })
  const doc = await task.promise
  docCache.set(file, doc)
  return doc
}

export async function parsePdf(
  file: File
): Promise<{ pages: ParsedPage[]; totalPages: number }> {
  const pdfDoc = await getDoc(file)
  const totalPages = pdfDoc.numPages
  const pages: ParsedPage[] = []

  for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
    const page = await pdfDoc.getPage(pageNum)
    const textContent = await page.getTextContent()

    const items: ParsedTextItem[] = []
    const textParts: string[] = []

    for (const item of textContent.items) {
      if (!('str' in item) || !item.str.trim()) continue
      const transform = item.transform as number[]
      // PDF transform: [scaleX, skewY, skewX, scaleY, tx, ty]
      const x = transform[4]
      const y = transform[5]
      const itemWidth = (item as { width?: number }).width ?? item.str.length * 5
      const itemHeight = (item as { height?: number }).height ?? 12

      items.push({
        text: item.str,
        bbox: { x, y, width: itemWidth, height: itemHeight },
        itemIndex: items.length,
      })
      textParts.push(item.str)
    }

    pages.push({ pageNum, text: textParts.join(' '), items })
  }

  return { pages, totalPages }
}

export async function renderPdfPage(
  file: File,
  pageNum: number,
  canvas: HTMLCanvasElement,
  containerWidth: number
): Promise<{ scale: number; pageWidth: number; pageHeight: number }> {
  const pdfDoc = await getDoc(file)
  const page = await pdfDoc.getPage(pageNum)

  // getViewport with rotation handles rotated pages (landscape tables etc.)
  const naturalViewport = page.getViewport({ scale: 1.0, rotation: page.rotate })
  const scale = containerWidth / naturalViewport.width
  const scaledViewport = page.getViewport({ scale, rotation: page.rotate })

  canvas.width = scaledViewport.width
  canvas.height = scaledViewport.height

  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  await page.render({ canvasContext: ctx, viewport: scaledViewport }).promise

  return {
    scale,
    pageWidth: scaledViewport.width,
    pageHeight: scaledViewport.height,
  }
}
```

- [ ] **Step 3: Commit**

```bash
git add src/parsers/
git commit -m "feat: add PdfParser with pdf.js — text extraction and page rendering"
```

---

### Task 6: DocxParser

**Files:**
- Create: `src/parsers/DocxParser.ts`
- Create: `tests/parsers/DocxParser.test.ts`

- [ ] **Step 1: Write failing test**

The test must import and call `parseDocxText` to actually go red before implementation.

```ts
// tests/parsers/DocxParser.test.ts
import { describe, it, expect, vi } from 'vitest'
import { parseDocxText } from '../../src/parsers/DocxParser'

// Mock mammoth because it requires a real .docx ArrayBuffer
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

  it('items array is always empty for DOCX (no bbox data)', async () => {
    const file = new File(['dummy'], 'test.docx')
    const result = await parseDocxText(file)
    result.pages.forEach(p => expect(p.items).toHaveLength(0))
  })
})
```

- [ ] **Step 2: Run to verify it fails**

```bash
npm run test:run -- tests/parsers/DocxParser.test.ts
```

Expected: FAIL — `Cannot find module '../../src/parsers/DocxParser'`

- [ ] **Step 3: Create `src/parsers/DocxParser.ts`**

```ts
import mammoth from 'mammoth'
import type { ParsedPage } from '../types'

// Approximate split: ~3000 chars per page chunk
const CHARS_PER_PAGE = 3000

export async function parseDocxText(
  file: File
): Promise<{ pages: ParsedPage[]; totalPages: number }> {
  const arrayBuffer = await file.arrayBuffer()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const result = await mammoth.extractRawText({ arrayBuffer: arrayBuffer as any })
  const fullText = result.value

  if (!fullText.trim()) {
    return { pages: [{ pageNum: 1, text: '', items: [] }], totalPages: 1 }
  }

  const chunks: string[] = []
  for (let i = 0; i < fullText.length; i += CHARS_PER_PAGE) {
    chunks.push(fullText.slice(i, i + CHARS_PER_PAGE))
  }

  const pages: ParsedPage[] = chunks.map((chunk, idx) => ({
    pageNum: idx + 1,
    text: chunk,
    items: [], // No bounding box data available for DOCX in v1
  }))

  return { pages, totalPages: pages.length }
}
```

- [ ] **Step 4: Run tests**

```bash
npm run test:run -- tests/parsers/DocxParser.test.ts
```

Expected: all tests PASS

- [ ] **Step 5: Commit**

```bash
git add src/parsers/DocxParser.ts tests/parsers/DocxParser.test.ts
git commit -m "feat: add DocxParser using mammoth.js for text extraction"
```

---

### Task 7: Zustand Store

**Files:**
- Create: `src/store/useAppStore.ts`
- Create: `tests/store/useAppStore.test.ts`

- [ ] **Step 1: Write failing tests**

```ts
// tests/store/useAppStore.test.ts
import { describe, it, expect, beforeEach } from 'vitest'
import { useAppStore } from '../../src/store/useAppStore'
import type { DetectedFigure } from '../../src/types'

const fig = (id: string, approved = true): DetectedFigure => ({
  id,
  page: 1,
  value: '₹100 mn',
  context: '[₹100 mn]',
  bbox: { x: 0, y: 0, width: 100, height: 12 },
  type: 'currency',
  approved,
})

const reset = () =>
  useAppStore.setState({
    file: null,
    fileName: '',
    fileType: null,
    figures: [],
    undoStack: [],
    redoStack: [],
    mode: 'strict',
    currentPage: 1,
    totalPages: 0,
    isProcessing: false,
    error: null,
    localStorageWarning: false,
  })

describe('useAppStore', () => {
  beforeEach(reset)

  it('setFigures replaces figures and clears stacks', () => {
    useAppStore.getState().setFigures([fig('a'), fig('b')])
    expect(useAppStore.getState().figures).toHaveLength(2)
    expect(useAppStore.getState().undoStack).toHaveLength(0)
  })

  it('toggleFigure flips approved and pushes diff to undoStack', () => {
    useAppStore.getState().setFigures([fig('a', true)])
    useAppStore.getState().toggleFigure('a')
    expect(useAppStore.getState().figures[0].approved).toBe(false)
    expect(useAppStore.getState().undoStack).toHaveLength(1)
    expect(useAppStore.getState().redoStack).toHaveLength(0)
  })

  it('undo restores previous approved state', () => {
    useAppStore.getState().setFigures([fig('a', true)])
    useAppStore.getState().toggleFigure('a')
    useAppStore.getState().undo()
    expect(useAppStore.getState().figures[0].approved).toBe(true)
    expect(useAppStore.getState().undoStack).toHaveLength(0)
    expect(useAppStore.getState().redoStack).toHaveLength(1)
  })

  it('redo reapplies undone toggle', () => {
    useAppStore.getState().setFigures([fig('a', true)])
    useAppStore.getState().toggleFigure('a')
    useAppStore.getState().undo()
    useAppStore.getState().redo()
    expect(useAppStore.getState().figures[0].approved).toBe(false)
    expect(useAppStore.getState().redoStack).toHaveLength(0)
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
    const newFigures = [fig('a', true), fig('b', true)]
    useAppStore.getState().setModeAndPushSnapshot('broad', newFigures)
    expect(useAppStore.getState().mode).toBe('broad')
    expect(useAppStore.getState().figures).toHaveLength(2)
    expect(useAppStore.getState().undoStack).toHaveLength(1) // snapshot pushed
    expect(useAppStore.getState().undoStack[0].kind).toBe('snapshot')
  })

  it('undo after mode switch restores previous figures', () => {
    const original = [fig('a', true)]
    useAppStore.getState().setFigures(original)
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
```

- [ ] **Step 2: Run to verify they fail**

```bash
npm run test:run -- tests/store/useAppStore.test.ts
```

Expected: FAIL — `Cannot find module`

- [ ] **Step 3: Create `src/store/useAppStore.ts`**

```ts
import { create } from 'zustand'
import type { DetectedFigure, SensitivityMode, FileKind, UndoEntry } from '../types'

const SESSION_KEY = 'circle-ups-session'

interface AppStore {
  file: File | null
  fileName: string
  fileType: FileKind
  figures: DetectedFigure[]
  undoStack: UndoEntry[]
  redoStack: UndoEntry[]
  mode: SensitivityMode
  currentPage: number
  totalPages: number
  isProcessing: boolean
  error: string | null
  localStorageWarning: boolean
  // Actions
  setFile: (file: File, fileType: FileKind) => void
  setFigures: (figures: DetectedFigure[]) => void
  setModeAndPushSnapshot: (mode: SensitivityMode, newFigures: DetectedFigure[]) => void
  toggleFigure: (id: string) => void
  setCurrentPage: (page: number) => void
  setTotalPages: (n: number) => void
  setProcessing: (v: boolean) => void
  setError: (msg: string | null) => void
  undo: () => void
  redo: () => void
  clearSession: () => void
}

function persistFigures(figures: DetectedFigure[], onWarning: () => void): void {
  try {
    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify(figures.map(f => ({ id: f.id, approved: f.approved })))
    )
  } catch {
    // localStorage quota exceeded — signal warning to UI
    onWarning()
  }
}

export const useAppStore = create<AppStore>((set, get) => {
  const warn = () => set({ localStorageWarning: true })

  return {
    file: null,
    fileName: '',
    fileType: null,
    figures: [],
    undoStack: [],
    redoStack: [],
    mode: 'strict',
    currentPage: 1,
    totalPages: 0,
    isProcessing: false,
    error: null,
    localStorageWarning: false,

    setFile: (file, fileType) =>
      set({
        file,
        fileName: file.name,
        fileType,
        figures: [],
        undoStack: [],
        redoStack: [],
        error: null,
        currentPage: 1,
        localStorageWarning: false,
      }),

    // Replaces figures and clears undo/redo — use for initial load only
    setFigures: (figures) => {
      persistFigures(figures, warn)
      set({ figures, undoStack: [], redoStack: [] })
    },

    // Updates mode + figures while preserving undo history — use for mode switches
    setModeAndPushSnapshot: (mode, newFigures) => {
      const { figures, undoStack } = get()
      const entry: UndoEntry = { kind: 'snapshot', figures: [...figures] }
      persistFigures(newFigures, warn)
      set({ mode, figures: newFigures, undoStack: [...undoStack, entry], redoStack: [] })
    },

    toggleFigure: (id) => {
      const { figures, undoStack } = get()
      const target = figures.find(f => f.id === id)
      if (!target) return

      const entry: UndoEntry = {
        kind: 'diff',
        changes: [{ id, prevApproved: target.approved, nextApproved: !target.approved }],
      }
      const newFigures = figures.map(f => f.id === id ? { ...f, approved: !f.approved } : f)
      persistFigures(newFigures, warn)
      set({ figures: newFigures, undoStack: [...undoStack, entry], redoStack: [] })
    },

    setCurrentPage: (currentPage) => set({ currentPage }),
    setTotalPages: (totalPages) => set({ totalPages }),
    setProcessing: (isProcessing) => set({ isProcessing }),
    setError: (error) => set({ error }),

    undo: () => {
      const { undoStack, redoStack, figures } = get()
      if (undoStack.length === 0) return

      const entry = undoStack[undoStack.length - 1]
      const newUndoStack = undoStack.slice(0, -1)

      if (entry.kind === 'diff') {
        const newFigures = figures.map(f => {
          const diff = entry.changes.find(c => c.id === f.id)
          return diff ? { ...f, approved: diff.prevApproved } : f
        })
        // Build inverse diff for redo
        const redoEntry: UndoEntry = {
          kind: 'diff',
          changes: entry.changes.map(c => ({
            id: c.id,
            prevApproved: c.nextApproved,  // swapped for redo
            nextApproved: c.prevApproved,
          })),
        }
        persistFigures(newFigures, warn)
        set({ figures: newFigures, undoStack: newUndoStack, redoStack: [...redoStack, redoEntry] })
      } else {
        const redoEntry: UndoEntry = { kind: 'snapshot', figures: [...figures] }
        persistFigures(entry.figures, warn)
        set({ figures: entry.figures, undoStack: newUndoStack, redoStack: [...redoStack, redoEntry] })
      }
    },

    redo: () => {
      const { redoStack, undoStack, figures } = get()
      if (redoStack.length === 0) return

      const entry = redoStack[redoStack.length - 1]
      const newRedoStack = redoStack.slice(0, -1)

      if (entry.kind === 'diff') {
        // Redo: apply nextApproved (forward direction)
        const newFigures = figures.map(f => {
          const diff = entry.changes.find(c => c.id === f.id)
          return diff ? { ...f, approved: diff.nextApproved } : f  // nextApproved for redo
        })
        const undoEntry: UndoEntry = {
          kind: 'diff',
          changes: entry.changes.map(c => ({
            id: c.id,
            prevApproved: c.nextApproved,
            nextApproved: c.prevApproved,
          })),
        }
        persistFigures(newFigures, warn)
        set({ figures: newFigures, redoStack: newRedoStack, undoStack: [...undoStack, undoEntry] })
      } else {
        const undoEntry: UndoEntry = { kind: 'snapshot', figures: [...figures] }
        persistFigures(entry.figures, warn)
        set({ figures: entry.figures, redoStack: newRedoStack, undoStack: [...undoStack, undoEntry] })
      }
    },

    clearSession: () => {
      localStorage.removeItem(SESSION_KEY)
      set({
        file: null,
        fileName: '',
        fileType: null,
        figures: [],
        undoStack: [],
        redoStack: [],
        error: null,
        currentPage: 1,
        localStorageWarning: false,
      })
    },
  }
})

// Read saved figure state from localStorage (approved values only, not File bytes)
export function loadSavedApprovalState(): { id: string; approved: boolean }[] | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npm run test:run -- tests/store/useAppStore.test.ts
```

Expected: all tests PASS

- [ ] **Step 5: Commit**

```bash
git add src/store/useAppStore.ts tests/store/useAppStore.test.ts
git commit -m "feat: implement Zustand store with diff-based undo/redo and localStorage"
```

---

### Task 8: ExportEngine

**Files:**
- Create: `src/engine/ExportEngine.ts`
- Create: `tests/engine/ExportEngine.test.ts`

- [ ] **Step 1: Write failing tests**

```ts
// tests/engine/ExportEngine.test.ts
import { describe, it, expect } from 'vitest'
import { getApprovedPageNums, groupFiguresByPage } from '../../src/engine/ExportEngine'
import type { DetectedFigure } from '../../src/types'

const fig = (id: string, page: number, approved: boolean): DetectedFigure => ({
  id, page, approved,
  value: '₹100 mn',
  context: '[₹100 mn]',
  type: 'currency',
  bbox: { x: 10, y: 20, width: 50, height: 12 },
})

describe('getApprovedPageNums', () => {
  it('returns pages with at least one approved figure', () => {
    const figs = [fig('a', 1, true), fig('b', 2, false), fig('c', 3, true)]
    expect(getApprovedPageNums(figs)).toEqual(new Set([1, 3]))
  })

  it('returns empty set when no approved figures', () => {
    expect(getApprovedPageNums([fig('a', 1, false)])).toEqual(new Set())
  })

  it('returns empty set for empty input', () => {
    expect(getApprovedPageNums([])).toEqual(new Set())
  })
})

describe('groupFiguresByPage', () => {
  it('groups figures by page number', () => {
    const figs = [fig('a', 1, true), fig('b', 1, true), fig('c', 2, true)]
    const groups = groupFiguresByPage(figs)
    expect(groups.get(1)?.length).toBe(2)
    expect(groups.get(2)?.length).toBe(1)
  })

  it('returns empty map for empty input', () => {
    expect(groupFiguresByPage([])).toEqual(new Map())
  })
})
```

- [ ] **Step 2: Run to verify they fail**

```bash
npm run test:run -- tests/engine/ExportEngine.test.ts
```

Expected: FAIL — `Cannot find module`

- [ ] **Step 3: Create `src/engine/ExportEngine.ts`**

```ts
import { PDFDocument, rgb } from 'pdf-lib'
import type { DetectedFigure } from '../types'

export function getApprovedPageNums(figures: DetectedFigure[]): Set<number> {
  return new Set(figures.filter(f => f.approved).map(f => f.page))
}

export function groupFiguresByPage(figures: DetectedFigure[]): Map<number, DetectedFigure[]> {
  const map = new Map<number, DetectedFigure[]>()
  for (const fig of figures) {
    const existing = map.get(fig.page) ?? []
    map.set(fig.page, [...existing, fig])
  }
  return map
}

export async function exportAnnotatedPdf(
  originalFile: File,
  figures: DetectedFigure[]
): Promise<Uint8Array> {
  const approvedFigures = figures.filter(f => f.approved)
  const approvedPages = getApprovedPageNums(approvedFigures)

  const arrayBuffer = await originalFile.arrayBuffer()
  const srcDoc = await PDFDocument.load(arrayBuffer)
  const outDoc = await PDFDocument.create()

  const pageIndices = Array.from(approvedPages)
    .sort((a, b) => a - b)
    .map(p => p - 1) // 0-indexed for pdf-lib

  const copiedPages = await outDoc.copyPagesFrom(srcDoc, pageIndices)
  const figsByPage = groupFiguresByPage(approvedFigures)

  for (let i = 0; i < pageIndices.length; i++) {
    const srcPageNum = pageIndices[i] + 1 // back to 1-indexed
    const page = copiedPages[i]
    outDoc.addPage(page)

    const pageFigs = figsByPage.get(srcPageNum) ?? []
    const { width: pageWidth, height: pageHeight } = page.getSize()

    for (const fig of pageFigs) {
      if (fig.bbox.width === 0 || fig.bbox.height === 0) continue

      const x = Math.max(0, fig.bbox.x - 2)
      const y = Math.max(0, fig.bbox.y - 2)
      const w = Math.min(fig.bbox.width + 4, pageWidth - x)
      const h = Math.min(fig.bbox.height + 4, pageHeight - y)

      // Draw red border rectangle with transparent fill.
      // Do NOT set 'color' or 'opacity' — omitting 'color' gives transparent fill by default in pdf-lib.
      page.drawRectangle({
        x,
        y,
        width: w,
        height: h,
        borderColor: rgb(0.8, 0, 0),
        borderWidth: 1.5,
        // no 'color' property = no fill = transparent background
      })
    }
  }

  return outDoc.save()
}

export function downloadPdf(bytes: Uint8Array, fileName: string): void {
  const blob = new Blob([bytes], { type: 'application/pdf' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  a.click()
  URL.revokeObjectURL(url)
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npm run test:run -- tests/engine/ExportEngine.test.ts
```

Expected: all tests PASS

- [ ] **Step 5: Commit**

```bash
git add src/engine/ExportEngine.ts tests/engine/ExportEngine.test.ts
git commit -m "feat: implement ExportEngine with pdf-lib annotation and page filtering"
```

---

## Chunk 4: UI & Integration

### Task 9: UploadZone

**Files:**
- Create: `src/components/UploadZone.tsx`

- [ ] **Step 1: Create `src/components/UploadZone.tsx`**

```tsx
import React, { useCallback, useState } from 'react'

interface Props {
  onFile: (file: File, type: 'pdf' | 'docx') => void
}

const MIME_MAP: Record<string, 'pdf' | 'docx'> = {
  'application/pdf': 'pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
}

export function UploadZone({ onFile }: Props) {
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleFile = useCallback((file: File) => {
    const type = MIME_MAP[file.type]
    if (!type) {
      // Try extension fallback for browsers that misreport MIME
      const ext = file.name.split('.').pop()?.toLowerCase()
      if (ext === 'pdf') { setError(null); onFile(file, 'pdf'); return }
      if (ext === 'docx') { setError(null); onFile(file, 'docx'); return }
      setError('Unsupported file type. Please upload a PDF or Word (.docx) document.')
      return
    }
    setError(null)
    onFile(file, type)
  }, [onFile])

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }, [handleFile])

  return (
    <div
      className={`flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-12 cursor-pointer transition-colors ${
        dragging ? 'border-blue-400 bg-blue-50' : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50'
      }`}
      onDragOver={e => { e.preventDefault(); setDragging(true) }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      onClick={() => document.getElementById('circle-ups-file-input')?.click()}
    >
      <svg className="w-12 h-12 text-gray-400 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
          d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
      <p className="text-gray-600 font-medium">Drop a PDF or Word document here</p>
      <p className="text-gray-400 text-sm mt-1">or click to browse</p>
      {error && <p className="text-red-500 text-sm mt-3">{error}</p>}
      <input
        id="circle-ups-file-input"
        type="file"
        accept=".pdf,.docx"
        className="hidden"
        onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f) }}
      />
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/UploadZone.tsx
git commit -m "feat: add UploadZone with drag-drop and file type validation"
```

---

### Task 10: DocumentViewer (canvas + inline SVG overlay)

**Files:**
- Create: `src/components/DocumentViewer.tsx`

- [ ] **Step 1: Create `src/components/DocumentViewer.tsx`**

```tsx
import React, { useEffect, useRef, useState, useCallback } from 'react'
import type { DetectedFigure, RenderState } from '../types'
import { renderPdfPage } from '../parsers/PdfParser'

// SVG annotation layer — inline within DocumentViewer (not a separate file)
function AnnotationLayer({
  figures,
  renderState,
  onToggle,
}: {
  figures: DetectedFigure[]
  renderState: RenderState
  onToggle: (id: string) => void
}) {
  const { scale, pageWidth, pageHeight } = renderState

  // Map PDF user-space bbox → SVG pixel coords
  // PDF user space: origin bottom-left, y increases upward
  // SVG/canvas: origin top-left, y increases downward → y-flip required
  const toSvg = (fig: DetectedFigure) => ({
    x: fig.bbox.x * scale - 2,
    y: pageHeight - (fig.bbox.y + fig.bbox.height) * scale - 2,
    w: fig.bbox.width * scale + 4,
    h: fig.bbox.height * scale + 4,
  })

  return (
    <svg
      className="absolute top-0 left-0"
      width={pageWidth}
      height={pageHeight}
      style={{ pointerEvents: 'none' }}
    >
      {figures
        .filter(f => f.approved && f.bbox.width > 0)
        .map(fig => {
          const { x, y, w, h } = toSvg(fig)
          return (
            <rect
              key={fig.id}
              x={x}
              y={y}
              width={w}
              height={h}
              fill="none"
              stroke="#cc0000"
              strokeWidth={1.5}
              rx={2}
              style={{ pointerEvents: 'all', cursor: 'pointer' }}
              onClick={() => onToggle(fig.id)}
            />
          )
        })}
    </svg>
  )
}

interface Props {
  file: File
  currentPage: number
  totalPages: number
  figures: DetectedFigure[]
  onPageChange: (page: number) => void
  onToggleFigure: (id: string) => void
}

export function DocumentViewer({
  file, currentPage, totalPages, figures, onPageChange, onToggleFigure,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [renderState, setRenderState] = useState<RenderState | null>(null)
  const [loading, setLoading] = useState(false)

  const renderPage = useCallback(async () => {
    if (!canvasRef.current || !containerRef.current) return
    const containerWidth = Math.max(300, containerRef.current.clientWidth - 40)
    setLoading(true)
    try {
      const state = await renderPdfPage(file, currentPage, canvasRef.current, containerWidth)
      setRenderState(state)
    } catch {
      // Render error — keep previous state visible
    } finally {
      setLoading(false)
    }
  }, [file, currentPage])

  useEffect(() => { renderPage() }, [renderPage])

  const currentPageFigs = figures.filter(f => f.page === currentPage)

  return (
    <div className="flex flex-col h-full">
      <div ref={containerRef} className="flex-1 overflow-auto bg-gray-100 p-5 flex justify-center">
        <div className="relative shadow-lg">
          <canvas ref={canvasRef} className="block bg-white" />
          {renderState && !loading && (
            <AnnotationLayer
              figures={currentPageFigs}
              renderState={renderState}
              onToggle={onToggleFigure}
            />
          )}
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/70">
              <span className="text-sm text-gray-500">Rendering page…</span>
            </div>
          )}
        </div>
      </div>
      <div className="flex items-center justify-center gap-4 py-2 border-t bg-white text-sm text-gray-600 flex-shrink-0">
        <button
          className="px-3 py-1 rounded hover:bg-gray-100 disabled:opacity-40 transition-colors"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
        >
          ← Prev
        </button>
        <span className="font-medium">Page {currentPage} / {totalPages}</span>
        <button
          className="px-3 py-1 rounded hover:bg-gray-100 disabled:opacity-40 transition-colors"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
        >
          Next →
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/DocumentViewer.tsx
git commit -m "feat: add DocumentViewer with pdf.js canvas and SVG annotation overlay"
```

---

### Task 11: SidePanel & FigureListItem

**Files:**
- Create: `src/components/FigureListItem.tsx`
- Create: `src/components/SidePanel.tsx`

- [ ] **Step 1: Create `src/components/FigureListItem.tsx`**

```tsx
import React from 'react'
import type { DetectedFigure, FigureType } from '../types'

const TYPE_LABELS: Record<FigureType, string> = {
  currency: 'INR',
  percentage: '%',
  ratio: '×',
  bare: '#',
}

const TYPE_COLORS: Record<FigureType, string> = {
  currency: 'bg-emerald-100 text-emerald-700',
  percentage: 'bg-blue-100 text-blue-700',
  ratio: 'bg-purple-100 text-purple-700',
  bare: 'bg-gray-100 text-gray-500',
}

interface Props {
  figure: DetectedFigure
  isActive: boolean
  onToggle: (id: string) => void
  onClick: (id: string) => void
}

export function FigureListItem({ figure, isActive, onToggle, onClick }: Props) {
  const displayContext = figure.context.replace(/[\[\]]/g, '').trim()

  return (
    <div
      className={`flex items-start gap-2 px-3 py-2 rounded-md mx-1 cursor-pointer transition-colors ${
        isActive ? 'bg-red-50 ring-1 ring-red-200' : 'hover:bg-gray-50'
      }`}
      onClick={() => onClick(figure.id)}
    >
      <input
        type="checkbox"
        className="mt-0.5 cursor-pointer accent-red-600 flex-shrink-0"
        checked={figure.approved}
        onChange={e => { e.stopPropagation(); onToggle(figure.id) }}
      />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="font-mono text-sm font-semibold text-gray-800 truncate">
            {figure.value}
          </span>
          <span className={`text-xs px-1.5 py-0.5 rounded font-medium flex-shrink-0 ${TYPE_COLORS[figure.type]}`}>
            {TYPE_LABELS[figure.type]}
          </span>
        </div>
        <p className="text-xs text-gray-400 mt-0.5 truncate">{displayContext}</p>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Create `src/components/SidePanel.tsx`**

```tsx
import React, { useMemo } from 'react'
import type { DetectedFigure } from '../types'
import { FigureListItem } from './FigureListItem'

interface Props {
  figures: DetectedFigure[]
  currentPage: number
  activeFigureId: string | null
  onToggle: (id: string) => void
  onSelectFigure: (id: string) => void
}

export function SidePanel({
  figures, currentPage, activeFigureId, onToggle, onSelectFigure,
}: Props) {
  const grouped = useMemo(() => {
    const map = new Map<number, DetectedFigure[]>()
    for (const fig of figures) {
      const existing = map.get(fig.page) ?? []
      map.set(fig.page, [...existing, fig])
    }
    return new Map([...map.entries()].sort((a, b) => a[0] - b[0]))
  }, [figures])

  const approvedCount = figures.filter(f => f.approved).length

  return (
    <div className="flex flex-col h-full border-l bg-white">
      <div className="px-4 py-3 border-b flex-shrink-0">
        <h2 className="font-semibold text-gray-800 text-sm">
          Figures
          <span className="ml-2 font-normal text-gray-400">
            {approvedCount} / {figures.length} selected
          </span>
        </h2>
      </div>

      {figures.length === 0 ? (
        <div className="flex-1 flex items-center justify-center p-6 text-center">
          <p className="text-sm text-gray-400">
            No figures detected yet.<br />Upload a document to begin.
          </p>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto py-1">
          {Array.from(grouped.entries()).map(([page, pageFigs]) => (
            <div key={page}>
              <div
                className={`px-4 py-1.5 text-xs font-bold uppercase tracking-widest ${
                  page === currentPage
                    ? 'text-red-600 bg-red-50'
                    : 'text-gray-400 bg-gray-50'
                }`}
              >
                Page {page}
              </div>
              {pageFigs.map(fig => (
                <FigureListItem
                  key={fig.id}
                  figure={fig}
                  isActive={fig.id === activeFigureId}
                  onToggle={onToggle}
                  onClick={onSelectFigure}
                />
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add src/components/FigureListItem.tsx src/components/SidePanel.tsx
git commit -m "feat: add SidePanel and FigureListItem components"
```

---

### Task 12: Toolbar

**Files:**
- Create: `src/components/Toolbar.tsx`

- [ ] **Step 1: Create `src/components/Toolbar.tsx`**

```tsx
import React from 'react'
import type { SensitivityMode } from '../types'

interface Props {
  mode: SensitivityMode
  canUndo: boolean
  canRedo: boolean
  canExport: boolean
  isExporting: boolean
  fileName: string
  onModeChange: (mode: SensitivityMode) => void
  onUndo: () => void
  onRedo: () => void
  onExport: () => void
  onNewFile: () => void
}

export function Toolbar({
  mode, canUndo, canRedo, canExport, isExporting,
  fileName, onModeChange, onUndo, onRedo, onExport, onNewFile,
}: Props) {
  return (
    <header className="flex items-center gap-3 px-4 py-2 border-b bg-white shadow-sm flex-shrink-0">
      <span className="text-base font-bold text-gray-900 tracking-tight">circle-ups</span>
      {fileName && (
        <span className="text-xs text-gray-400 truncate max-w-xs hidden sm:block">{fileName}</span>
      )}

      <div className="flex items-center ml-auto gap-2">
        {/* Sensitivity mode toggle */}
        <div className="flex items-center text-xs">
          <button
            className={`px-3 py-1.5 rounded-l border font-medium transition-colors ${
              mode === 'strict'
                ? 'bg-gray-900 text-white border-gray-900'
                : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
            }`}
            onClick={() => onModeChange('strict')}
          >
            Strict
          </button>
          <button
            className={`px-3 py-1.5 rounded-r border-t border-b border-r font-medium transition-colors ${
              mode === 'broad'
                ? 'bg-gray-900 text-white border-gray-900'
                : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
            }`}
            onClick={() => onModeChange('broad')}
          >
            Broad
          </button>
        </div>

        {/* Undo / Redo */}
        <div className="flex items-center gap-0.5">
          <button
            title="Undo"
            disabled={!canUndo}
            onClick={onUndo}
            className="p-1.5 rounded hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
            </svg>
          </button>
          <button
            title="Redo"
            disabled={!canRedo}
            onClick={onRedo}
            className="p-1.5 rounded hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M21 10H11a8 8 0 00-8 8v2M21 10l-6 6m6-6l-6-6" />
            </svg>
          </button>
        </div>

        <button
          onClick={onNewFile}
          className="text-xs text-gray-500 hover:text-gray-800 px-2 py-1.5 rounded hover:bg-gray-100 transition-colors"
        >
          New file
        </button>

        <button
          disabled={!canExport || isExporting}
          onClick={onExport}
          className="px-4 py-1.5 bg-red-600 text-white text-sm font-semibold rounded hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          {isExporting ? 'Exporting…' : 'Export PDF ↓'}
        </button>
      </div>
    </header>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/Toolbar.tsx
git commit -m "feat: add Toolbar with mode toggle, undo/redo, and export button"
```

---

### Task 13: App Assembly

**Files:**
- Modify: `src/App.tsx`

Key design decision: **parsed pages are cached in a `useRef`** to avoid re-parsing the PDF from bytes when the user toggles Strict/Broad mode. Mode change re-runs `detect()` on already-extracted text only.

- [ ] **Step 1: Replace `src/App.tsx`**

```tsx
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { UploadZone } from './components/UploadZone'
import { DocumentViewer } from './components/DocumentViewer'
import { SidePanel } from './components/SidePanel'
import { Toolbar } from './components/Toolbar'
import { useAppStore, loadSavedApprovalState } from './store/useAppStore'
import { parsePdf } from './parsers/PdfParser'
import { parseDocxText } from './parsers/DocxParser'
import { detect } from './engine/DetectionEngine'
import { exportAnnotatedPdf, downloadPdf } from './engine/ExportEngine'
import type { ParsedPage } from './types'

// Use the same key as useAppStore to avoid duplication bugs
const SESSION_KEY = 'circle-ups-session'

export default function App() {
  const {
    file, fileName, fileType, figures, mode, currentPage, totalPages,
    undoStack, redoStack, isProcessing, error, localStorageWarning,
    setFile, setFigures, setModeAndPushSnapshot, setCurrentPage, setTotalPages,
    setProcessing, setError, toggleFigure, undo, redo, clearSession,
  } = useAppStore()

  const [activeFigureId, setActiveFigureId] = useState<string | null>(null)
  const [isExporting, setIsExporting] = useState(false)
  const [showResumeBanner, setShowResumeBanner] = useState(false)

  // Cache parsed pages to avoid re-parsing on mode switch
  const parsedPagesRef = useRef<ParsedPage[]>([])

  // On mount: check for a saved session to offer resume
  useEffect(() => {
    const saved = loadSavedApprovalState()
    if (saved && saved.length > 0) setShowResumeBanner(true)
  }, [])

  const handleFile = useCallback(async (uploadedFile: File, type: 'pdf' | 'docx') => {
    setShowResumeBanner(false)
    setFile(uploadedFile, type)
    setProcessing(true)
    setError(null)
    try {
      const parser = type === 'pdf' ? parsePdf : parseDocxText
      const { pages, totalPages: total } = await parser(uploadedFile)
      parsedPagesRef.current = pages
      setTotalPages(total)

      const detected = detect(pages, mode)

      // Restore approval state from localStorage if a saved session exists
      const saved = loadSavedApprovalState()
      if (saved) {
        const savedMap = new Map(saved.map(s => [s.id, s.approved]))
        const restored = detected.map(f => ({
          ...f,
          approved: savedMap.has(f.id) ? savedMap.get(f.id)! : f.approved,
        }))
        setFigures(restored)
      } else {
        setFigures(detected)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process document')
    } finally {
      setProcessing(false)
    }
  }, [mode, setFile, setFigures, setModeAndPushSnapshot, setProcessing, setError, setTotalPages])

  const handleModeChange = useCallback(async (newMode: 'strict' | 'broad') => {
    if (!file) return
    const pages = parsedPagesRef.current
    if (pages.length === 0) return  // no parsed pages yet
    setProcessing(true)
    try {
      // Re-run detection on already-parsed text (no file re-parse)
      const detected = detect(pages, newMode)
      setModeAndPushSnapshot(newMode, detected)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Detection failed')
    } finally {
      setProcessing(false)
    }
  }, [file, setModeAndPushSnapshot, setProcessing, setError])

  const handleExport = useCallback(async () => {
    if (!file || fileType !== 'pdf') return
    setIsExporting(true)
    try {
      const bytes = await exportAnnotatedPdf(file, figures)
      downloadPdf(bytes, fileName.replace(/\.pdf$/i, '') + '-circled.pdf')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed')
    } finally {
      setIsExporting(false)
    }
  }, [file, fileType, figures, fileName, setError])

  const handleSelectFigure = useCallback((id: string) => {
    const fig = figures.find(f => f.id === id)
    if (fig) { setCurrentPage(fig.page); setActiveFigureId(id) }
  }, [figures, setCurrentPage])

  const approvedCount = figures.filter(f => f.approved).length
  const canExport = fileType === 'pdf' && approvedCount > 0 && !isProcessing

  if (!file) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <header className="px-6 py-4 border-b bg-white">
          <span className="text-base font-bold text-gray-900">circle-ups</span>
        </header>
        {showResumeBanner && (
          <div className="bg-blue-50 border-b border-blue-200 px-6 py-3 text-sm text-blue-800 flex items-center justify-between">
            <span>A previous session was found. Re-upload the same file to restore your review progress.</span>
            <button
              className="ml-4 text-blue-600 underline text-xs"
              onClick={() => { localStorage.removeItem(SESSION_KEY); setShowResumeBanner(false) }}
            >
              Dismiss
            </button>
          </div>
        )}
        <main className="flex-1 flex items-center justify-center p-8">
          <div className="w-full max-w-lg">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Financial Figure Annotation</h1>
            <p className="text-gray-500 mb-8 text-sm">
              Upload a prospectus PDF or Word document to automatically detect and mark financial figures.
              Everything is processed on your device — nothing is uploaded.
            </p>
            <UploadZone onFile={handleFile} />
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <Toolbar
        mode={mode}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        canExport={canExport}
        isExporting={isExporting}
        fileName={fileName}
        onModeChange={handleModeChange}
        onUndo={undo}
        onRedo={redo}
        onExport={handleExport}
        onNewFile={clearSession}
      />

      {fileType === 'docx' && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-sm text-amber-700 flex-shrink-0">
          Word document: figures detected and listed in the side panel.
          Annotation overlay and PDF export are not available for Word files in v1.
        </div>
      )}
      {localStorageWarning && (
        <div className="bg-yellow-50 border-b border-yellow-200 px-4 py-2 text-sm text-yellow-800 flex-shrink-0">
          Storage warning: auto-save could not write to localStorage (quota exceeded). Progress will not be restored on reload.
        </div>
      )}
      {error && (
        <div className="bg-red-50 border-b border-red-200 px-4 py-2 text-sm text-red-700 flex-shrink-0">
          {error}
        </div>
      )}
      {isProcessing && (
        <div className="bg-blue-50 border-b border-blue-200 px-4 py-2 text-sm text-blue-700 flex-shrink-0">
          Processing document — this may take a moment for large files…
        </div>
      )}

      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 overflow-hidden">
          {fileType === 'pdf' ? (
            <DocumentViewer
              file={file}
              currentPage={currentPage}
              totalPages={totalPages}
              figures={figures}
              onPageChange={setCurrentPage}
              onToggleFigure={toggleFigure}
            />
          ) : (
            <div className="h-full flex items-center justify-center bg-gray-100">
              <div className="text-center text-gray-400">
                <p className="font-medium">Word document</p>
                <p className="text-sm mt-1">Review detected figures in the panel →</p>
              </div>
            </div>
          )}
        </div>

        <div className="w-72 flex-shrink-0">
          <SidePanel
            figures={figures}
            currentPage={currentPage}
            activeFigureId={activeFigureId}
            onToggle={toggleFigure}
            onSelectFigure={handleSelectFigure}
          />
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Run full test suite**

```bash
npm run test:run
```

Expected: all tests PASS (patterns, DetectionEngine, ExportEngine, store, DocxParser)

- [ ] **Step 3: Start dev server and smoke test**

```bash
npm run dev
```

Open http://localhost:5173. Verify manually:
- [ ] Upload screen renders, resume banner shows if localStorage has a prior session
- [ ] Drop a PDF → processing banner appears, then disappears
- [ ] Side panel populates with detected figures grouped by page
- [ ] PDF renders in left panel with red rectangle overlays on detected figures
- [ ] Clicking a rectangle on the PDF toggles it off (deselects in side panel too)
- [ ] Clicking a side panel row scrolls viewer to that page and highlights item
- [ ] Strict → Broad toggles re-runs detection without re-parsing (faster second time)
- [ ] Undo/Redo work correctly for toggles and mode switches
- [ ] Export PDF → downloads `[name]-circled.pdf` containing only circled pages

- [ ] **Step 4: Final commit**

```bash
git add -A
git commit -m "feat: wire up App with all components — circle-ups v1 complete"
```

---

## Running the App

```bash
cd /Users/gurden/Documents/code/circle-ups
npm install
npm run dev
# Open http://localhost:5173
```

---

## Test Coverage Summary

| Area | Test file | Type |
|---|---|---|
| Detection patterns | `tests/engine/patterns.test.ts` | Unit |
| Detection + exclusions | `tests/engine/DetectionEngine.test.ts` | Unit |
| Export page filtering | `tests/engine/ExportEngine.test.ts` | Unit |
| Store undo/redo/toggle | `tests/store/useAppStore.test.ts` | Unit |
| DocxParser contract | `tests/parsers/DocxParser.test.ts` | Integration (mocked) |
| PdfParser + rendering | Task 13 smoke test | Manual integration |
| Full pipeline | Task 13 smoke test | Manual integration |
