import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  Cpu,
  Database,
  FileSearch,
  FolderArchive,
  Play,
  ScanText,
  Scale,
  Webhook,
} from 'lucide-react'
import { useState } from 'react'
import type { AppRoute } from './LeftSidebar'

interface Props {
  route: Exclude<AppRoute, '/'>
  onBack: () => void
  onRunPreset?: (query: string) => void
  apiKey?: string
}

const DATA_SOURCE_COMPONENTS = [
  {
    name: 'EVREN Çıkarım API',
    desc: 'Yerel/Kurumsal LLM ve Embedding Motoru',
    status: 'Bağlı',
    icon: Cpu,
  },
  {
    name: 'n8n İş Akışı (Webhook)',
    desc: 'Sorgu Orkestrasyonu ve Veri Hattı',
    status: 'Bağlı',
    icon: Webhook,
  },
  {
    name: 'Yerel Doküman Deposu (.md / .pdf)',
    desc: 'MarkItDown İndekslenmiş Teknik Arşiv',
    status: 'Aktif',
    icon: FolderArchive,
  },
  {
    name: 'Tesseract OCR + Post-OCR Doğrulama',
    desc: 'Taranmış Teknik Çizim ve Tablo Okuyucu',
    status: 'Aktif',
    icon: ScanText,
  },
  {
    name: 'Vektör İndeks & Hibrit Arama (BM25 + Semantic)',
    desc: 'Kaynak Atıflı Parça Getirme',
    status: 'Aktif',
    icon: Database,
  },
  {
    name: 'Kaynak & Metrik İzleyici',
    desc: 'Yanıt Süresi, Bağlam Skoru ve Atıf Doğrulama Paneli',
    status: 'Aktif',
    icon: Activity,
  },
]

const AUTOMATION_FLOWS = [
  {
    title: 'Teknik Şartname OCR & İndeksleme Hattı',
    trigger: 'n8n Webhook · POST /webhook/ocr-ingest',
    desc: 'Taranmış PDF teknik çizimlerini Tesseract OCR + Post-OCR doğrulamadan geçirip MarkItDown ile vektör indeksine aktarır.',
    status: 'Aktif',
  },
  {
    title: 'EVREN-RAG Hibrit Sorgu Orkestrasyonu',
    trigger: 'n8n Webhook · POST /webhook/evren-rag',
    desc: 'BM25 + Semantic aramayı çalıştırır, Cross-Encoder ile yeniden sıralar ve kaynak atıflı JSON yanıtı döndürür.',
    status: 'Bağlı',
  },
  {
    title: 'Erişim Seviyesi (RBAC) Denetim Tetikleyicisi',
    trigger: 'Zamanlanmış Kontrol · Her 6 saatte bir',
    desc: 'Doküman kütüphanesindeki Genel, Kurum İçi ve Kısıtlı etiketlerinin indeks tutarlılığını doğrular.',
    status: 'Aktif',
  },
]

