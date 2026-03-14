import type { ParsedPage, ParsedTextItem } from '../types'
import { pdfjsLib } from './pdfWorker'
import type { PDFDocumentProxy } from 'pdfjs-dist'

const docCache = new WeakMap<File, PDFDocumentProxy>()

async function getDoc(file: File): Promise<PDFDocumentProxy> {
  if (docCache.has(file)) return docCache.get(file)!
  const buffer = await file.arrayBuffer()
  const task = pdfjsLib.getDocument({ data: new Uint8Array(buffer) })
  const doc = await task.promise
  docCache.set(file, doc)
  return doc
}

export async function parsePdf(file: File): Promise<{ pages: ParsedPage[]; totalPages: number }> {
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
      const x = transform[4], y = transform[5]
      const itemWidth = (item as { width?: number }).width ?? item.str.length * 5
      const itemHeight = (item as { height?: number }).height ?? 12
      items.push({ text: item.str, bbox: { x, y, width: itemWidth, height: itemHeight }, itemIndex: items.length })
      textParts.push(item.str)
    }
    pages.push({ pageNum, text: textParts.join(' '), items })
  }
  return { pages, totalPages }
}

export async function renderPdfPage(
  file: File, pageNum: number, canvas: HTMLCanvasElement, containerWidth: number
): Promise<{ scale: number; pageWidth: number; pageHeight: number }> {
  const pdfDoc = await getDoc(file)
  const page = await pdfDoc.getPage(pageNum)
  const naturalViewport = page.getViewport({ scale: 1.0, rotation: page.rotate })
  const scale = containerWidth / naturalViewport.width
  const scaledViewport = page.getViewport({ scale, rotation: page.rotate })
  canvas.width = scaledViewport.width
  canvas.height = scaledViewport.height
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  await page.render({ canvasContext: ctx, viewport: scaledViewport }).promise
  return { scale, pageWidth: scaledViewport.width, pageHeight: scaledViewport.height }
}
