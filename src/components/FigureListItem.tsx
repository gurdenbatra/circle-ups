import React from 'react'
import type { DetectedFigure, FigureType } from '../types'

const TYPE_LABELS: Record<FigureType, string> = {
  currency: 'INR', percentage: '%', ratio: '×', bare: '#',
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
          <span className="font-mono text-sm font-semibold text-gray-800 truncate">{figure.value}</span>
          <span className={`text-xs px-1.5 py-0.5 rounded font-medium flex-shrink-0 ${TYPE_COLORS[figure.type]}`}>
            {TYPE_LABELS[figure.type]}
          </span>
        </div>
        <p className="text-xs text-gray-400 mt-0.5 truncate">{displayContext}</p>
      </div>
    </div>
  )
}
