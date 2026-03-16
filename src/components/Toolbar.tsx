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
      {fileName && <span className="text-xs text-gray-400 truncate max-w-xs hidden sm:block">{fileName}</span>}
      <div className="flex items-center ml-auto gap-2">
        <div className="flex items-center text-xs">
          <button
            className={`px-3 py-1.5 rounded-l border font-medium transition-colors ${
              mode === 'strict' ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
            }`}
            onClick={() => onModeChange('strict')}
          >Strict</button>
          <button
            className={`px-3 py-1.5 rounded-r border-t border-b border-r font-medium transition-colors ${
              mode === 'broad' ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
            }`}
            onClick={() => onModeChange('broad')}
          >Broad</button>
        </div>
        <div className="flex items-center gap-0.5">
          <button title="Undo" disabled={!canUndo} onClick={onUndo}
            className="p-1.5 rounded hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
            </svg>
          </button>
          <button title="Redo" disabled={!canRedo} onClick={onRedo}
            className="p-1.5 rounded hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 10H11a8 8 0 00-8 8v2M21 10l-6 6m6-6l-6-6" />
            </svg>
          </button>
        </div>
        <button onClick={onNewFile}
          className="text-xs text-gray-500 hover:text-gray-800 px-2 py-1.5 rounded hover:bg-gray-100 transition-colors">
          New file
        </button>
        <button disabled={!canExport || isExporting} onClick={onExport}
          className="px-4 py-1.5 bg-red-600 text-white text-sm font-semibold rounded hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
          {isExporting ? 'Exporting…' : 'Export PDF ↓'}
        </button>
      </div>
    </header>
  )
}
