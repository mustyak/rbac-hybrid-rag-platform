export type SystemMode = 'demo' | 'live'

export type AccessLevel = 'public' | 'internal' | 'restricted'

export type PipelineStage =
  | 'received'
  | 'retrieval'
  | 'reranking'
  | 'generating'
  | 'citations'

export interface AuthContext {
  userId: string
  role: string
  clearanceLevel: AccessLevel
  authHeaderPreview: string
  enforcedByBackend: boolean
}

export interface RetrievalConfig {
  modelId: string
  topK: number
  rerankerModel: string
  hybridAlpha: number // 0 = pure BM25, 1 = pure Dense
  chunkSize: number
  timeoutMs: number
}

export interface PdfPageContext {
  beforeText: string
  highlightedText: string
  afterText: string
  totalPages: number
}

export interface RagSource {
  id: string
  citationIndex: number
  documentName: string
  documentId: string
  page: number
  section: string
  chunkId: string
  retrievalRank: number
  similarityScore: number // Ham kosinüs benzerlik skoru (0-1), doğruluk/güven yüzdesi değildir
  rerankerScore: number // Cross-encoder reranker skoru (0-1)
  snippet: string
  pdfPageContext: PdfPageContext
  accessLevel: AccessLevel
  isSyntheticDemo: boolean
}

export type MetricStatus = 'measured' | 'simulated' | 'unmeasured'

export interface MetricField<T> {
  value: T | null
  status: MetricStatus
  note: string
}

export interface TechnicalMetrics {
  retrievalLatencyMs: MetricField<number>
  endToEndLatencyMs: MetricField<number>
  recallAtK: MetricField<number>
  mrr: MetricField<number>
  ndcg: MetricField<number>
  citationPrecision: MetricField<number>
  faithfulness: MetricField<number>
}

export interface RagQueryRequest {
  requestId: string
  query: string
  mode: SystemMode
  accessFilter: AccessLevel[]
  authContext: AuthContext
  config: RetrievalConfig
  timestamp: string
}

export interface RagQueryResponse {
  requestId: string
  query: string
  mode: SystemMode
  isDemoData: boolean
  answerMarkdown: string // Contains inline [1], [2] markers
  sourceIds: string[]
  sources: Record<string, RagSource> // Separate standardized JSON object keyed by sourceId
  metrics: TechnicalMetrics
  modelUsed: string
  createdAt: string
  error?: {
    code: 'TIMEOUT' | 'NETWORK_ERROR' | 'AUTH_ERROR' | 'NO_ENDPOINT' | 'INVALID_RESPONSE'
    message: string
    retryable: boolean
  }
}

export interface DocumentItem {
  id: string
  title: string
  category: string
  pages: number
  chunks: number
  accessLevel: AccessLevel
  updatedAt: string
  isSyntheticDemo: boolean
  summary: string
}

export interface QueryHistoryItem {
  id: string
  title: string
  query: string
  mode: SystemMode
  createdAt: string
  response: RagQueryResponse
}

export interface LiveEndpointConfig {
  webhookUrl: string
  apiKey: string
  timeoutMs: number
}
