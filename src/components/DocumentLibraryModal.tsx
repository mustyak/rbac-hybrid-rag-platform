import { BookOpen, FileText, Search, ShieldAlert, Upload, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { AccessLevel, DocumentItem, SystemMode } from '../types/rag'

interface Props {
  isOpen: boolean
  onClose: () => void
  documents: DocumentItem[]
  mode: SystemMode
  accessFilter: AccessLevel[]
  apiKey: string
}

const ACCESS_LABELS: Record<AccessLevel, string> = {
  public: 'Genel',
  internal: 'Kurum İçi',
  restricted: 'Kısıtlı',
}

export function DocumentLibraryModal({
  isOpen,
  onClose,
  documents,
  mode,
  accessFilter,
  apiKey,
}: Props) {
  const [search, setSearch] = useState('')
  const [selectedLevel, setSelectedLevel] = useState<AccessLevel | 'all'>('all')
  const [liveDocs, setLiveDocs] = useState<DocumentItem[] | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadMsg, setUploadMsg] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const mapLevel = (lvl: string): AccessLevel => {
    if (lvl === 'Kısıtlı') return 'restricted'
    if (lvl === 'Kurum İçi') return 'internal'
    return 'public'
  }

  const authHeaders = (): Record<string, string> => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (apiKey.trim()) headers['Authorization'] = `Bearer ${apiKey.trim()}`
    return headers
  }

  const fetchLiveDocs = async () => {
    try {
      const res = await fetch('/webhook/ocr-ingest', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ action: 'list' }),
      })
      if (!res.ok) return
      const data = await res.json()
      if (Array.isArray(data.documents)) {
        setLiveDocs(
          data.documents.map((d: any) => ({
            id: d.doc_id,
            title: d.doc_id,
            category: d.kaynak_tipi || 'Teknik Doküman',
            pages: 1,
            chunks: d.chunk_count ?? 1,
            accessLevel: mapLevel(d.erisim_seviyesi),
            updatedAt: (d.updated_at || '').slice(0, 10),
            isSyntheticDemo: false,
            summary: `OCR Güven Skoru: %${d.ocr_guven_skoru ?? 100} · Parça: ${d.chunk_count ?? 0}`,
          })),
        )
      }
    } catch {
      // keep fallback docs if offline
    }
  }

  useEffect(() => {
    if (isOpen && mode === 'live') {
      fetchLiveDocs()
    }
  }, [isOpen, mode, apiKey])

  const handleUpload = async (file: File) => {
    setUploading(true)
    setUploadMsg('Yükleniyor ve OCR/MarkItDown ile indeksleniyor...')
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result).split(',')[1] || '')
        reader.onerror = reject
        reader.readAsDataURL(file)
      })
      const levelLabel =
        selectedLevel === 'restricted'
          ? 'Kısıtlı'
          : selectedLevel === 'public'
            ? 'Genel'
            : 'Kurum İçi'
      const res = await fetch('/webhook/ocr-ingest', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          action: 'ingest',
          filename: file.name,
          erisim_seviyesi: levelLabel,
          content_base64: base64,
        }),
      })
      const data = await res.json()
      if (!res.ok || data.error) {
        setUploadMsg('Hata: ' + (data.message || data.error || res.statusText))
      } else {
        setUploadMsg(`Eklendi: ${data.doc_id} (${data.chunks_added ?? 0} parça)`)
        await fetchLiveDocs()
      }
    } catch (e: any) {
      setUploadMsg('Yükleme hatası: ' + (e?.message || 'Bilinmeyen hata'))
    } finally {
      setUploading(false)
    }
  }

  if (!isOpen) return null

  const activeDocs = mode === 'live' && liveDocs ? liveDocs : documents
  const filtered = activeDocs.filter((doc) => {
    const matchesSearch =
      doc.title.toLowerCase().includes(search.toLowerCase()) ||
      doc.category.toLowerCase().includes(search.toLowerCase()) ||
      doc.summary.toLowerCase().includes(search.toLowerCase())
    const matchesLevel =
      selectedLevel === 'all' || doc.accessLevel === selectedLevel
    return matchesSearch && matchesLevel
  })

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Doküman Kütüphanesi"
    >
      <div className="w-full max-w-3xl max-h-[85vh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-teal-500" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Kurumsal Doküman Kütüphanesi
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {mode === 'demo'
                  ? 'Demo Modu: Yalnızca sentetik, sınıflandırılmamış örnek dokümanlar listelenir.'
                  : 'Canlı Mod: Yetki seviyenize göre indekslenen dokümanlar.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Security Notice */}
        <div className="px-5 py-2.5 bg-amber-500/10 border-b border-amber-500/20 flex items-center gap-2 text-xs text-amber-800 dark:text-amber-200">
          <ShieldAlert className="w-4 h-4 shrink-0 text-amber-500" />
          <span>
            Güvenlik Politikası: Demo modunda gerçek sınıflandırılmış kurumsal veri kullanılmaz. Aktif sorgu filtresi:{' '}
            <strong className="font-mono">
              {accessFilter.map((l) => ACCESS_LABELS[l]).join(', ')}
            </strong>
          </span>
        </div>

        {/* Search & Filter */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Doküman adı, kategori veya özet ara..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-500"
            />
          </div>
          <div className="flex items-center gap-1.5">
            {(['all', 'public', 'internal', 'restricted'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setSelectedLevel(lvl)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  selectedLevel === lvl
                    ? 'bg-teal-500 text-slate-950'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {lvl === 'all' ? 'Tümü' : ACCESS_LABELS[lvl]}
              </button>
            ))}
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              accept=".pdf,.docx,.xlsx,.txt,.md,.png,.jpg,.jpeg"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) handleUpload(f)
              }}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-teal-600 text-white hover:opacity-90 cursor-pointer disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5" />
              {uploading ? 'İşleniyor...' : 'Yükle'}
            </button>
          </div>
        </div>
        {uploadMsg && (
          <div className="px-5 py-2 text-xs text-teal-700 dark:text-teal-300 bg-teal-500/10 border-b border-teal-500/20">
            {uploadMsg}
          </div>
        )}

        {/* Document list */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {filtered.map((doc) => {
            const isAllowed = accessFilter.includes(doc.accessLevel)
            return (
              <div
                key={doc.id}
                className={`rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isAllowed
                    ? 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50'
                    : 'border-slate-200/60 dark:border-slate-800/60 bg-slate-100/50 dark:bg-slate-950/20 opacity-60'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="p-2 rounded-lg bg-teal-500/10 text-teal-600 dark:text-teal-400 shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {doc.title}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {doc.category}
                      </span>
                      {doc.isSyntheticDemo && (
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-300 border border-amber-500/20">
                          SENTETİK
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {doc.summary}
                    </p>
                  </div>
                </div>

                <div className="flex sm:flex-col items-end justify-between gap-1 shrink-0 text-[11px]">
                  <span className="font-mono text-slate-600 dark:text-slate-300">
                    {doc.pages} sayfa · {doc.chunks} chunk
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full font-medium ${
                      isAllowed
                        ? 'bg-teal-500/15 text-teal-700 dark:text-teal-300'
                        : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {ACCESS_LABELS[doc.accessLevel]} {!isAllowed && '(Filtreli)'}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
