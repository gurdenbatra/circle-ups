import { PDFDocument, rgb } from 'pdf-lib'
import type { DetectedFigure } from '../types'

export function getApprovedPageNums(figures: DetectedFigure[]): Set<number> {
  return new Set(figures.filter(f => f.approved).map(f => f.page))
}

export function groupFiguresByPage(figures: DetectedFigure[]): Map<number, DetectedFigure[]> {
  const map = new Map<number, DetectedFigure[]>()
  for (const fig of figures) { map.set(fig.page, [...(map.get(fig.page) ?? []), fig]) }
  return map
}

export async function exportAnnotatedPdf(originalFile: File, figures: DetectedFigure[]): Promise<Uint8Array> {
  const approved = figures.filter(f => f.approved)
  const approvedPages = getApprovedPageNums(approved)
  const srcDoc = await PDFDocument.load(await originalFile.arrayBuffer())
  const outDoc = await PDFDocument.create()
  const pageIndices = Array.from(approvedPages).sort((a, b) => a - b).map(p => p - 1)
  const copied = await outDoc.copyPagesFrom(srcDoc, pageIndices)
  const byPage = groupFiguresByPage(approved)
  for (let i = 0; i < pageIndices.length; i++) {
    const srcNum = pageIndices[i] + 1
    const page = copied[i]; outDoc.addPage(page)
    const { width: pw, height: ph } = page.getSize()
    for (const fig of (byPage.get(srcNum) ?? [])) {
      if (!fig.bbox.width || !fig.bbox.height) continue
      const x = Math.max(0, fig.bbox.x - 2), y = Math.max(0, fig.bbox.y - 2)
      page.drawRectangle({ x, y, width: Math.min(fig.bbox.width + 4, pw - x), height: Math.min(fig.bbox.height + 4, ph - y), borderColor: rgb(0.8, 0, 0), borderWidth: 1.5 })
    }
  }
  return outDoc.save()
}

export function downloadPdf(bytes: Uint8Array, fileName: string): void {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }))
  const a = document.createElement('a'); a.href = url; a.download = fileName; a.click()
  URL.revokeObjectURL(url)
}
