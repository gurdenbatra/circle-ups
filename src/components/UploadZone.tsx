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
