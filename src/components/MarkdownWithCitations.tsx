import type { ReactNode } from 'react'
import type { RagSource } from '../types/rag'

interface Props {
  markdown: string
  sources: Record<string, RagSource>
  activeSourceId: string | null
  onSelectCitation: (source: RagSource) => void
}

function renderInlineSegments(
  text: string,
  sourcesByIndex: Map<number, RagSource>,
  activeSourceId: string | null,
  onSelectCitation: (source: RagSource) => void,
): ReactNode[] {
  // Split by inline code (`...`), bold (**...**), or citations ([1], [2])
  const tokenRegex = /(`[^`]+`|\*\*[^*]+\*\*|\[\d+\])/g
  const parts = text.split(tokenRegex)

  return parts.map((part, i) => {
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 mx-0.5 rounded bg-slate-100 dark:bg-slate-800 text-teal-700 dark:text-teal-300 font-mono text-[12px] border border-slate-200 dark:border-slate-700"
        >
          {part.slice(1, -1)}
        </code>
      )
    }

    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-slate-900 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      )
    }

    const citationMatch = part.match(/^\[(\d+)\]$/)
    if (citationMatch) {
      const idx = Number(citationMatch[1])
      const source = sourcesByIndex.get(idx)
      if (!source) {
        return (
          <span
            key={i}
            className="inline-flex items-center justify-center px-1.5 py-0.5 mx-0.5 text-[11px] font-mono rounded bg-slate-200 dark:bg-slate-800 text-slate-500"
            title="Bu kaynak erişim seviyesi filtresi nedeniyle gizlendi"
          >
            [{idx}]
          </span>
        )
      }
      const isSelected = activeSourceId === source.id
      return (
        <button
          key={i}
          type="button"
          onClick={() => onSelectCitation(source)}
          title={`${source.documentName} · Sayfa ${source.page} (${source.chunkId})`}
          className={`inline-flex items-center justify-center min-w-[22px] h-[20px] px-1.5 mx-0.5 rounded-md text-[11px] font-mono font-semibold transition-all cursor-pointer align-baseline ${
            isSelected
              ? 'bg-teal-500 text-slate-950 ring-2 ring-teal-400/50'
              : 'bg-teal-500/15 text-teal-700 dark:text-teal-300 hover:bg-teal-500 hover:text-slate-950 border border-teal-500/30'
          }`}
        >
          {idx}
        </button>
      )
    }

    return <span key={i}>{part}</span>
  })
}

export function MarkdownWithCitations({
  markdown,
  sources,
  activeSourceId,
  onSelectCitation,
}: Props) {
  const sourcesByIndex = new Map<number, RagSource>()
  Object.values(sources).forEach((s) => {
    sourcesByIndex.set(s.citationIndex, s)
  })

  const lines = markdown.split('\n')

  return (
    <div className="space-y-2.5 text-[14px] leading-relaxed text-slate-700 dark:text-slate-200">
      {lines.map((line, index) => {
        const trimmed = line.trim()
        if (!trimmed) return <div key={index} className="h-1" />

        if (trimmed.startsWith('### ')) {
          return (
            <h3
              key={index}
              className="text-[15px] font-semibold text-slate-900 dark:text-white pt-2 pb-0.5 border-b border-slate-200/70 dark:border-slate-800/80"
            >
              {trimmed.slice(4)}
            </h3>
          )
        }

        if (trimmed.startsWith('> ')) {
          return (
            <blockquote
              key={index}
              className="border-l-2 border-amber-500/70 bg-amber-500/10 px-3 py-2 rounded-r-lg text-xs text-amber-800 dark:text-amber-200"
            >
              {renderInlineSegments(
                trimmed.slice(2),
                sourcesByIndex,
                activeSourceId,
                onSelectCitation,
              )}
            </blockquote>
          )
        }

        if (trimmed.startsWith('- ')) {
          return (
            <div key={index} className="flex items-start gap-2.5 pl-1">
              <span className="mt-2 w-1.5 h-1.5 rounded-full bg-teal-500 shrink-0" />
              <div className="flex-1">
                {renderInlineSegments(
                  trimmed.slice(2),
                  sourcesByIndex,
                  activeSourceId,
                  onSelectCitation,
                )}
              </div>
            </div>
          )
        }

        return (
          <p key={index}>
            {renderInlineSegments(
              trimmed,
              sourcesByIndex,
              activeSourceId,
              onSelectCitation,
            )}
          </p>
        )
      })}
    </div>
  )
}
