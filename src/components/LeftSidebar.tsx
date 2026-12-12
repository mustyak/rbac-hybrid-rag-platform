import {
  BookOpen,
  History,
  Moon,
  Plug,
  Plus,
  SlidersHorizontal,
  Sun,
  UserCheck,
  X,
  Zap,
} from 'lucide-react'
import type { QueryHistoryItem, SystemMode } from '../types/rag'
import { EvrenLogo } from './EvrenLogo'

export type AppRoute =
  | '/'
  | '/automations'
  | '/plugins'
  | '/hub/legal/terms-of-service'

interface Props {
  currentRoute: AppRoute
  onNavigate: (route: AppRoute) => void
  onNewQuery: () => void
  onOpenLibrary: () => void
  onOpenConfig: () => void
  history: QueryHistoryItem[]
  activeHistoryId: string | null
  onSelectHistory: (item: QueryHistoryItem) => void
  theme: 'dark' | 'light'
  onToggleTheme: () => void
  mode: SystemMode
  onCloseMobile?: () => void
}

export function LeftSidebar({
  currentRoute,
  onNavigate,
  onNewQuery,
  onOpenLibrary,
  onOpenConfig,
  history,
  activeHistoryId,
  onSelectHistory,
  theme,
  onToggleTheme,
  onCloseMobile,
}: Props) {
  return (
    <aside className="h-full flex flex-col bg-[#fbfbfb] dark:bg-[#0F172A] border-r border-[#1c1c1c12] dark:border-slate-800 select-none text-[#0b2833] dark:text-slate-100">
      {/* Top Brand Bar */}
      <div className="px-4 py-3.5 flex items-center justify-between border-b border-[#1c1c1c12] dark:border-slate-800">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="flex items-center gap-2.5 cursor-pointer text-left min-w-0"
        >
          <EvrenLogo size={24} />
          <div className="min-w-0">
            <div className="text-[15px] font-bold tracking-tight text-[#0b2833] dark:text-white leading-tight">
              EVREN-RAG
            </div>
            <div className="text-[10px] text-[#0c283480] dark:text-slate-400 truncate">
              Savunma Sanayii Bilgi Erişim Sistemi
            </div>
          </div>
        </button>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-[6px] text-[#0c283480] dark:text-slate-400 hover:bg-[#1c1c1c09] dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Menüyü kapat"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* 4 Core Navigation Sections */}
      <nav className="p-3 space-y-1" aria-label="Ana Navigasyon">
        <button
          type="button"
          onClick={() => {
            onNavigate('/')
            onNewQuery()
          }}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-[8px] text-[13px] font-semibold transition-colors cursor-pointer ${
            currentRoute === '/'
              ? 'bg-[#016a71] dark:bg-teal-500 text-white dark:text-slate-950 shadow-xs'
              : 'bg-[#1c1c1c09] dark:bg-slate-800 text-[#0b2833] dark:text-white hover:bg-[#1c1c1c12] dark:hover:bg-slate-700'
          }`}
        >
          <Plus className="w-4 h-4 shrink-0" />
          Yeni Sorgu
        </button>

        <button
          type="button"
          onClick={onOpenLibrary}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[8px] text-[13px] font-medium text-[#0b2833bf] dark:text-slate-300 hover:bg-[#1c1c1c09] dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
        >
          <BookOpen className="w-4 h-4 text-[#016a71] dark:text-teal-400 shrink-0" />
          Doküman Kütüphanesi
        </button>

        <button
          type="button"
          onClick={() => onNavigate('/automations')}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-[8px] text-[13px] font-medium transition-colors cursor-pointer ${
            currentRoute === '/automations'
              ? 'bg-[#1c1c1c12] dark:bg-teal-500/15 text-[#0b2833] dark:text-teal-300'
              : 'text-[#0b2833bf] dark:text-slate-300 hover:bg-[#1c1c1c09] dark:hover:bg-slate-800/70'
          }`}
        >
          <Zap className="w-4 h-4 text-[#016a71] dark:text-teal-400 shrink-0" />
          Otomasyon Akışları
        </button>

        <button
          type="button"
          onClick={() => onNavigate('/plugins')}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-[8px] text-[13px] font-medium transition-colors cursor-pointer ${
            currentRoute === '/plugins'
              ? 'bg-[#1c1c1c12] dark:bg-teal-500/15 text-[#0b2833] dark:text-teal-300'
              : 'text-[#0b2833bf] dark:text-slate-300 hover:bg-[#1c1c1c09] dark:hover:bg-slate-800/70'
          }`}
        >
          <Plug className="w-4 h-4 text-[#016a71] dark:text-teal-400 shrink-0" />
          Bağlantılar (Entegrasyonlar)
        </button>
      </nav>

      {/* Query History */}
      <div className="flex-1 overflow-y-auto px-3 py-2 border-t border-[#1c1c1c12] dark:border-slate-800 space-y-2">
        <div className="flex items-center justify-between px-1 pt-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0c283480] dark:text-slate-400 flex items-center gap-1.5">
            <History className="w-3.5 h-3.5" />
            Geçmiş Oturumlar
          </span>
          <button
            type="button"
            onClick={onOpenConfig}
            className="p-1 rounded-[6px] text-[#0c283480] dark:text-slate-400 hover:bg-[#1c1c1c09] dark:hover:bg-slate-800 cursor-pointer"
            title="Model & Retrieval Yapılandırması"
            aria-label="Model ve Retrieval Ayarları"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="space-y-1">
          {history.map((item) => {
            const active = activeHistoryId === item.id && currentRoute === '/'
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigate('/')
                  onSelectHistory(item)
                }}
                className={`w-full text-left px-2.5 py-2 rounded-[8px] text-[12px] transition-colors cursor-pointer truncate ${
                  active
                    ? 'bg-[#ffffff] dark:bg-slate-800 text-[#0b2833] dark:text-white border border-[#1c1c1c12] dark:border-slate-700 font-medium'
                    : 'text-[#0b2833bf] dark:text-slate-400 hover:bg-[#1c1c1c09] dark:hover:bg-slate-800/60'
                }`}
                title={item.title}
              >
                {item.title}
              </button>
            )
          })}
        </div>
      </div>

      {/* Bottom Researcher Profile & Theme Toggle */}
      <div className="px-3 py-3 border-t border-[#1c1c1c12] dark:border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-full bg-[#016a71]/10 dark:bg-teal-500/15 flex items-center justify-center text-[#016a71] dark:text-teal-400 shrink-0">
            <UserCheck className="w-3.5 h-3.5" />
          </span>
          <div className="min-w-0">
            <div className="text-[12px] font-semibold text-[#0b2833] dark:text-slate-100 truncate">
              Demo Operator
            </div>
            <div className="text-[10px] font-mono text-[#0c283480] dark:text-slate-400 truncate">
              Enterprise RBAC
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[8px] border border-[#1c1c1c12] dark:border-slate-700 bg-[#ffffff] dark:bg-slate-900 hover:bg-[#1c1c1c09] dark:hover:bg-slate-800 text-[11px] font-medium text-[#0b2833] dark:text-slate-200 cursor-pointer shrink-0"
          title={theme === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç'}
          aria-label="Tema Değiştir"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-3.5 h-3.5 text-amber-400" />
              <span>Açık</span>
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5 text-[#0b2833]" />
              <span>Koyu</span>
            </>
          )}
        </button>
      </div>
    </aside>
  )
}
