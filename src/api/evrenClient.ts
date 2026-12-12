import { DEMO_PRESET_QUERIES } from '../data/demoData'
import type {
  AccessLevel,
  AuthContext,
  LiveEndpointConfig,
  PipelineStage,
  RagQueryRequest,
  RagQueryResponse,
  RagSource,
  RetrievalConfig,
  SystemMode,
} from '../types/rag'

export interface ExecuteQueryOptions {
  query: string
  mode: SystemMode
  accessFilter: AccessLevel[]
  authContext: AuthContext
  config: RetrievalConfig
  liveEndpoint: LiveEndpointConfig
  onStageChange?: (stage: PipelineStage) => void
}

const STAGE_SEQUENCE: PipelineStage[] = [
  'received',
  'retrieval',
  'reranking',
  'generating',
  'citations',
]

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function filterSourcesByAccess(
  sources: Record<string, RagSource>,
  sourceIds: string[],
  accessFilter: AccessLevel[],
): { filteredSources: Record<string, RagSource>; filteredIds: string[] } {
  const filteredIds = sourceIds.filter((id) => {
    const src = sources[id]
    return src ? accessFilter.includes(src.accessLevel) : false
  })
  const filteredSources: Record<string, RagSource> = {}
  filteredIds.forEach((id) => {
    filteredSources[id] = sources[id]
  })
  return { filteredSources, filteredIds }
}

function findMatchingDemoPreset(query: string) {
  const normalized = query.trim().toLowerCase()
  const exact = DEMO_PRESET_QUERIES.find(
    (p) => p.query.toLowerCase() === normalized,
  )
  if (exact) return exact

  if (
    normalized.includes('kubernetes') ||
    normalized.includes('ceph') ||
    normalized.includes('pvc') ||
    normalized.includes('statefulset') ||
    normalized.includes('iops')
  ) {
    return DEMO_PRESET_QUERIES[0]
  }
  if (
    normalized.includes('mtls') ||
    normalized.includes('oidc') ||
    normalized.includes('rbac') ||
    normalized.includes('gateway') ||
    normalized.includes('sertifika')
  ) {
    return DEMO_PRESET_QUERIES[1]
  }
  if (
    normalized.includes('bm25') ||
    normalized.includes('hnsw') ||
    normalized.includes('rerank') ||
    normalized.includes('hibrit') ||
    normalized.includes('rag')
  ) {
    return DEMO_PRESET_QUERIES[2]
  }
  return null
}

/**
 * Merkezi EVREN-RAG API istemcisi.
 * Demo ve canlı (n8n Webhook / EVREN API) modlarını kesin olarak ayırır.
 * Canlı API bağlantısı olmadan gerçek retrieval yapıldığını iddia etmez.
 */
