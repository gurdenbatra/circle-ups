import React, { useEffect, useRef, useState, useCallback } from 'react'
import type { DetectedFigure, RenderState } from '../types'
import { renderPdfPage } from '../parsers/PdfParser'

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
              x={x} y={y} width={w} height={h}
              fill="none" stroke="#cc0000" strokeWidth={1.5} rx={2}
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
      // keep previous state visible on error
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
            <AnnotationLayer figures={currentPageFigs} renderState={renderState} onToggle={onToggleFigure} />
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
        >← Prev</button>
        <span className="font-medium">Page {currentPage} / {totalPages}</span>
        <button
          className="px-3 py-1 rounded hover:bg-gray-100 disabled:opacity-40 transition-colors"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
        >Next →</button>
      </div>
    </div>
  )
}
