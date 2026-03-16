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

export function SidePanel({ figures, currentPage, activeFigureId, onToggle, onSelectFigure }: Props) {
  const grouped = useMemo(() => {
    const map = new Map<number, DetectedFigure[]>()
    for (const fig of figures) map.set(fig.page, [...(map.get(fig.page) ?? []), fig])
    return new Map([...map.entries()].sort((a, b) => a[0] - b[0]))
  }, [figures])

  const approvedCount = figures.filter(f => f.approved).length

  return (
    <div className="flex flex-col h-full border-l bg-white">
      <div className="px-4 py-3 border-b flex-shrink-0">
        <h2 className="font-semibold text-gray-800 text-sm">
          Figures
          <span className="ml-2 font-normal text-gray-400">{approvedCount} / {figures.length} selected</span>
        </h2>
      </div>
      {figures.length === 0 ? (
        <div className="flex-1 flex items-center justify-center p-6 text-center">
          <p className="text-sm text-gray-400">No figures detected yet.<br />Upload a document to begin.</p>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto py-1">
          {Array.from(grouped.entries()).map(([page, pageFigs]) => (
            <div key={page}>
              <div className={`px-4 py-1.5 text-xs font-bold uppercase tracking-widest ${
                page === currentPage ? 'text-red-600 bg-red-50' : 'text-gray-400 bg-gray-50'
              }`}>Page {page}</div>
              {pageFigs.map(fig => (
                <FigureListItem
                  key={fig.id} figure={fig}
                  isActive={fig.id === activeFigureId}
                  onToggle={onToggle} onClick={onSelectFigure}
                />
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