export const evrenClient = {
  buildRequestPayload(options: ExecuteQueryOptions): RagQueryRequest {
    return {
      requestId: `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      query: options.query.trim(),
      mode: options.mode,
      accessFilter: options.accessFilter,
      authContext: options.authContext,
      config: options.config,
      timestamp: new Date().toISOString(),
    }
  },

  async executeQuery(options: ExecuteQueryOptions): Promise<{
    request: RagQueryRequest
    response: RagQueryResponse
  }> {
    const request = this.buildRequestPayload(options)

    if (options.mode === 'demo') {
      for (const stage of STAGE_SEQUENCE) {
        options.onStageChange?.(stage)
        await sleep(340)
      }

      const matched = findMatchingDemoPreset(options.query)
      if (matched) {
        const { filteredSources, filteredIds } = filterSourcesByAccess(
          matched.response.sources,
          matched.response.sourceIds,
          options.accessFilter,
        )

        const restrictedNote =
          filteredIds.length < matched.response.sourceIds.length
            ? `\n\n> **Erişim Filtresi Notu (Demo):** Seçili erişim seviyesi filtresi (\`${options.accessFilter.join(', ')}\`) nedeniyle ${matched.response.sourceIds.length - filteredIds.length} adet kaynak bu görünümde filtrelendi.`
            : ''

        return {
          request,
          response: {
            ...matched.response,
            requestId: request.requestId,
            createdAt: new Date().toISOString(),
            answerMarkdown: matched.response.answerMarkdown + restrictedNote,
            sourceIds: filteredIds,
            sources: filteredSources,
          },
        }
      }

      // Custom query in Demo mode: transparently state it's a demo simulation
      const fallback = DEMO_PRESET_QUERIES[2].response
      const { filteredSources, filteredIds } = filterSourcesByAccess(
        fallback.sources,
        fallback.sourceIds,
        options.accessFilter,
      )

      return {
        request,
        response: {
          ...fallback,
          requestId: request.requestId,
          query: options.query,
          createdAt: new Date().toISOString(),
          modelUsed: `${options.config.modelId} (Demo Simülasyonu)`,
          answerMarkdown: `**[DEMO MODU — SİMÜLE EDİLMİŞ YANIT]**\n\nSorgunuz (*"${options.query}"*) için gerçek bir vektör veritabanı veya LLM arka ucu şu anda bağlı değildir. Aşağıda EVREN-RAG referans mimarisinin sentetik demo kaynaklarıyla nasıl yanıt ürettiği gösterilmektedir [1]:\n\n- Hibrit sorgulama katmanı **BM25 + HNSW** birleşimiyle Top-50 aday parçayı getirir ve \`alpha=${options.config.hybridAlpha}\` ağırlığıyla sıralar [1].\n- Ardından **${options.config.rerankerModel}** çapraz kodlayıcısı ile Top-${options.config.topK} parça seçilir [2].\n\nCanlı kurumsal dokümanlarınız üzerinde gerçek retrieval yapmak için sağ paneldeki **API & Entegrasyon** sekmesinden n8n Webhook veya EVREN API uç noktasını bağlayın.`,
          sourceIds: filteredIds,
          sources: filteredSources,
        },
      }
    }

    // LIVE MODE (n8n Webhook / EVREN API)
    options.onStageChange?.('received')

    const endpoint = options.liveEndpoint.webhookUrl.trim()
    if (!endpoint) {
      return {
        request,
        response: {
          requestId: request.requestId,
          query: options.query,
          mode: 'live',
          isDemoData: false,
          modelUsed: options.config.modelId,
          createdAt: new Date().toISOString(),
          answerMarkdown: '',
          sourceIds: [],
          sources: {},
          metrics: {
            retrievalLatencyMs: { value: null, status: 'unmeasured', note: 'Bağlantı yok' },
            endToEndLatencyMs: { value: null, status: 'unmeasured', note: 'Bağlantı yok' },
            recallAtK: { value: null, status: 'unmeasured', note: 'Ölçülmedi' },
            mrr: { value: null, status: 'unmeasured', note: 'Ölçülmedi' },
            ndcg: { value: null, status: 'unmeasured', note: 'Ölçülmedi' },
            citationPrecision: { value: null, status: 'unmeasured', note: 'Ölçülmedi' },
            faithfulness: { value: null, status: 'unmeasured', note: 'Ölçülmedi' },
          },
          error: {
            code: 'NO_ENDPOINT',
            message:
              'Canlı sistem modu aktif ancak n8n Webhook veya EVREN API URL adresi tanımlı değil. Gerçek retrieval yapılmadı.',
            retryable: false,
          },
        },
      }
    }

    const controller = new AbortController()
    const timeoutMs = options.liveEndpoint.timeoutMs || options.config.timeoutMs
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    const startTime = performance.now()

    try {
      options.onStageChange?.('retrieval')

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        // Yalnızca daraltma isteği: asıl yetki sunucuda Bearer token'dan çözülür.
        'X-EVREN-Clearance': options.authContext.clearanceLevel,
        'X-EVREN-Request-Id': request.requestId,
      }
      if (options.liveEndpoint.apiKey.trim()) {
        headers['Authorization'] = `Bearer ${options.liveEndpoint.apiKey.trim()}`
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(request),
        signal: controller.signal,
      })

      clearTimeout(timer)
      const totalMs = Math.round(performance.now() - startTime)

      if (res.status === 401 || res.status === 403) {
        throw {
          code: 'AUTH_ERROR' as const,
          message: `Yetkilendirme hatası (HTTP ${res.status}). API anahtarı veya erişim seviyesi (clearance) reddedildi.`,
          retryable: false,
        }
      }

      if (!res.ok) {
        throw {
          code: 'NETWORK_ERROR' as const,
          message: `EVREN API HTTP ${res.status} hatası döndürdü.`,
          retryable: true,
        }
      }

      options.onStageChange?.('citations')
      const data = (await res.json()) as Partial<RagQueryResponse>

      const backendError = (data as { error?: unknown })?.error
      if (backendError === 'unauthorized' || backendError === 'forbidden') {
        throw {
          code: 'AUTH_ERROR' as const,
          message: 'Yetkilendirme hatası: geçerli bir Bearer token girin (Inspector > Bağlantı).',
          retryable: false,
        }
      }

      if (!data || typeof data.answerMarkdown !== 'string') {
        throw {
          code: 'INVALID_RESPONSE' as const,
          message: 'API yanıtı standart EVREN-RAG şemasıyla (answerMarkdown, sources) uyuşmuyor.',
          retryable: false,
        }
      }

      return {
        request,
        response: {
          requestId: data.requestId || request.requestId,
          query: options.query,
          mode: 'live',
          isDemoData: false,
          answerMarkdown: data.answerMarkdown,
          sourceIds: data.sourceIds || Object.keys(data.sources || {}),
          sources: data.sources || {},
          modelUsed: data.modelUsed || options.config.modelId,
          createdAt: data.createdAt || new Date().toISOString(),
          metrics: data.metrics || {
            retrievalLatencyMs: { value: null, status: 'unmeasured', note: 'API döndürmedi' },
            endToEndLatencyMs: { value: totalMs, status: 'measured', note: 'İstemci ölçümü' },
            recallAtK: { value: null, status: 'unmeasured', note: 'Ölçülmedi' },
            mrr: { value: null, status: 'unmeasured', note: 'Ölçülmedi' },
            ndcg: { value: null, status: 'unmeasured', note: 'Ölçülmedi' },
            citationPrecision: { value: null, status: 'unmeasured', note: 'Ölçülmedi' },
            faithfulness: { value: null, status: 'unmeasured', note: 'Ölçülmedi' },
          },
        },
      }
    } catch (err: unknown) {
      clearTimeout(timer)
      const isAbort = err instanceof DOMException && err.name === 'AbortError'
      const structured =
        typeof err === 'object' && err !== null && 'code' in err
          ? (err as RagQueryResponse['error'])
          : {
              code: (isAbort ? 'TIMEOUT' : 'NETWORK_ERROR') as 'TIMEOUT' | 'NETWORK_ERROR',
              message: isAbort
                ? `İstek ${timeoutMs} ms zaman aşımına (timeout) uğradı.`
                : 'Canlı API uç noktasına ulaşılamadı (ağ veya CORS hatası). Gerçek retrieval yapılmadı.',
              retryable: true,
            }

      return {
        request,
        response: {
          requestId: request.requestId,
          query: options.query,
          mode: 'live',
          isDemoData: false,
          answerMarkdown: '',
          sourceIds: [],
          sources: {},
          modelUsed: options.config.modelId,
          createdAt: new Date().toISOString(),
          metrics: {
            retrievalLatencyMs: { value: null, status: 'unmeasured', note: 'Hata' },
            endToEndLatencyMs: { value: null, status: 'unmeasured', note: 'Hata' },
            recallAtK: { value: null, status: 'unmeasured', note: 'Ölçülmedi' },
            mrr: { value: null, status: 'unmeasured', note: 'Ölçülmedi' },
            ndcg: { value: null, status: 'unmeasured', note: 'Ölçülmedi' },
            citationPrecision: { value: null, status: 'unmeasured', note: 'Ölçülmedi' },
            faithfulness: { value: null, status: 'unmeasured', note: 'Ölçülmedi' },
          },
          error: structured,
        },
      }
    }
  },
}
