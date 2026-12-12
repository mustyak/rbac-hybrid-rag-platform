import type {
  DocumentItem,
  QueryHistoryItem,
  RagQueryResponse,
  RagSource,
  RetrievalConfig,
} from '../types/rag'

export const DEFAULT_RETRIEVAL_CONFIG: RetrievalConfig = {
  modelId: 'evren-llm-70b-tr',
  topK: 6,
  rerankerModel: 'bge-reranker-v2-m3',
  hybridAlpha: 0.65,
  chunkSize: 512,
  timeoutMs: 15000,
}

export const MODEL_OPTIONS = [
  { id: 'evren-llm-70b-tr', name: 'EVREN-LLM-70B', tag: 'Kurumsal / On-Prem' },
  { id: 'evren-llm-8b-fast', name: 'EVREN-LLM-8B', tag: 'Düşük Gecikme' },
  { id: 'gpt-4o-enterprise', name: 'GPT-4o (Azure Private)', tag: 'Harici API' },
  { id: 'claude-3-5-sonnet', name: 'Claude 3.5 Sonnet', tag: 'Harici API' },
]

export const DEMO_DOCUMENTS: DocumentItem[] = [
  {
    id: 'doc-k8s-storage',
    title: 'K8s-Depolama-Mimari-v4.2.pdf',
    category: 'Altyapı & Kubernetes',
    pages: 48,
    chunks: 312,
    accessLevel: 'internal',
    updatedAt: '2026-11-18',
    isSyntheticDemo: true,
    summary: 'Sentetik demo dokümanı: Ceph RBD, StatefulSet IOPS sınırları ve dinamik PVC genişletme rehberi.',
  },
  {
    id: 'doc-api-mtls',
    title: 'EVREN-API-Gateway-Guvenlik-v2.8.pdf',
    category: 'Güvenlik & Ağ',
    pages: 34,
    chunks: 218,
    accessLevel: 'internal',
    updatedAt: '2026-11-29',
    isSyntheticDemo: true,
    summary: 'Sentetik demo dokümanı: mTLS sertifika rotasyonu, OIDC token doğrulama ve RBAC politika motoru.',
  },
  {
    id: 'doc-rag-pipeline',
    title: 'Kurumsal-RAG-Boru-Hatti-Tasarimi.pdf',
    category: 'Yapay Zeka & Arama',
    pages: 56,
    chunks: 404,
    accessLevel: 'public',
    updatedAt: '2026-12-02',
    isSyntheticDemo: true,
    summary: 'Sentetik demo dokümanı: Hibrit BM25 + HNSW vektör arama, RRF birleştirme ve Cross-Encoder reranking.',
  },
  {
    id: 'doc-ops-runbook',
    title: 'Veri-Merkezi-Felaket-Kurtarma-Runbook.pdf',
    category: 'Operasyon & SRE',
    pages: 29,
    chunks: 164,
    accessLevel: 'restricted',
    updatedAt: '2026-10-14',
    isSyntheticDemo: true,
    summary: 'Sentetik demo dokümanı (Kısıtlı seviye simülasyonu): Bölgesel replikasyon ve RTO/RPO prosedürleri.',
  },
]

