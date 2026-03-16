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
