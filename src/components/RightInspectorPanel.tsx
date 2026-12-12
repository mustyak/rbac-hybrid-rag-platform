import {
  Activity,
  AlertTriangle,
  Braces,
  FileSearch,
  Lock,
  Plug,
  ShieldCheck,
  X,
} from 'lucide-react'
import type {
  AuthContext,
  LiveEndpointConfig,
  MetricStatus,
  RagQueryRequest,
  RagQueryResponse,
  RagSource,
  SystemMode,
} from '../types/rag'

export type InspectorTab = 'source' | 'metrics' | 'api'

interface Props {
  activeTab: InspectorTab
  onTabChange: (tab: InspectorTab) => void
  selectedSource: RagSource | null
  activeResponse: RagQueryResponse | null
  lastRequest: RagQueryRequest | null
  mode: SystemMode
  onModeChange: (mode: SystemMode) => void
  liveEndpoint: LiveEndpointConfig
  onLiveEndpointChange: (next: LiveEndpointConfig) => void
  authContext: AuthContext
  onCloseMobile?: () => void
}

function StatusBadge({ status }: { status: MetricStatus }) {
  if (status === 'measured') {
    return (
      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-teal-500/15 text-teal-600 dark:text-teal-300 border border-teal-500/30">
        ÖLÇÜLEN
      </span>
    )
  }
  if (status === 'simulated') {
    return (
      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30">
        SİMÜLE
      </span>
    )
  }
  return (
    <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-300 dark:border-slate-700">
      ÖLÇÜLMEDİ
    </span>
  )
}