const demoSourcesQ1: Record<string, RagSource> = {
  src_q1_1: {
    id: 'src_q1_1',
    citationIndex: 1,
    documentName: 'K8s-Depolama-Mimari-v4.2.pdf',
    documentId: 'doc-k8s-storage',
    page: 14,
    section: 'Bölüm 4.2 · Ceph RBD IOPS Darboğazları',
    chunkId: 'chk_k8s_042_014_a',
    retrievalRank: 1,
    similarityScore: 0.894,
    rerankerScore: 0.942,
    accessLevel: 'internal',
    isSyntheticDemo: true,
    snippet:
      'StatefulSet iş yüklerinde tekil RBD imajları varsayılan olarak 4 MB stripe unit ile eşlenir; yüksek rastgele yazma (4K randwrite) altında OSD kuyruk derinliği 32’yi aştığında gecikme üstel olarak artar.',
    pdfPageContext: {
      totalPages: 48,
      beforeText:
        '4.1 Depolama Sınıfı (StorageClass) Parametreleri\nKurumsal kümelerde Rook-Ceph CSI sürücüsü üzerinden dinamik provizyonlama yapılırken imageFeatures: layering parametresi etkinleştirilmelidir.',
      highlightedText:
        'StatefulSet iş yüklerinde tekil RBD imajları varsayılan olarak 4 MB stripe unit ile eşlenir; yüksek rastgele yazma (4K randwrite) altında OSD kuyruk derinliği 32’yi aştığında gecikme üstel olarak artar. Bu darboğazı gidermek için NVMe havuzlarında `rbd_qos_iops_limit` yerine I/O scheduler olarak `none` ve `queue-depth=64` önerilir.',
      afterText:
        '4.3 Çoklu PVC Dağıtımı\nTek bir büyük PVC yerine shard başına ayrılmış PVC kullanımı, PG (Placement Group) dağılımını iyileştirir.',
    },
  },
  src_q1_2: {
    id: 'src_q1_2',
    citationIndex: 2,
    documentName: 'K8s-Depolama-Mimari-v4.2.pdf',
    documentId: 'doc-k8s-storage',
    page: 19,
    section: 'Bölüm 5.1 · Çevrimiçi PVC Yeniden Boyutlandırma',
    chunkId: 'chk_k8s_051_019_b',
    retrievalRank: 2,
    similarityScore: 0.861,
    rerankerScore: 0.915,
    accessLevel: 'internal',
    isSyntheticDemo: true,
    snippet:
      'StorageClass üzerinde `allowVolumeExpansion: true` tanımlıysa, StatefulSet PVC kapasitesi pod yeniden başlatılmadan `kubectl patch pvc` ile artırılabilir; ancak StatefulSet spec şablonu immutable olduğu için orphan silme gerekir.',
    pdfPageContext: {
      totalPages: 48,
      beforeText:
        '5. Kapasite Yönetimi ve Genişletme\nÜretim veritabanlarında disk doluluk oranı %78 eşiğine ulaştığında otomatik uyarı tetiklenir.',
      highlightedText:
        'StorageClass üzerinde `allowVolumeExpansion: true` tanımlıysa, StatefulSet PVC kapasitesi pod yeniden başlatılmadan `kubectl patch pvc` ile artırılabilir; ancak StatefulSet spec şablonu immutable olduğu için `kubectl delete sts --cascade=orphan` ile şablon senkronizasyonu sağlanmalıdır.',
      afterText:
        'Dosya sistemi genişletmesi (ext4/xfs resize2fs) kubelet tarafından VolumeExpand aşamasında otomatik tamamlanır.',
    },
  },
  src_q1_3: {
    id: 'src_q1_3',
    citationIndex: 3,
    documentName: 'Veri-Merkezi-Felaket-Kurtarma-Runbook.pdf',
    documentId: 'doc-ops-runbook',
    page: 11,
    section: 'Bölüm 2.4 · Depolama Anlık Görüntü (Snapshot) Güvenliği',
    chunkId: 'chk_ops_024_011_c',
    retrievalRank: 4,
    similarityScore: 0.772,
    rerankerScore: 0.848,
    accessLevel: 'restricted',
    isSyntheticDemo: true,
    snippet:
      'PVC genişletme işlemi öncesinde VolumeSnapshot CRD üzerinden tutarlılık anlık görüntüsü alınmalı ve WAL (Write-Ahead Log) tamponları diske yazdırılmalıdır (fsfreeze).',
    pdfPageContext: {
      totalPages: 29,
      beforeText:
        '2.3 Planlı Bakım Kontrolleri\nHerhangi bir blok depolama değişikliğinden önce yedekleme zinciri doğrulanmalıdır.',
      highlightedText:
        'PVC genişletme işlemi öncesinde VolumeSnapshot CRD üzerinden tutarlılık anlık görüntüsü alınmalı ve WAL (Write-Ahead Log) tamponları diske yazdırılmalıdır (fsfreeze). İşlem sonrası checksum doğrulaması zorunludur.',
      afterText:
        'Anlık görüntüler en az 72 saat boyunca ikincil bölgede saklanır.',
    },
  },
}

