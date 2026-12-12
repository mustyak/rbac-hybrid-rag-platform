import { ExternalLink, FileText, Hash, Layers, Shield } from 'lucide-react'
import type { AccessLevel, RagSource } from '../types/rag'

const ACCESS_LABELS: Record<AccessLevel, { label: string; cls: string }> = {
  public: {
    label: 'Genel',
    cls: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  },
  internal: {
    label: 'Kurum İçi',
    cls: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/30',
  },
  restricted: {
    label: 'Kısıtlı',
    cls: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30',
  },
}

interface Props {
  sourceIds: string[]
  sources: Record<string, RagSource>
  activeSourceId: string | null
  onSelectSource: (source: RagSource) => void
}

export function SourceCards({
  sourceIds,
  sources,
  activeSourceId,
  onSelectSource,
}: Props) {
  if (sourceIds.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-4 text-xs text-slate-500 dark:text-slate-400">
        Seçili erişim seviyesi filtresiyle eşleşen kaynak bulunamadı.
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-teal-500" />
          Kaynak Doğrulama Kartları ({sourceIds.length})
        </h4>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          Not: Similarity skoru ham vektör yakınlığıdır; doğruluk/güven yüzdesi değildir.
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {sourceIds.map((id) => {
          const src = sources[id]
          if (!src) return null
          const isSelected = activeSourceId === src.id
          const access = ACCESS_LABELS[src.accessLevel]

          return (
            <button
              key={src.id}
              type="button"
              onClick={() => onSelectSource(src)}
              className={`text-left rounded-xl border p-3.5 transition-all cursor-pointer flex flex-col gap-2.5 ${
                isSelected
                  ? 'border-teal-500 bg-teal-500/5 dark:bg-teal-500/10 ring-1 ring-teal-500/40'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 hover:border-teal-500/50'
              }`}
            >
              {/* Header row */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-teal-500/15 text-teal-700 dark:text-teal-300 font-mono text-[11px] font-bold shrink-0">
                    {src.citationIndex}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {src.documentName}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      Sayfa {src.page} · {src.section}
                    </p>
                  </div>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
              </div>

              {/* Snippet */}
              <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed bg-slate-50 dark:bg-slate-950/50 rounded-lg p-2.5 border border-slate-200/70 dark:border-slate-800/80">
                “{src.snippet}”
              </p>

              {/* Technical metadata grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1 text-[11px]">
                <div className="rounded-md bg-slate-100 dark:bg-slate-800/80 px-2 py-1">
                  <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                    Chunk ID
                  </span>
                  <span className="font-mono font-medium text-slate-800 dark:text-slate-200 truncate block">
                    {src.chunkId}
                  </span>
                </div>
                <div className="rounded-md bg-slate-100 dark:bg-slate-800/80 px-2 py-1">
                  <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                    Retrieval Sırası
                  </span>
                  <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-0.5">
                    <Hash className="w-2.5 h-2.5 text-teal-500" />
                    {src.retrievalRank}
                  </span>
                </div>
                <div
                  className="rounded-md bg-slate-100 dark:bg-slate-800/80 px-2 py-1"
                  title="Ham kosinüs benzerlik skoru (0–1). Güven veya doğruluk yüzdesi değildir."
                >
                  <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                    Similarity (0–1)
                  </span>
                  <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                    {src.similarityScore.toFixed(3)}
                  </span>
                </div>
                <div className="rounded-md bg-slate-100 dark:bg-slate-800/80 px-2 py-1">
                  <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                    Reranker Skoru
                  </span>
                  <span className="font-mono font-semibold text-teal-600 dark:text-teal-400">
                    {src.rerankerScore.toFixed(3)}
                  </span>
                </div>
              </div>

              {/* Footer badges */}
              <div className="flex items-center justify-between pt-0.5">
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border ${access.cls}`}
                >
                  <Shield className="w-2.5 h-2.5" />
                  {access.label}
                </span>
                {src.isSyntheticDemo && (
                  <span className="text-[10px] font-mono text-amber-600 dark:text-amber-400">
                    Sentetik Demo Parçası
                  </span>
                )}
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
