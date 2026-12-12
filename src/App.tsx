import {
  AlertCircle,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Cpu,
  FilePlus2,
  Menu,
  PanelRight,
  Paperclip,
  Plug,
  Shield,
  SlidersHorizontal,
  Webhook,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { evrenClient } from './api/evrenClient'
import { DocumentLibraryModal } from './components/DocumentLibraryModal'
import { EvrenLogo } from './components/EvrenLogo'
import { LeftSidebar, type AppRoute } from './components/LeftSidebar'
import { MarkdownWithCitations } from './components/MarkdownWithCitations'
import { PipelineStepper } from './components/PipelineStepper'
import { RetrievalConfigModal } from './components/RetrievalConfigModal'
import {
  RightInspectorPanel,
  type InspectorTab,
} from './components/RightInspectorPanel'
import { SecondaryPages } from './components/SecondaryPages'
import { SourceCards } from './components/SourceCards'
import {
  DEFAULT_RETRIEVAL_CONFIG,
  DEMO_DOCUMENTS,
  INITIAL_QUERY_HISTORY,
  MODEL_OPTIONS,
} from './data/demoData'
import type {
  AccessLevel,
  AuthContext,
  LiveEndpointConfig,
  PipelineStage,
  QueryHistoryItem,
  RagQueryRequest,
  RagQueryResponse,
  RagSource,
  RetrievalConfig,
  SystemMode,
} from './types/rag'

const KNOWN_ROUTES: AppRoute[] = [
  '/',
  '/automations',
  '/plugins',
  '/hub/legal/terms-of-service',
]

function normalizeRoute(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/'
  return KNOWN_ROUTES.includes(clean as AppRoute) ? (clean as AppRoute) : '/'
}

const QUICK_QUERY_TEMPLATES = [
  {
    id: 'tpl-spec',
    title: 'Teknik Şartname Analizi',
    query:
      'Yüklü dokümanlardaki alt sistem gereksinimlerini ve kritik kısıtları maddeler halinde çıkar.',
  },
  {
    id: 'tpl-compare',
    title: 'Dokümanlar Arası Karşılaştırma',
    query:
      'İki farklı teknik rapor arasındaki mimari farkları ve arayüz tanımlarını kıyasla.',
  },
  {
    id: 'tpl-ocr',
    title: 'Tablo & Parametre Doğrulama',
    query:
      'OCR ile aktarılan teknik çizim ve tablolardaki sayısal eşik değerlerini kaynak göstererek listele.',
  },
]

export function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem('evren-theme')
      return saved === 'dark' ? 'dark' : 'light'
    } catch {
      return 'light'
    }
  })

  const [currentRoute, setCurrentRoute] = useState<AppRoute>(() =>
    normalizeRoute(window.location.pathname),
  )

  const [mode, setMode] = useState<SystemMode>('live')
  const [engineChannel, setEngineChannel] = useState<'evren' | 'n8n'>('n8n')
  const [config, setConfig] = useState<RetrievalConfig>(DEFAULT_RETRIEVAL_CONFIG)
  const [accessFilter, setAccessFilter] = useState<AccessLevel[]>([
    'public',
    'internal',
  ])
  const [liveEndpoint, setLiveEndpoint] = useState<LiveEndpointConfig>({
    webhookUrl: '/webhook/evren-rag',
    apiKey: '',
    timeoutMs: 90000,
  })

  const [queryInput, setQueryInput] = useState('')
  const [isRunning, setIsRunning] = useState(false)
  const [pipelineStage, setPipelineStage] = useState<PipelineStage>('received')

  const [history, setHistory] = useState<QueryHistoryItem[]>(INITIAL_QUERY_HISTORY)
  const [activeHistoryId, setActiveHistoryId] = useState<string | null>(null)
  const [activeResponse, setActiveResponse] = useState<RagQueryResponse | null>(null)
  const [lastRequest, setLastRequest] = useState<RagQueryRequest | null>(null)
  const [selectedSource, setSelectedSource] = useState<RagSource | null>(null)

  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('source')
  const [desktopRightOpen, setDesktopRightOpen] = useState(false)
  const [leftDrawerOpen, setLeftDrawerOpen] = useState(false)
  const [rightDrawerOpen, setRightDrawerOpen] = useState(false)
  const [libraryOpen, setLibraryOpen] = useState(false)
  const [configOpen, setConfigOpen] = useState(false)

  const [attachMenuOpen, setAttachMenuOpen] = useState(false)
  const [modelMenuOpen, setModelMenuOpen] = useState(false)

  useEffect(() => {
    const root = document.documentElement
    if (theme === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
    try {
      localStorage.setItem('evren-theme', theme)
    } catch {
      // sandboxed CSP without allow-same-origin
    }
  }, [theme])

  useEffect(() => {
    const onPopState = () => {
      setCurrentRoute(normalizeRoute(window.location.pathname))
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const navigate = (route: AppRoute) => {
    if (route !== currentRoute) {
      try {
        window.history.pushState({}, '', route)
      } catch {
        // sandboxed CSP without allow-same-origin
      }
      setCurrentRoute(route)
    }
    setLeftDrawerOpen(false)
  }

  const highestClearance: AccessLevel = useMemo(() => {
    if (accessFilter.includes('restricted')) return 'restricted'
    if (accessFilter.includes('internal')) return 'internal'
    return 'public'
  }, [accessFilter])

  const authContext: AuthContext = useMemo(
    () => ({
      userId: 'demo_analyst',
      role: 'Araştırmacı (Enterprise RBAC)',
      clearanceLevel: highestClearance,
      authHeaderPreview: liveEndpoint.apiKey
        ? 'Bearer ••••••••'
        : 'Otomatik (sunucudaki varsayılan kullanıcı)',
      enforcedByBackend: mode === 'live',
    }),
    [mode, highestClearance, liveEndpoint.apiKey],
  )

  const toggleAccessLevel = (level: AccessLevel) => {
    setAccessFilter((prev) => {
      if (prev.includes(level)) {
        if (prev.length === 1) return prev
        return prev.filter((l) => l !== level)
      }
      return [...prev, level]
    })
  }

  const handleRunQuery = async (customQuery?: string) => {
    const text = (customQuery ?? queryInput).trim()
    if (!text || isRunning) return

    setCurrentRoute('/')
    setIsRunning(true)
    setActiveResponse(null)
    setSelectedSource(null)
    setPipelineStage('received')
    setAttachMenuOpen(false)
    setModelMenuOpen(false)
    if (!customQuery) setQueryInput('')

    const { request, response } = await evrenClient.executeQuery({
      query: text,
      mode,
      accessFilter,
      authContext,
      config,
      liveEndpoint,
      onStageChange: setPipelineStage,
    })

    setLastRequest(request)
    setActiveResponse(response)
    setIsRunning(false)
    setDesktopRightOpen(true)

    const firstSourceId = response.sourceIds[0]
    if (firstSourceId && response.sources[firstSourceId]) {
      setSelectedSource(response.sources[firstSourceId])
    }

    if (!response.error) {
      const newItem: QueryHistoryItem = {
        id: response.requestId,
        title: text.length > 52 ? `${text.slice(0, 52)}...` : text,
        query: text,
        mode: response.mode,
        createdAt: response.createdAt,
        response,
      }
      setHistory((prev) => [newItem, ...prev.filter((h) => h.query !== text)])
      setActiveHistoryId(newItem.id)
    }
  }

  const handleSelectHistory = (item: QueryHistoryItem) => {
    setActiveHistoryId(item.id)
    setActiveResponse(item.response)
    const firstId = item.response.sourceIds[0]
    setSelectedSource(firstId ? item.response.sources[firstId] ?? null : null)
    setInspectorTab('source')
    setDesktopRightOpen(true)
  }

  const handleSelectCitationOrSource = (source: RagSource) => {
    setSelectedSource(source)
    setInspectorTab('source')
    setDesktopRightOpen(true)
    setRightDrawerOpen(true)
  }

  const handleNewQuery = () => {
    setActiveHistoryId(null)
    setActiveResponse(null)
    setSelectedSource(null)
    setQueryInput('')
    setDesktopRightOpen(false)
  }

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-[#fbfbfb] dark:bg-[#0B1120] text-[#0b2833] dark:text-slate-100">
      {/* Desktop Left Sidebar */}
      <div className="hidden lg:block w-[260px] shrink-0 h-full">
        <LeftSidebar
          currentRoute={currentRoute}
          onNavigate={navigate}
          onNewQuery={handleNewQuery}
          onOpenLibrary={() => setLibraryOpen(true)}
          onOpenConfig={() => setConfigOpen(true)}
          history={history}
          activeHistoryId={activeHistoryId}
          onSelectHistory={handleSelectHistory}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          mode={mode}
        />
      </div>

      {/* Mobile/Tablet Left Drawer */}
      {leftDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setLeftDrawerOpen(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Kenar çubuğu menüsü"
            className="relative z-50 w-[270px] max-w-[85vw] h-full"
          >
            <LeftSidebar
              currentRoute={currentRoute}
              onNavigate={navigate}
              onNewQuery={handleNewQuery}
              onOpenLibrary={() => {
                setLeftDrawerOpen(false)
                setLibraryOpen(true)
              }}
              onOpenConfig={() => {
                setLeftDrawerOpen(false)
                setConfigOpen(true)
              }}
              history={history}
              activeHistoryId={activeHistoryId}
              onSelectHistory={(item) => {
                handleSelectHistory(item)
                setLeftDrawerOpen(false)
              }}
              theme={theme}
              onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              mode={mode}
              onCloseMobile={() => setLeftDrawerOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Center Workspace */}
      <div className="flex-1 min-w-0 flex flex-col h-full">
        {/* Top System Status Bar */}
        <header className="h-12 shrink-0 px-3 sm:px-5 border-b border-[#1c1c1c12] dark:border-slate-800/80 flex items-center justify-between gap-2 bg-[#fbfbfb] dark:bg-[#0B1120]">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setLeftDrawerOpen(true)}
              className="lg:hidden p-1.5 rounded-[8px] text-[#0b2833] dark:text-slate-300 hover:bg-[#1c1c1c09] dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Kenar çubuğunu aç"
              aria-haspopup="menu"
              aria-expanded={leftDrawerOpen}
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => {
                setInspectorTab('api')
                setDesktopRightOpen(true)
                setRightDrawerOpen(true)
              }}
              className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-[11px] font-mono font-medium border border-[#016a71]/30 dark:border-teal-500/30 bg-[#016a71]/10 dark:bg-teal-500/10 text-[#016a71] dark:text-teal-300 cursor-pointer truncate"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
              <span className="truncate">
                {mode === 'live' && liveEndpoint.webhookUrl
                  ? 'EVREN Çıkarım Motoru • Canlı API'
                  : 'EVREN Çıkarım Motoru • Çevrimiçi'}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setConfigOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] border border-[#1c1c1c12] dark:border-slate-800 bg-[#ffffff] dark:bg-slate-900 text-[11px] text-[#0b2833bf] dark:text-slate-300 hover:bg-[#1c1c1c09] cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5 text-[#016a71] dark:text-teal-400" />
              <span>
                Yetki:{' '}
                <strong className="font-mono">
                  {highestClearance === 'public'
                    ? 'Genel'
                    : highestClearance === 'internal'
                      ? 'Kurum İçi'
                      : 'Kısıtlı'}
                </strong>
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setDesktopRightOpen((o) => !o)
                setRightDrawerOpen((o) => !o)
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[8px] border border-[#1c1c1c12] dark:border-slate-800 bg-[#ffffff] dark:bg-slate-900 text-[12px] font-medium text-[#0b2833] dark:text-slate-200 hover:bg-[#1c1c1c09] cursor-pointer"
              aria-label="Kaynak ve Metrik Paneli"
            >
              <PanelRight className="w-4 h-4 text-[#016a71] dark:text-teal-400" />
              <span className="hidden md:inline">Kaynak &amp; Metrik</span>
            </button>
          </div>
        </header>

        {/* Main Scroll Area */}
        <div className="flex-1 overflow-y-auto">
          {currentRoute !== '/' ? (
            <SecondaryPages
              route={currentRoute}
              onBack={() => navigate('/')}
              onRunPreset={(q) => handleRunQuery(q)}
              apiKey={liveEndpoint.apiKey}
            />
          ) : (
            <main className="max-w-[780px] mx-auto px-4 sm:px-6 py-6 sm:py-10 min-h-full flex flex-col justify-between">
              {!activeResponse && !isRunning ? (
                <>
                  <div className="my-auto py-8 space-y-6">
                    {/* Hero Emblem & Heading */}
                    <div className="text-center space-y-2.5">
                      <div className="inline-flex items-center justify-center p-2.5 rounded-2xl bg-[#016a71]/10 dark:bg-teal-500/10 border border-[#016a71]/20 dark:border-teal-500/20">
                        <EvrenLogo size={32} />
                      </div>
                      <h1 className="text-[24px] sm:text-[26px] font-semibold tracking-tight text-[#0b2833] dark:text-white">
                        EVREN-RAG Doküman İstihbarat Asistanı
                      </h1>
                      <p className="text-[13px] sm:text-[14px] text-[#0b2833bf] dark:text-slate-400 max-w-xl mx-auto">
                        Teknik şartnameler, sistem mimarisi dokümanları ve taranmış mühendislik belgeleri üzerinde kaynak atıflı sorgulama yapın
                      </p>
                    </div>

                    {/* Composer */}
                    <div className="relative rounded-[12px] border border-[#1c1c1c12] dark:border-slate-700 bg-[#ffffff] dark:bg-[#111827] shadow-sm p-3.5 space-y-3 focus-within:border-[#016a71] dark:focus-within:border-teal-500 transition-colors">
                      <textarea
                        rows={2}
                        value={queryInput}
                        onChange={(e) => setQueryInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault()
                            handleRunQuery()
                          }
                        }}
                        placeholder="Teknik şartname, alt sistem arayüzü veya parametre doğrulaması sorun..."
                        className="w-full resize-none bg-transparent text-[14px] text-[#0b2833] dark:text-slate-100 placeholder:text-[#0c283480] dark:placeholder:text-slate-400 focus:outline-none"
                      />

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#1c1c1c09] dark:border-slate-800/80">
                        <div className="flex items-center gap-1.5 relative">
                          {/* Attach / Context menu */}
                          <button
                            type="button"
                            title="Doküman ve yapılandırma ekle"
                            aria-label="Doküman ve yapılandırma ekle"
                            aria-haspopup="menu"
                            aria-expanded={attachMenuOpen}
                            onClick={() => {
                              setAttachMenuOpen((o) => !o)
                              setModelMenuOpen(false)
                            }}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] hover:bg-[#1c1c1c09] dark:hover:bg-slate-800 text-[12px] text-[#0b2833bf] dark:text-slate-300 cursor-pointer"
                          >
                            <Paperclip className="w-3.5 h-3.5 text-[#016a71] dark:text-teal-400" />
                            <span className="hidden sm:inline">Kaynak / Ayar</span>
                          </button>

                          {attachMenuOpen && (
                            <div
                              role="menu"
                              aria-label="Kaynak ve ayar menüsü"
                              className="absolute left-0 top-full mt-2 w-64 z-50 rounded-[12px] border border-[#1c1c1c12] dark:border-slate-700 bg-[#ffffff] dark:bg-slate-900 shadow-xl p-1.5 text-[12px] space-y-0.5"
                            >
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setAttachMenuOpen(false)
                                  setLibraryOpen(true)
                                }}
                                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-[8px] text-left hover:bg-[#1c1c1c09] dark:hover:bg-slate-800 cursor-pointer"
                              >
                                <FilePlus2 className="w-4 h-4 text-[#016a71] dark:text-teal-400" />
                                Doküman Kütüphanesini Aç
                              </button>
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setAttachMenuOpen(false)
                                  navigate('/plugins')
                                }}
                                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-[8px] text-left hover:bg-[#1c1c1c09] dark:hover:bg-slate-800 cursor-pointer"
                              >
                                <Plug className="w-4 h-4 text-[#016a71] dark:text-teal-400" />
                                Veri Kaynakları ve Bağlantılar
                              </button>
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setAttachMenuOpen(false)
                                  setConfigOpen(true)
                                }}
                                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-[8px] text-left hover:bg-[#1c1c1c09] dark:hover:bg-slate-800 cursor-pointer"
                              >
                                <SlidersHorizontal className="w-4 h-4 text-[#016a71] dark:text-teal-400" />
                                Retrieval &amp; Yetki Filtresi
                              </button>
                            </div>
                          )}

                          {/* Model selector */}
                          <div className="relative">
                            <button
                              type="button"
                              aria-label="Model"
                              aria-haspopup={window.innerWidth < 640 ? 'dialog' : 'menu'}
                              aria-expanded={modelMenuOpen}
                              onClick={() => {
                                setModelMenuOpen((o) => !o)
                                setAttachMenuOpen(false)
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] text-[12px] font-medium text-[#0b2833bf] dark:text-slate-300 hover:bg-[#1c1c1c09] dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <Cpu className="w-3.5 h-3.5 text-[#016a71] dark:text-teal-400" />
                              <span>Model</span>
                              <ChevronDown className="w-3 h-3" />
                            </button>

                            {modelMenuOpen && (
                              <div
                                role={window.innerWidth < 640 ? 'dialog' : 'menu'}
                                aria-modal={window.innerWidth < 640 ? true : undefined}
                                aria-label="Model seçimi"
                                className="absolute left-0 top-full mt-2 w-60 z-50 rounded-[12px] border border-[#1c1c1c12] dark:border-slate-700 bg-[#ffffff] dark:bg-slate-900 shadow-xl p-1.5 text-[12px] space-y-0.5"
                              >
                                {MODEL_OPTIONS.map((m) => (
                                  <button
                                    key={m.id}
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setConfig({ ...config, modelId: m.id })
                                      setModelMenuOpen(false)
                                    }}
                                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-[8px] text-left cursor-pointer ${
                                      config.modelId === m.id
                                        ? 'bg-[#016a71]/10 dark:bg-teal-500/15 text-[#016a71] dark:text-teal-300 font-semibold'
                                        : 'hover:bg-[#1c1c1c09] dark:hover:bg-slate-800 text-[#0b2833] dark:text-slate-200'
                                    }`}
                                  >
                                    <span>{m.name}</span>
                                    <span className="text-[10px] text-[#0c283480] dark:text-slate-400">
                                      {m.tag}
                                    </span>
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Right side: n8n Webhook & EVREN API selectors + Send */}
                        <div className="flex items-center gap-1.5">
                          <div className="inline-flex items-center rounded-[8px] bg-[#1c1c1c09] dark:bg-slate-800 p-0.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEngineChannel('n8n')
                                setInspectorTab('api')
                              }}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] text-[11px] font-medium cursor-pointer transition-colors ${
                                engineChannel === 'n8n'
                                  ? 'bg-[#ffffff] dark:bg-slate-700 text-[#016a71] dark:text-teal-300 shadow-xs'
                                  : 'text-[#0b2833bf] dark:text-slate-400'
                              }`}
                            >
                              <Webhook className="w-3 h-3" />
                              n8n Webhook
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEngineChannel('evren')
                                setInspectorTab('api')
                              }}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] text-[11px] font-medium cursor-pointer transition-colors ${
                                engineChannel === 'evren'
                                  ? 'bg-[#ffffff] dark:bg-slate-700 text-[#016a71] dark:text-teal-300 shadow-xs'
                                  : 'text-[#0b2833bf] dark:text-slate-400'
                              }`}
                            >
                              <Cpu className="w-3 h-3" />
                              EVREN API
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRunQuery()}
                            className="w-8 h-8 rounded-full bg-[#016a71] dark:bg-teal-500 text-white dark:text-slate-950 flex items-center justify-center hover:opacity-90 cursor-pointer shrink-0"
                            aria-label="Sorguyu gönder"
                          >
                            <ArrowUp className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* 3 Direct Quick Query Templates */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {QUICK_QUERY_TEMPLATES.map((tpl) => (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => handleRunQuery(tpl.query)}
                          className="text-left rounded-[12px] border border-[#1c1c1c12] dark:border-slate-800 bg-[#ffffff] dark:bg-slate-900/70 hover:border-[#016a71] dark:hover:border-teal-500 p-4 transition-all cursor-pointer flex flex-col justify-between gap-2.5 group"
                        >
                          <div className="space-y-1.5">
                            <div className="text-[13px] font-semibold text-[#0b2833] dark:text-white group-hover:text-[#016a71] dark:group-hover:text-teal-400">
                              {tpl.title}
                            </div>
                            <p className="text-[12px] text-[#0b2833bf] dark:text-slate-400 leading-relaxed">
                              {tpl.query}
                            </p>
                          </div>
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#016a71] dark:text-teal-400">
                            Sorguyu Çalıştır <ChevronRight className="w-3 h-3" />
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Subtle Footer */}
                  <div className="pt-4 text-center text-[11px] text-[#0c283480] dark:text-slate-500">
                    <button
                      type="button"
                      onClick={() => navigate('/hub/legal/terms-of-service')}
                      className="hover:underline cursor-pointer"
                    >
                      EVREN-RAG Güvenlik ve Veri Yönetimi İlkeleri
                    </button>
                  </div>
                </>
              ) : isRunning ? (
                <div className="py-8">
                  <PipelineStepper currentStage={pipelineStage} mode={mode} />
                </div>
              ) : activeResponse ? (
                <div className="space-y-6">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                          activeResponse.isDemoData
                            ? 'bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/30'
                            : 'bg-[#016a71]/10 text-[#016a71] dark:text-teal-300 border-[#016a71]/30'
                        }`}
                      >
                        {activeResponse.isDemoData
                          ? 'SİMÜLE EDİLMİŞ YANIT'
                          : 'CANLI SİSTEM YANITI'}
                      </span>
                      <span className="text-[11px] font-mono text-[#0c283480] dark:text-slate-400">
                        {activeResponse.modelUsed}
                      </span>
                    </div>
                    <h1 className="text-[20px] font-semibold text-[#0b2833] dark:text-white leading-snug">
                      {activeResponse.query}
                    </h1>
                  </div>

                  {activeResponse.error ? (
                    <div className="rounded-[12px] border border-rose-500/40 bg-rose-500/10 p-4 flex items-start gap-3">
                      <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                      <div className="space-y-2 text-[12px]">
                        <div className="font-semibold text-rose-700 dark:text-rose-300">
                          Canlı API Hatası ({activeResponse.error.code})
                        </div>
                        <p className="text-rose-800 dark:text-rose-200">
                          {activeResponse.error.message}
                        </p>
                        <div className="flex flex-wrap gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setInspectorTab('api')
                              setDesktopRightOpen(true)
                              setRightDrawerOpen(true)
                            }}
                            className="px-3 py-1.5 rounded-[8px] bg-rose-600 text-white font-medium cursor-pointer"
                          >
                            API Ayarlarını Aç
                          </button>
                          <button
                            type="button"
                            onClick={() => setMode('demo')}
                            className="px-3 py-1.5 rounded-[8px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-medium cursor-pointer"
                          >
                            Demo Moduna Dön
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="rounded-[12px] border border-[#1c1c1c12] dark:border-slate-800 bg-[#ffffff] dark:bg-[#111827] p-5 shadow-xs">
                        <MarkdownWithCitations
                          markdown={activeResponse.answerMarkdown}
                          sources={activeResponse.sources}
                          activeSourceId={selectedSource?.id ?? null}
                          onSelectCitation={handleSelectCitationOrSource}
                        />
                      </div>

                      <SourceCards
                        sourceIds={activeResponse.sourceIds}
                        sources={activeResponse.sources}
                        activeSourceId={selectedSource?.id ?? null}
                        onSelectSource={handleSelectCitationOrSource}
                      />
                    </>
                  )}

                  {/* Follow-up Query */}
                  <div className="rounded-[12px] border border-[#1c1c1c12] dark:border-slate-800 bg-[#ffffff] dark:bg-[#111827] p-2.5 flex items-center gap-2">
                    <input
                      type="text"
                      value={queryInput}
                      onChange={(e) => setQueryInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          handleRunQuery()
                        }
                      }}
                      placeholder="Yeni bir teknik takip sorgusu yazın..."
                      className="flex-1 bg-transparent text-[13px] text-[#0b2833] dark:text-slate-100 placeholder:text-[#0c283480] focus:outline-none px-1.5"
                    />
                    <button
                      type="button"
                      onClick={() => handleRunQuery()}
                      disabled={!queryInput.trim()}
                      className="w-8 h-8 rounded-full bg-[#016a71] dark:bg-teal-500 disabled:opacity-40 text-white dark:text-slate-950 flex items-center justify-center cursor-pointer shrink-0"
                      aria-label="Sorguyu gönder"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : null}
            </main>
          )}
        </div>
      </div>

      {/* Desktop Right Inspector Panel */}
      {desktopRightOpen && (
        <div className="hidden xl:block w-[390px] shrink-0 h-full">
          <RightInspectorPanel
            activeTab={inspectorTab}
            onTabChange={setInspectorTab}
            selectedSource={selectedSource}
            activeResponse={activeResponse}
            lastRequest={lastRequest}
            mode={mode}
            onModeChange={setMode}
            liveEndpoint={liveEndpoint}
            onLiveEndpointChange={setLiveEndpoint}
            authContext={authContext}
          />
        </div>
      )}

      {/* Mobile/Tablet Right Slide-over Drawer */}
      {rightDrawerOpen && (
        <div className="fixed inset-0 z-50 xl:hidden flex justify-end">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setRightDrawerOpen(false)}
          />
          <div className="relative z-50 w-[390px] max-w-[92vw] h-full">
            <RightInspectorPanel
              activeTab={inspectorTab}
              onTabChange={setInspectorTab}
              selectedSource={selectedSource}
              activeResponse={activeResponse}
              lastRequest={lastRequest}
              mode={mode}
              onModeChange={setMode}
              liveEndpoint={liveEndpoint}
              onLiveEndpointChange={setLiveEndpoint}
              authContext={authContext}
              onCloseMobile={() => setRightDrawerOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Modals */}
      <DocumentLibraryModal
        isOpen={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        documents={DEMO_DOCUMENTS}
        mode={mode}
        apiKey={liveEndpoint.apiKey}
        accessFilter={accessFilter}
      />

      <RetrievalConfigModal
        isOpen={configOpen}
        onClose={() => setConfigOpen(false)}
        config={config}
        onChangeConfig={setConfig}
        accessFilter={accessFilter}
        onToggleAccess={toggleAccessLevel}
      />
    </div>
  )
}

export default App