const demoSourcesQ2: Record<string, RagSource> = {
  src_q2_1: {
    id: 'src_q2_1',
    citationIndex: 1,
    documentName: 'EVREN-API-Gateway-Guvenlik-v2.8.pdf',
    documentId: 'doc-api-mtls',
    page: 8,
    section: 'Bölüm 2.1 · mTLS Sertifika Rotasyon Mimarisi',
    chunkId: 'chk_sec_021_008_a',
    retrievalRank: 1,
    similarityScore: 0.908,
    rerankerScore: 0.956,
    accessLevel: 'internal',
    isSyntheticDemo: true,
    snippet:
      'EVREN API Gateway üzerinde mTLS sertifikaları cert-manager ve HashiCorp Vault PKI motoru aracılığıyla her 24 saatte bir sıfır kesintiyle (hot-reload) yenilenir; eski CA zinciri 6 saatlik örtüşme penceresinde geçerli kalır.',
    pdfPageContext: {
      totalPages: 34,
      beforeText:
        '2. Taşıma Katmanı Güvenliği\nTüm servisler arası (East-West) ve dış istemci (North-South) kurumsal bağlantılar TLS 1.3 zorunluluğuna tabidir.',
      highlightedText:
        'EVREN API Gateway üzerinde mTLS sertifikaları cert-manager ve HashiCorp Vault PKI motoru aracılığıyla her 24 saatte bir sıfır kesintiyle (hot-reload) yenilenir; eski CA zinciri 6 saatlik örtüşme penceresinde geçerli kalır.',
      afterText:
        'OCSP stapling yanıtları Envoy SDS (Secret Discovery Service) üzerinden bellekte önbelleklenir.',
    },
  },
  src_q2_2: {
    id: 'src_q2_2',
    citationIndex: 2,
    documentName: 'EVREN-API-Gateway-Guvenlik-v2.8.pdf',
    documentId: 'doc-api-mtls',
    page: 16,
    section: 'Bölüm 3.4 · OIDC Claim ve RBAC Erişim Filtreleme',
    chunkId: 'chk_sec_034_016_b',
    retrievalRank: 2,
    similarityScore: 0.875,
    rerankerScore: 0.928,
    accessLevel: 'internal',
    isSyntheticDemo: true,
    snippet:
      'İstemciden gelen JWT içindeki `evren_clearance` claim alanı OPA (Open Policy Agent) tarafından doğrulanır ve RAG vektör sorgusuna zorunlu `access_level <= user_clearance` ön-filtresi (pre-filter) olarak enjekte edilir.',
    pdfPageContext: {
      totalPages: 34,
      beforeText:
        '3.3 Kimlik Doğrulama Akışı\nOIDC IdP üzerinden imzalanan erişim jetonları JWKS uç noktası ile 5 dakikalık önbellekle doğrulanır.',
      highlightedText:
        'İstemciden gelen JWT içindeki `evren_clearance` claim alanı OPA (Open Policy Agent) tarafından doğrulanır ve RAG vektör sorgusuna zorunlu `access_level <= user_clearance` ön-filtresi (pre-filter) olarak enjekte edilir. Böylece yetkisiz doküman parçaları LLM bağlamına hiç girmez.',
      afterText:
        'Denetim kayıtları (audit logs) her sorgu için request_id, subject ve filtrelenen doküman sınıflarını içerir.',
    },
  },
}