export function RightInspectorPanel({
  activeTab,
  onTabChange,
  selectedSource,
  activeResponse,
  lastRequest,
  mode,
  onModeChange,
  liveEndpoint,
  onLiveEndpointChange,
  authContext,
  onCloseMobile,
}: Props) {
  const metrics = activeResponse?.metrics

  return (
    <aside className="h-full flex flex-col bg-white dark:bg-[#0F172A] border-l border-slate-200 dark:border-slate-800">
      {/* Header & Tabs */}
      <div className="px-3 pt-3 pb-2 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900 p-1 rounded-lg flex-1">
          <button
            type="button"
            onClick={() => onTabChange('source')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'source'
                ? 'bg-white dark:bg-slate-800 text-teal-600 dark:text-teal-400 shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <FileSearch className="w-3.5 h-3.5" />
            <span>Kaynak</span>
          </button>
          <button
            type="button"
            onClick={() => onTabChange('metrics')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'metrics'
                ? 'bg-white dark:bg-slate-800 text-teal-600 dark:text-teal-400 shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Metrikler</span>
          </button>
          <button
            type="button"
            onClick={() => onTabChange('api')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'api'
                ? 'bg-white dark:bg-slate-800 text-teal-600 dark:text-teal-400 shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Plug className="w-3.5 h-3.5" />
            <span>API</span>
          </button>
        </div>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="xl:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Sağ paneli kapat"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {activeTab === 'source' && (
          <>
            {!selectedSource ? (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center space-y-2">
                <FileSearch className="w-8 h-8 text-slate-400 mx-auto" />
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  İncelenecek kaynak seçilmedi
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Yanıt içindeki tıklanabilir atıflara (<code className="font-mono">[1]</code>) veya aşağıdaki kaynak kartlarına tıklayarak PDF sayfasını ve eşleşen metin parçasını burada açabilirsiniz.
                </p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {selectedSource.isSyntheticDemo && (
                  <div className="rounded-lg bg-amber-500/10 border border-amber-500/25 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-200 flex items-center gap-2">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span>
                      Demo Modu: Sentetik PDF sayfa önizlemesi. Gerçek sınıflandırılmış doküman içermez.
                    </span>
                  </div>
                )}

                {/* PDF Page Viewer Frame */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] overflow-hidden shadow-sm">
                  <div className="px-3.5 py-2.5 bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                      {selectedSource.documentName}
                    </span>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 shrink-0">
                      Sayfa {selectedSource.page} / {selectedSource.pdfPageContext.totalPages}
                    </span>
                  </div>

                  <div className="p-4 space-y-3 text-xs leading-relaxed">
                    <div className="text-[11px] font-semibold text-teal-600 dark:text-teal-400 uppercase tracking-wide">
                      {selectedSource.section}
                    </div>
                    <p className="text-slate-500 dark:text-slate-400 whitespace-pre-line">
                      {selectedSource.pdfPageContext.beforeText}
                    </p>
                    <div className="rounded-lg bg-teal-500/15 border-l-4 border-teal-500 p-3 text-slate-900 dark:text-slate-100 font-medium">
                      {selectedSource.pdfPageContext.highlightedText}
                    </div>
                    <p className="text-slate-500 dark:text-slate-400 whitespace-pre-line">
                      {selectedSource.pdfPageContext.afterText}
                    </p>
                  </div>
                </div>

                {/* Metadata table */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-3 space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-200/70 dark:border-slate-800">
                    <span className="text-slate-500 dark:text-slate-400">Chunk ID</span>
                    <span className="font-mono text-slate-800 dark:text-slate-200">
                      {selectedSource.chunkId}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200/70 dark:border-slate-800">
                    <span className="text-slate-500 dark:text-slate-400">Retrieval Sırası</span>
                    <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                      #{selectedSource.retrievalRank}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200/70 dark:border-slate-800">
                    <span className="text-slate-500 dark:text-slate-400">
                      Similarity Score (0–1)
                    </span>
                    <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                      {selectedSource.similarityScore.toFixed(4)}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200/70 dark:border-slate-800">
                    <span className="text-slate-500 dark:text-slate-400">Reranker Score</span>
                    <span className="font-mono font-semibold text-teal-600 dark:text-teal-400">
                      {selectedSource.rerankerScore.toFixed(4)}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                    * Similarity score ham vektör uzayı yakınlığıdır; doğruluk veya güven yüzdesi olarak yorumlanmamalıdır.
                  </p>
                </div>
              </div>
            )}
          </>
        )}

        {activeTab === 'metrics' && (
          <div className="space-y-3">
            <div className="rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 text-[11px] text-slate-600 dark:text-slate-300">
              Ölçülemeyen değerlendirme metrikleri (Recall@K, MRR/NDCG, Faithfulness vb.) referans etiket seti veya NLI yargıcı bağlanana kadar{' '}
              <strong className="font-mono">ÖLÇÜLMEDİ</strong> olarak gösterilir; sahte veri üretilmez.
            </div>

            {!metrics ? (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                Performans metriklerini görmek için bir teknik sorgu çalıştırın.
              </div>
            ) : (
              <div className="space-y-2.5">
                {[
                  {
                    label: 'Retrieval Latency',
                    value:
                      metrics.retrievalLatencyMs.value !== null
                        ? `${metrics.retrievalLatencyMs.value} ms`
                        : 'Ölçülmedi',
                    status: metrics.retrievalLatencyMs.status,
                    note: metrics.retrievalLatencyMs.note,
                  },
                  {
                    label: 'End-to-End Latency',
                    value:
                      metrics.endToEndLatencyMs.value !== null
                        ? `${metrics.endToEndLatencyMs.value} ms`
                        : 'Ölçülmedi',
                    status: metrics.endToEndLatencyMs.status,
                    note: metrics.endToEndLatencyMs.note,
                  },
                  {
                    label: 'Recall@K',
                    value:
                      metrics.recallAtK.value !== null
                        ? metrics.recallAtK.value.toFixed(3)
                        : 'Ölçülmedi',
                    status: metrics.recallAtK.status,
                    note: metrics.recallAtK.note,
                  },
                  {
                    label: 'MRR / NDCG',
                    value:
                      metrics.mrr.value !== null && metrics.ndcg.value !== null
                        ? `${metrics.mrr.value.toFixed(3)} / ${metrics.ndcg.value.toFixed(3)}`
                        : 'Ölçülmedi',
                    status: metrics.mrr.status,
                    note: metrics.mrr.note,
                  },
                  {
                    label: 'Citation Precision',
                    value:
                      metrics.citationPrecision.value !== null
                        ? metrics.citationPrecision.value.toFixed(3)
                        : 'Ölçülmedi',
                    status: metrics.citationPrecision.status,
                    note: metrics.citationPrecision.note,
                  },
                  {
                    label: 'Faithfulness',
                    value:
                      metrics.faithfulness.value !== null
                        ? metrics.faithfulness.value.toFixed(3)
                        : 'Ölçülmedi',
                    status: metrics.faithfulness.status,
                    note: metrics.faithfulness.note,
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60 p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        {item.label}
                      </span>
                      <StatusBadge status={item.status} />
                    </div>
                    <div className="text-base font-mono font-semibold text-slate-900 dark:text-white">
                      {item.value}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {item.note}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'api' && (
          <div className="space-y-4">
            {/* Mode Switcher */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-2.5 bg-slate-50/70 dark:bg-slate-900/60">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                  Çalışma Modu
                </span>
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                    mode === 'demo'
                      ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                      : 'bg-teal-500/15 text-teal-600 dark:text-teal-300'
                  }`}
                >
                  {mode === 'demo' ? 'DEMO MODU' : 'CANLI SİSTEM'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onModeChange('demo')}
                  className={`py-1.5 px-2.5 rounded-lg text-xs font-medium cursor-pointer border transition-colors ${
                    mode === 'demo'
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300'
                      : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-500'
                  }`}
                >
                  Demo (Sentetik)
                </button>
                <button
                  type="button"
                  onClick={() => onModeChange('live')}
                  className={`py-1.5 px-2.5 rounded-lg text-xs font-medium cursor-pointer border transition-colors ${
                    mode === 'live'
                      ? 'bg-teal-500/15 border-teal-500/40 text-teal-700 dark:text-teal-300'
                      : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-500'
                  }`}
                >
                  Canlı API / n8n
                </button>
              </div>
            </div>

            {/* Live Endpoint Settings */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-2.5">
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <Plug className="w-3.5 h-3.5 text-teal-500" />
                n8n Webhook / EVREN API Bağlantısı
              </div>
              <div className="space-y-2">
                <label className="block">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Endpoint URL
                  </span>
                  <input
                    type="url"
                    value={liveEndpoint.webhookUrl}
                    onChange={(e) =>
                      onLiveEndpointChange({ ...liveEndpoint, webhookUrl: e.target.value })
                    }
                    placeholder="https://n8n.kurum.local/webhook/evren-rag"
                    className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-500"
                  />
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Bearer Token
                    </span>
                    <input
                      type="password"
                      value={liveEndpoint.apiKey}
                      onChange={(e) =>
                        onLiveEndpointChange({ ...liveEndpoint, apiKey: e.target.value })
                      }
                      placeholder="Boş: otomatik"
                      className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-500"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Timeout (ms)
                    </span>
                    <input
                      type="number"
                      min={1000}
                      max={60000}
                      step={1000}
                      value={liveEndpoint.timeoutMs}
                      onChange={(e) =>
                        onLiveEndpointChange({
                          ...liveEndpoint,
                          timeoutMs: Number(e.target.value) || 15000,
                        })
                      }
                      className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-500"
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* Security AuthContext Preview */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-2">
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                {authContext.enforcedByBackend ? (
                  <ShieldCheck className="w-3.5 h-3.5 text-teal-500" />
                ) : (
                  <Lock className="w-3.5 h-3.5 text-amber-500" />
                )}
                Yetkilendirme Bağlamı (AuthContext)
              </div>
              <pre className="text-[10px] font-mono bg-slate-950 text-slate-200 p-2.5 rounded-lg overflow-x-auto border border-slate-800">
                {JSON.stringify(authContext, null, 2)}
              </pre>
            </div>

            {/* Standardized Sources JSON Object */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-2">
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <Braces className="w-3.5 h-3.5 text-teal-500" />
                Ayrık Kaynaklar JSON Nesnesi
              </div>
              <pre className="text-[10px] font-mono bg-slate-950 text-teal-300 p-2.5 rounded-lg overflow-x-auto max-h-56 border border-slate-800">
                {JSON.stringify(
                  activeResponse?.sources || lastRequest || { info: 'Henüz sorgu çalıştırılmadı' },
                  null,
                  2,
                )}
              </pre>
            </div>
          </div>
        )}
      </div>
    </aside>
  )
}