export function SecondaryPages({ route, onBack, onRunPreset, apiKey = '' }: Props) {
  const [auditResult, setAuditResult] = useState<string | null>(null)
  const [auditRunning, setAuditRunning] = useState(false)

  const handleRunRbacAudit = async () => {
    setAuditRunning(true)
    try {
      const res = await fetch('/webhook/rbac-audit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(apiKey.trim() ? { Authorization: `Bearer ${apiKey.trim()}` } : {}),
        },
        body: JSON.stringify({ trigger: 'ui_automation_card' }),
      })
      const data = await res.json()
      setAuditResult(
        `Durum: ${data.status} | Doküman: ${data.total_documents} | Parça: ${data.total_chunks} | Sorun: ${data.issue_count ?? 0}`,
      )
    } catch (e: any) {
      setAuditResult('Denetim hatası: ' + (e?.message || 'Bağlantı hatası'))
    } finally {
      setAuditRunning(false)
    }
  }

  if (route === '/plugins') {
    return (
      <main className="max-w-[1040px] mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-[24px] font-semibold text-[#0b2833] dark:text-white tracking-tight">
              Veri Kaynakları ve RAG Bağlantıları
            </h1>
            <p className="text-[13px] text-[#0b2833bf] dark:text-slate-400">
              EVREN-RAG savunma sanayii bilgi erişim mimarisinde yer alan 6 temel teknik bileşen ve bağlantı durumları.
            </p>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-[#1c1c1c12] dark:border-slate-800 bg-[#ffffff] dark:bg-slate-900 text-[12px] font-medium text-[#0b2833] dark:text-slate-200 hover:bg-[#1c1c1c09] dark:hover:bg-slate-800 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Sorgu Ekranına Dön
          </button>
        </div>

        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {DATA_SOURCE_COMPONENTS.map((item) => {
            const Icon = item.icon
            const isConnected = item.status === 'Bağlı'
            return (
              <div
                key={item.name}
                className="rounded-[12px] border border-[#1c1c1c12] dark:border-slate-800 bg-[#ffffff] dark:bg-slate-900/80 p-5 flex flex-col justify-between gap-4 shadow-xs"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="p-2 rounded-[8px] bg-[#016a71]/10 dark:bg-teal-500/15 text-[#016a71] dark:text-teal-400">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium border ${
                        isConnected
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                          : 'bg-[#016a71]/10 text-[#016a71] dark:text-teal-300 border-[#016a71]/30'
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      {item.status}
                    </span>
                  </div>
                  <h2 className="text-[15px] font-semibold text-[#0b2833] dark:text-white leading-snug">
                    {item.name}
                  </h2>
                  <p className="text-[12px] text-[#0b2833bf] dark:text-slate-400 leading-relaxed">
                    {item.desc}
                  </p>
                </div>

                <div className="pt-2 border-t border-[#1c1c1c12] dark:border-slate-800 flex items-center justify-between text-[11px] text-[#0c283480] dark:text-slate-400">
                  <span>Kurumsal RAG Bileşeni</span>
                  <button
                    type="button"
                    onClick={onBack}
                    className="text-[#016a71] dark:text-teal-400 font-medium hover:underline cursor-pointer"
                  >
                    Kullan
                  </button>
                </div>
              </div>
            )
          })}
        </section>
      </main>
    )
  }

  if (route === '/automations') {
    return (
      <main className="max-w-[960px] mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-[24px] font-semibold text-[#0b2833] dark:text-white tracking-tight">
              Otomasyon Akışları
            </h1>
            <p className="text-[13px] text-[#0b2833bf] dark:text-slate-400">
              n8n Webhook orkestrasyonu ve Tesseract OCR + Post-OCR doğrulama hattı tetikleyicileri.
            </p>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-[#1c1c1c12] dark:border-slate-800 bg-[#ffffff] dark:bg-slate-900 text-[12px] font-medium text-[#0b2833] dark:text-slate-200 hover:bg-[#1c1c1c09] dark:hover:bg-slate-800 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Sorgu Ekranına Dön
          </button>
        </div>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {AUTOMATION_FLOWS.map((flow) => (
            <div
              key={flow.title}
              className="rounded-[12px] border border-[#1c1c1c12] dark:border-slate-800 bg-[#ffffff] dark:bg-slate-900/80 p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Webhook className="w-4 h-4 text-[#016a71] dark:text-teal-400" />
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#016a71]/10 dark:bg-teal-500/15 text-[#016a71] dark:text-teal-300">
                    {flow.status}
                  </span>
                </div>
                <h2 className="text-[14px] font-semibold text-[#0b2833] dark:text-white">
                  {flow.title}
                </h2>
                <p className="text-[12px] text-[#0b2833bf] dark:text-slate-400 leading-relaxed">
                  {flow.desc}
                </p>
              </div>
              <div className="pt-2 border-t border-[#1c1c1c12] dark:border-slate-800 space-y-2">
                <div className="text-[10px] font-mono text-[#0c283480] dark:text-slate-400 truncate">
                  {flow.trigger}
                </div>
                <button
                  type="button"
                  disabled={flow.title.includes('RBAC') && auditRunning}
                  onClick={() => {
                    if (flow.title.includes('RBAC')) {
                      handleRunRbacAudit()
                    } else if (onRunPreset) {
                      onRunPreset(
                        'OCR ile aktarılan teknik çizim ve tablolardaki sayısal eşik değerlerini kaynak göstererek listele.',
                      )
                    } else {
                      onBack()
                    }
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-[8px] bg-[#016a71] dark:bg-teal-500 text-white dark:text-slate-950 text-[12px] font-medium hover:opacity-90 cursor-pointer disabled:opacity-50"
                >
                  <Play className="w-3 h-3" />
                  {flow.title.includes('RBAC') && auditRunning
                    ? 'Denetleniyor...'
                    : 'Örnek Akışı Çalıştır'}
                </button>
                {flow.title.includes('RBAC') && auditResult && (
                  <div className="text-[11px] font-mono text-[#016a71] dark:text-teal-300 pt-1">
                    {auditResult}
                  </div>
                )}
              </div>
            </div>
          ))}
        </section>
      </main>
    )
  }

  // /hub/legal/terms-of-service -> EVREN-RAG Güvenlik ve Veri İzolasyonu Politikası
  return (
    <main className="max-w-[900px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#016a71] dark:text-teal-400 hover:underline cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Sorgu Ekranına Dön
      </button>

      <div className="flex items-center gap-2.5">
        <Scale className="w-6 h-6 text-[#016a71] dark:text-teal-400" />
        <div>
          <h1 className="text-[22px] font-semibold text-[#0b2833] dark:text-white">
            EVREN-RAG Güvenlik ve Veri Yönetimi İlkeleri
          </h1>
          <p className="text-[12px] text-[#0c283480] dark:text-slate-400">
            Savunma Sanayii Bilgi Erişim Sistemi · Kaynak İzlenebilirliği ve Yetkilendirme
          </p>
        </div>
      </div>

      <div className="rounded-[12px] border border-[#1c1c1c12] dark:border-slate-800 bg-[#ffffff] dark:bg-slate-900/80 p-5 space-y-3 text-[13px] leading-relaxed text-[#0b2833bf] dark:text-slate-300">
        <p className="flex items-start gap-2">
          <FileSearch className="w-4 h-4 text-[#016a71] dark:text-teal-400 shrink-0 mt-0.5" />
          <span>
            <strong>Kaynak İzlenebilirliği:</strong> Üretilen her teknik yanıt, parça kimliği (Chunk ID), sayfa numarası ve bölüm bilgisiyle doğrulanabilir kaynak kartlarına bağlanır.
          </span>
        </p>
        <p>
          <strong>Skorlama Şeffaflığı:</strong> Similarity score değerleri ham vektör uzayı yakınlığıdır; güven veya doğruluk yüzdesi olarak sunulmaz. Ölçülemeyen değerlendirme metrikleri açıkça &ldquo;Ölçülmedi&rdquo; olarak gösterilir.
        </p>
        <p>
          <strong>Yetkilendirme (RBAC):</strong> Erişim seviyesi filtreleri (<code className="font-mono">Genel</code>, <code className="font-mono">Kurum İçi</code>, <code className="font-mono">Kısıtlı</code>), canlı API bağlantısında sunucu taraflı yetkilendirme bağlamıyla (<code className="font-mono">authContext</code>) birlikte iletilir.
        </p>
      </div>

      <footer className="pt-4 border-t border-[#1c1c1c12] dark:border-slate-800 text-[12px] text-[#0c283480] dark:text-slate-400 flex items-center justify-between">
        <span>EVREN-RAG · Enterprise Document Intelligence System</span>
        <span>Enterprise RBAC Edition</span>
      </footer>
    </main>
  )
}