const demoSourcesQ3: Record<string, RagSource> = {
  src_q3_1: {
    id: 'src_q3_1',
    citationIndex: 1,
    documentName: 'Kurumsal-RAG-Boru-Hatti-Tasarimi.pdf',
    documentId: 'doc-rag-pipeline',
    page: 22,
    section: 'Bölüm 4.1 · Hibrit Arama (BM25 + HNSW) ve RRF',
    chunkId: 'chk_rag_041_022_a',
    retrievalRank: 1,
    similarityScore: 0.912,
    rerankerScore: 0.961,
    accessLevel: 'public',
    isSyntheticDemo: true,
    snippet:
      'Teknik terim ve hata kodlarında tam eşleşme için BM25 (k1=1.2, b=0.75) ile anlamsal HNSW (ef_search=128) sonuçları Reciprocal Rank Fusion (RRF, k=60) ile birleştirilir; varsayılan yoğunluk ağırlığı alpha=0.65 olarak ayarlanır.',
    pdfPageContext: {
      totalPages: 56,
      beforeText:
        '4. Geri Getirme (Retrieval) Stratejisi\nYalnızca yoğun vektör araması, spesifik CVE kodları ve parça numaralarında düşük geri çağırma (recall) üretebilir.',
      highlightedText:
        'Teknik terim ve hata kodlarında tam eşleşme için BM25 (k1=1.2, b=0.75) ile anlamsal HNSW (ef_search=128) sonuçları Reciprocal Rank Fusion (RRF, k=60) ile birleştirilir; varsayılan yoğunluk ağırlığı alpha=0.65 olarak ayarlanır.',
      afterText:
        'İlk aşamadan Top-50 aday parça ikinci aşama olan Cross-Encoder sıralayıcıya aktarılır.',
    },
  },
  src_q3_2: {
    id: 'src_q3_2',
    citationIndex: 2,
    documentName: 'Kurumsal-RAG-Boru-Hatti-Tasarimi.pdf',
    documentId: 'doc-rag-pipeline',
    page: 27,
    section: 'Bölüm 4.4 · Cross-Encoder Reranking Eşik Değerleri',
    chunkId: 'chk_rag_044_027_b',
    retrievalRank: 2,
    similarityScore: 0.847,
    rerankerScore: 0.934,
    accessLevel: 'public',
    isSyntheticDemo: true,
    snippet:
      'BGE-Reranker-v2-m3 modeli sorgu-parça çiftini birlikte kodlar; reranker skoru 0.35 altındaki parçalar bağlam kirliliğini önlemek amacıyla elenir ve yalnızca en yüksek skorlu Top-K (varsayılan K=6) parça üretime gönderilir.',
    pdfPageContext: {
      totalPages: 56,
      beforeText:
        '4.3 Çift Kodlayıcı ve Çapraz Kodlayıcı Farkı\nKosinüs benzerliği yalnızca vektör uzayındaki açısal yakınlığı ölçer; bir doğruluk veya güven yüzdesi değildir.',
      highlightedText:
        'BGE-Reranker-v2-m3 modeli sorgu-parça çiftini birlikte kodlar; reranker skoru 0.35 altındaki parçalar bağlam kirliliğini önlemek amacıyla elenir ve yalnızca en yüksek skorlu Top-K (varsayılan K=6) parça üretime gönderilir.',
      afterText:
        'Her seçilen parça, kaynak izlenebilirliği için benzersiz chunk_id ve sayfa numarası ile yanıt üreticisine bağlanır.',
    },
  },
}

