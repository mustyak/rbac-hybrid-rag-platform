import { CheckCircle2, Loader2 } from 'lucide-react'
import type { PipelineStage, SystemMode } from '../types/rag'

const STAGES: Array<{ id: PipelineStage; label: string }> = [
  { id: 'received', label: 'Sorgu alındı' },
  { id: 'retrieval', label: 'Retrieval gerçekleştiriliyor' },
  { id: 'reranking', label: 'Reranking uygulanıyor' },
  { id: 'generating', label: 'EVREN yanıt üretiyor' },
  { id: 'citations', label: 'Kaynaklar eşleştiriliyor' },
]

export function PipelineStepper({
  currentStage,
  mode,
}: {
  currentStage: PipelineStage
  mode: SystemMode
}) {
  const currentIndex = STAGES.findIndex((s) => s.id === currentStage)

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-teal-600 dark:text-teal-400">
          RAG İşlem Hattı
        </span>
        <span
          className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${
            mode === 'demo'
              ? 'bg-amber-500/10 text-amber-600 dark:text-amber-300 border-amber-500/30'
              : 'bg-teal-500/10 text-teal-600 dark:text-teal-300 border-teal-500/30'
          }`}
        >
          {mode === 'demo' ? 'DEMO SİMÜLASYONU' : 'CANLI İSTEK'}
        </span>
      </div>

      <div className="space-y-2">
        {STAGES.map((stage, idx) => {
          const isDone = idx < currentIndex
          const isActive = idx === currentIndex
          return (
            <div
              key={stage.id}
              className={`flex items-center gap-2.5 text-xs transition-opacity ${
                idx > currentIndex ? 'opacity-40' : 'opacity-100'
              }`}
            >
              {isDone ? (
                <CheckCircle2 className="w-4 h-4 text-teal-500 shrink-0" />
              ) : isActive ? (
                <Loader2 className="w-4 h-4 text-teal-400 animate-spin shrink-0" />
              ) : (
                <span className="w-4 h-4 rounded-full border border-slate-300 dark:border-slate-700 shrink-0" />
              )}
              <span
                className={
                  isActive
                    ? 'font-semibold text-slate-900 dark:text-slate-100'
                    : isDone
                      ? 'text-slate-600 dark:text-slate-400'
                      : 'text-slate-400 dark:text-slate-500'
                }
              >
                {stage.label}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
