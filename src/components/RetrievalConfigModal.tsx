import { Shield, SlidersHorizontal, X } from 'lucide-react'
import { MODEL_OPTIONS } from '../data/demoData'
import type { AccessLevel, RetrievalConfig } from '../types/rag'

interface Props {
  isOpen: boolean
  onClose: () => void
  config: RetrievalConfig
  onChangeConfig: (next: RetrievalConfig) => void
  accessFilter: AccessLevel[]
  onToggleAccess: (level: AccessLevel) => void
}

const ACCESS_ITEMS: Array<{ id: AccessLevel; label: string; desc: string }> = [
  { id: 'public', label: 'Genel', desc: 'Herkese açık teknik kılavuzlar' },
  { id: 'internal', label: 'Kurum İçi', desc: 'Çalışan ve mühendislik dokümanları' },
  { id: 'restricted', label: 'Kısıtlı', desc: 'Yüksek yetkili operasyon runbook’ları' },
]

export function RetrievalConfigModal({
  isOpen,
  onClose,
  config,
  onChangeConfig,
  accessFilter,
  onToggleAccess,
}: Props) {
  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Model ve Retrieval Yapılandırması"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-teal-500" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Model & Retrieval Yapılandırması
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs max-h-[75vh] overflow-y-auto">
          {/* Model */}
          <label className="block space-y-1.5">
            <span className="font-medium text-slate-700 dark:text-slate-300">
              Üretim Modeli (LLM)
            </span>
            <select
              value={config.modelId}
              onChange={(e) =>
                onChangeConfig({ ...config, modelId: e.target.value })
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-500"
            >
              {MODEL_OPTIONS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} — {m.tag}
                </option>
              ))}
            </select>
          </label>

          {/* Reranker + TopK */}
          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                Reranker Modeli
              </span>
              <select
                value={config.rerankerModel}
                onChange={(e) =>
                  onChangeConfig({ ...config, rerankerModel: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-500"
              >
                <option value="bge-reranker-v2-m3">BGE-Reranker-v2-m3</option>
                <option value="cohere-rerank-v3.5">Cohere Rerank v3.5</option>
                <option value="none">Reranker Kapalı</option>
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                Top-K Parça Sayısı
              </span>
              <input
                type="number"
                min={2}
                max={20}
                value={config.topK}
                onChange={(e) =>
                  onChangeConfig({ ...config, topK: Number(e.target.value) || 6 })
                }
                className="w-full px-3 py-2 font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-500"
              />
            </label>
          </div>

          {/* Hybrid Alpha */}
          <div className="space-y-1.5">
            <div className="flex justify-between">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                Hibrit Arama Ağırlığı (BM25 ↔ Dense HNSW)
              </span>
              <span className="font-mono text-teal-600 dark:text-teal-400">
                alpha = {config.hybridAlpha.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={config.hybridAlpha}
              onChange={(e) =>
                onChangeConfig({ ...config, hybridAlpha: Number(e.target.value) })
              }
              className="w-full accent-teal-500 cursor-pointer"
            />
          </div>

          {/* Access Level Filters */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
              <Shield className="w-3.5 h-3.5 text-teal-500" />
              Erişim Seviyesi Yetki Filtresi
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Seçimler istek yükündeki <code className="font-mono">authContext.clearanceLevel</code> ve{' '}
              <code className="font-mono">accessFilter</code> alanlarına bağlanır; canlı API modunda sunucu taraflı OPA/RBAC ile zorunlu kılınır.
            </p>
            <div className="space-y-1.5">
              {ACCESS_ITEMS.map((item) => {
                const checked = accessFilter.includes(item.id)
                return (
                  <label
                    key={item.id}
                    className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 cursor-pointer"
                  >
                    <div>
                      <span className="font-medium text-slate-800 dark:text-slate-100 block">
                        {item.label}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {item.desc}
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleAccess(item.id)}
                      className="w-4 h-4 accent-teal-500 cursor-pointer"
                    />
                  </label>
                )
              })}
            </div>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-xs cursor-pointer"
          >
            Tamam
          </button>
        </div>
      </div>
    </div>
  )
}