export const DEMO_PRESET_QUERIES: Array<{
  id: string
  title: string
  query: string
  category: string
  response: RagQueryResponse
}> = [
  {
    id: 'demo-q1',
    title: 'Alt Sistem Haberleşme Protokolü Analizi',
    category: 'Teknik Şartname Analizi',
    query:
      'Yüklü dokümanlardaki alt sistem gereksinimlerini ve kritik kısıtları maddeler halinde çıkar.',
    response: {
      requestId: 'req_demo_k8s_001',
      query:
        'Yüklü dokümanlardaki alt sistem gereksinimlerini ve kritik kısıtları maddeler halinde çıkar.',
      mode: 'demo',
      isDemoData: true,
      modelUsed: 'EVREN-LLM-70B (Demo Simülasyonu)',
      createdAt: '2026-12-11T14:12:00Z',
      answerMarkdown: `Kubernetes StatefulSet iş yüklerinde Ceph RBD tabanlı kalıcı depolama (PVC) performansını ve kapasite yönetimini iki temel başlıkta ele almak gerekir:

### 1. IOPS Darboğazının Giderilmesi
Tekil RBD imajları varsayılan olarak 4 MB stripe unit ile eşlendiğinde, yüksek rastgele yazma (4K randwrite) altında OSD kuyruk derinliği 32'yi aşarsa gecikme üstel olarak yükselir [1]. Bunu önlemek için:
- NVMe depolama havuzlarında \`rbd_qos_iops_limit\` kısıtı yerine I/O zamanlayıcısını \`none\` olarak ayarlayın ve \`queue-depth=64\` değerini kullanın [1].
- Tek bir büyük PVC yerine shard başına ayrılmış çoklu PVC yapısı kullanarak Placement Group (PG) dağılımını dengeleyin [1].

### 2. Kesintisiz PVC Yeniden Boyutlandırma Prosedürü
- **Ön koşul ve anlık görüntü:** İşlem öncesi \`VolumeSnapshot\` CRD üzerinden tutarlılık anlık görüntüsü alın ve \`fsfreeze\` ile WAL tamponlarını diske yazdırın [3].
- **Kapasite artırımı:** StorageClass üzerinde \`allowVolumeExpansion: true\` etkinse \`kubectl patch pvc\` komutuyla pod yeniden başlatılmadan kapasite artırılabilir [2].
- **Şablon senkronizasyonu:** StatefulSet \`volumeClaimTemplates\` alanı immutable olduğu için, kalıcı şablonu güncellemek amacıyla \`kubectl delete sts --cascade=orphan\` ile podları koruyarak StatefulSet tanımını yeniden uygulayın [2].`,
      sourceIds: ['src_q1_1', 'src_q1_2', 'src_q1_3'],
      sources: demoSourcesQ1,
      metrics: {
        retrievalLatencyMs: {
          value: 42,
          status: 'simulated',
          note: 'Demo simülasyon değeri (gerçek vektör DB ölçümü değil).',
        },
        endToEndLatencyMs: {
          value: 1180,
          status: 'simulated',
          note: 'Demo simülasyon değeri (sentetik yanıt süresi).',
        },
        recallAtK: {
          value: null,
          status: 'unmeasured',
          note: 'Ölçülmedi — Ground-truth referans etiket seti bağlı değil.',
        },
        mrr: {
          value: null,
          status: 'unmeasured',
          note: 'Ölçülmedi — Çevrimdışı değerlendirme kümesi gerekli.',
        },
        ndcg: {
          value: null,
          status: 'unmeasured',
          note: 'Ölçülmedi — Dereceli ilgililik etiketleri tanımlı değil.',
        },
        citationPrecision: {
          value: null,
          status: 'unmeasured',
          note: 'Ölçülmedi — Otomatik atıf doğrulayıcı bağlı değil.',
        },
        faithfulness: {
          value: null,
          status: 'unmeasured',
          note: 'Ölçülmedi — NLI / LLM-as-a-Judge değerlendirmesi çalışmadı.',
        },
      },
    },
  },
  {
    id: 'demo-q2',
    title: 'Teknik Şartname Gereksinim Matrisi',
    category: 'Dokümanlar Arası Karşılaştırma',
    query:
      'İki farklı teknik rapor arasındaki mimari farkları ve arayüz tanımlarını kıyasla.',
    response: {
      requestId: 'req_demo_sec_002',
      query:
        'İki farklı teknik rapor arasındaki mimari farkları ve arayüz tanımlarını kıyasla.',
      mode: 'demo',
      isDemoData: true,
      modelUsed: 'EVREN-LLM-70B (Demo Simülasyonu)',
      createdAt: '2026-12-11T15:05:00Z',
      answerMarkdown: `EVREN API Gateway mimarisi, taşıma güvenliği ve doküman erişim yetkilendirmesini iki katmanlı olarak uygular:

### 1. Sıfır Kesintili mTLS Sertifika Rotasyonu
- Tüm iç ve dış kurumsal trafik TLS 1.3 ile şifrelenir [1].
- Sertifikalar \`cert-manager\` ve HashiCorp Vault PKI motoru üzerinden **her 24 saatte bir** hot-reload ile yenilenir [1].
- Bağlantı kopmalarını engellemek için eski CA zinciri **6 saatlik örtüşme penceresi** boyunca geçerli tutulur [1].

### 2. OIDC Claim ve Vektör Ön-Filtreleme (Pre-Filtering)
- İstemciden gelen JWT içerisindeki \`evren_clearance\` claim alanı Open Policy Agent (OPA) tarafından doğrulanır [2].
- Doğrulanan yetki seviyesi, RAG vektör arama sorgusuna zorunlu \`access_level <= user_clearance\` ön-filtresi olarak enjekte edilir [2].
- Bu sayede yetkisiz sınıftaki doküman parçaları yalnızca yanıttan gizlenmekle kalmaz, **LLM bağlam penceresine hiç dahil edilmez** [2].`,
      sourceIds: ['src_q2_1', 'src_q2_2'],
      sources: demoSourcesQ2,
      metrics: {
        retrievalLatencyMs: {
          value: 35,
          status: 'simulated',
          note: 'Demo simülasyon değeri (gerçek vektör DB ölçümü değil).',
        },
        endToEndLatencyMs: {
          value: 940,
          status: 'simulated',
          note: 'Demo simülasyon değeri (sentetik yanıt süresi).',
        },
        recallAtK: {
          value: null,
          status: 'unmeasured',
          note: 'Ölçülmedi — Ground-truth referans etiket seti bağlı değil.',
        },
        mrr: {
          value: null,
          status: 'unmeasured',
          note: 'Ölçülmedi — Çevrimdışı değerlendirme kümesi gerekli.',
        },
        ndcg: {
          value: null,
          status: 'unmeasured',
          note: 'Ölçülmedi — Dereceli ilgililik etiketleri tanımlı değil.',
        },
        citationPrecision: {
          value: null,
          status: 'unmeasured',
          note: 'Ölçülmedi — Otomatik atıf doğrulayıcı bağlı değil.',
        },
        faithfulness: {
          value: null,
          status: 'unmeasured',
          note: 'Ölçülmedi — NLI / LLM-as-a-Judge değerlendirmesi çalışmadı.',
        },
      },
    },
  },
  {
    id: 'demo-q3',
    title: 'OCR Tablo ve Sayısal Eşik Doğrulaması',
    category: 'Tablo & Parametre Doğrulama',
    query:
      'OCR ile aktarılan teknik çizim ve tablolardaki sayısal eşik değerlerini kaynak göstererek listele.',
    response: {
      requestId: 'req_demo_rag_003',
      query:
        'OCR ile aktarılan teknik çizim ve tablolardaki sayısal eşik değerlerini kaynak göstererek listele.',
      mode: 'demo',
      isDemoData: true,
      modelUsed: 'EVREN-LLM-70B (Demo Simülasyonu)',
      createdAt: '2026-12-11T16:20:00Z',
      answerMarkdown: `Kurumsal teknik dokümanlarda hem kesin terim eşleşmesi (hata kodları, CVE numaraları) hem de anlamsal bütünlük sağlamak için iki aşamalı bir geri getirme hattı kullanılır:

### 1. Birinci Aşama: Hibrit Arama ve RRF Birleştirme
- Sözlüksel arama için **BM25** (\`k1=1.2, b=0.75\`), anlamsal arama için **HNSW** (\`ef_search=128\`) paralel çalıştırılır [1].
- İki listeden gelen sonuçlar **Reciprocal Rank Fusion (RRF, k=60)** algoritmasıyla birleştirilir; varsayılan yoğunluk ağırlığı \`alpha=0.65\` olarak yapılandırılır [1].

### 2. İkinci Aşama: Cross-Encoder Reranking ve Eşikleme
- İlk aşamadan gelen Top-50 aday parça **BGE-Reranker-v2-m3** modeline iletilir [2].
- Reranker skoru **0.35** eşik değerinin altında kalan parçalar bağlam gürültüsünü önlemek için elenir [2].
- Kalan en yüksek skorlu **Top-K (varsayılan K=6)** parça, \`chunk_id\` ve sayfa referanslarıyla birlikte yanıt üreticisine aktarılır [2].`,
      sourceIds: ['src_q3_1', 'src_q3_2'],
      sources: demoSourcesQ3,
      metrics: {
        retrievalLatencyMs: {
          value: 48,
          status: 'simulated',
          note: 'Demo simülasyon değeri (gerçek vektör DB ölçümü değil).',
        },
        endToEndLatencyMs: {
          value: 1090,
          status: 'simulated',
          note: 'Demo simülasyon değeri (sentetik yanıt süresi).',
        },
        recallAtK: {
          value: null,
          status: 'unmeasured',
          note: 'Ölçülmedi — Ground-truth referans etiket seti bağlı değil.',
        },
        mrr: {
          value: null,
          status: 'unmeasured',
          note: 'Ölçülmedi — Çevrimdışı değerlendirme kümesi gerekli.',
        },
        ndcg: {
          value: null,
          status: 'unmeasured',
          note: 'Ölçülmedi — Dereceli ilgililik etiketleri tanımlı değil.',
        },
        citationPrecision: {
          value: null,
          status: 'unmeasured',
          note: 'Ölçülmedi — Otomatik atıf doğrulayıcı bağlı değil.',
        },
        faithfulness: {
          value: null,
          status: 'unmeasured',
          note: 'Ölçülmedi — NLI / LLM-as-a-Judge değerlendirmesi çalışmadı.',
        },
      },
    },
  },
]

export const INITIAL_QUERY_HISTORY: QueryHistoryItem[] = DEMO_PRESET_QUERIES.map((preset) => ({
  id: preset.id,
  title: preset.title,
  query: preset.query,
  mode: 'demo',
  createdAt: preset.response.createdAt,
  response: preset.response,
}))
