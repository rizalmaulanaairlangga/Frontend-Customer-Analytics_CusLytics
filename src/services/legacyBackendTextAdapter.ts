import type { Language, MessageParams } from '../i18n'

export type LegacyBackendTextTranslations = Record<string, Partial<Record<Language, string>>>

interface DynamicLegacyPattern {
  pattern: RegExp
  template: Partial<Record<Language, string>>
  params?: (match: RegExpMatchArray) => MessageParams
}

const TECHNICAL_MESSAGE_PATTERNS: RegExp[] = [
  /\bTraceback\s*\(most recent call last\)/i,
  /\b(?:KeyError|ValueError|TypeError|AttributeError|RuntimeError|IndexError|ZeroDivisionError|ImportError|ModuleNotFoundError|HTTPException|ValidationError)\s*:/,
  /\bFile\s+"[^"]+",\s+line\s+\d+/i,
  /\b(?:SELECT|INSERT|UPDATE|DELETE)\s+.+\bFROM\b/i,
  /\bat\s+[A-Za-z0-9_$.]+\s*\([^)]*:\d+:\d+\)/,
  /^(?:INTERNAL_ERROR|ERR_[A-Z0-9_]+|STACK_TRACE)\b/,
]

export function isTechnicalBackendMessage(text: string): boolean {
  const trimmed = text.trim()
  if (!trimmed) return false
  return TECHNICAL_MESSAGE_PATTERNS.some((pattern) => pattern.test(trimmed))
}

/**
 * Isolated legacy translation dictionary for plain-text backend responses.
 * Remove this module once the backend emits stable localization codes exclusively.
 */
export const legacyBackendTextTranslations: LegacyBackendTextTranslations = {
  'Loyalty Program & Exclusive VIP Access': { id: 'Program Loyalitas & Akses VIP Eksklusif' },
  'Timely Second-Purchase Activation': { id: 'Aktivasi Pembelian Kedua Tepat Waktu' },
  'Win-Back Reactivation Campaign for At-Risk Customers': { id: 'Kampanye Reaktivasi Pemenang Kembali untuk Pelanggan Berisiko' },
  'Low-Cost Automated Re-Engagement Touchpoint': { id: 'Titik Kontak Keterlibatan Ulang Otomatis Berbiaya Rendah' },
  'Best-Seller Based Cross-Selling': { id: 'Cross-Selling Berbasis Produk Terlaris' },
  'Seasonal Campaign Schedule Alignment': { id: 'Penyesuaian Jadwal Kampanye Musiman' },

  'These customers are the highest transaction value contributors with highly active purchasing habits.': { id: 'Pelanggan ini adalah kontributor nilai transaksi tertinggi dengan kebiasaan berbelanja yang sangat aktif.' },
  'Customers are in an early onboarding phase with strong potential to be nudged toward a second purchase.': { id: 'Pelanggan berada di fase onboarding awal dengan potensi kuat untuk didorong melakukan pembelian kedua.' },
  'This segment shows signs of churn or switching to competitors despite a solid historical track record.': { id: 'Segmen ini menunjukkan tanda churn atau berpindah ke kompetitor meski memiliki rekam jejak historis yang kuat.' },
  'Passive, low-engagement segment consisting of occasional or long-dormant buyers.': { id: 'Segmen pasif dengan keterlibatan rendah yang terdiri dari pembeli sesekali atau nonaktif lama.' },
  'Strong demand concentration exists around giftware, seasonal novelties, and home accessories.': { id: 'Konsentrasi permintaan kuat terlihat pada barang hadiah, produk musiman baru, dan aksesori rumah.' },
  'Giftware and home decor items dominate the top 10 highest-volume selling products.': { id: 'Barang hadiah dan dekorasi rumah mendominasi 10 produk dengan volume penjualan tertinggi.' },
  'Purchasing behavior is strongly driven by seasonal holiday momentum.': { id: 'Perilaku pembelian sangat didorong oleh momentum liburan musiman.' },
  'Sales trends show a sharp escalation leading into the fourth quarter (October–December).': { id: 'Tren penjualan menunjukkan lonjakan tajam menjelang kuartal keempat (Oktober–Desember).' },

  'Retaining loyal customers is more cost-efficient than new acquisition. Exclusive perks boost retention without eroding margins via discounts.': { id: 'Mempertahankan pelanggan setia lebih efisien biaya daripada akuisisi baru. Keuntungan eksklusif meningkatkan retensi tanpa mengikis margin melalui diskon.' },
  'Timely follow-up communication after an initial order significantly increases conversion into repeat buyers.': { id: 'Komunikasi tindak lanjut yang tepat waktu setelah pesanan awal secara signifikan meningkatkan konversi menjadi pembeli berulang.' },
  'Re-engaging customers who already know the brand is far more economical than acquiring brand-new customers from scratch.': { id: 'Mengaktifkan kembali pelanggan yang sudah mengenal merek jauh lebih ekonomis daripada mengakuisisi pelanggan baru dari awal.' },
  'Prevents wasting direct promotion budgets by relying on scalable, low-cost automated channels.': { id: 'Mencegah pemborosan anggaran promosi langsung dengan mengandalkan saluran otomatis berbiaya rendah yang dapat diskalakan.' },
  'Featuring top-selling items as bundles or checkout recommendations increases average basket size.': { id: 'Menampilkan produk terlaris sebagai bundel atau rekomendasi checkout meningkatkan ukuran keranjang rata-rata.' },
  'Concentrating marketing spend during peak windows delivers the highest conversion per pound spent.': { id: 'Mengonsentrasikan pengeluaran pemasaran pada jendela puncak memberikan konversi tertinggi per pound yang dibelanjakan.' },

  'RULE-ACT-01 (High Value High Frequency Retention)': { id: 'RULE-ACT-01 (Retensi Nilai Tinggi Frekuensi Tinggi)' },
  'RULE-ACT-02 (Recent Low Frequency Onboarding)': { id: 'RULE-ACT-02 (Onboarding Baru-baru Ini Frekuensi Rendah)' },
  'RULE-ACT-03 (High Value Dormant Churn Mitigation)': { id: 'RULE-ACT-03 (Mitigasi Churn Pelanggan Bernilai Tinggi Nonaktif)' },
  'RULE-ACT-04 (Low Engagement Budget Preservation)': { id: 'RULE-ACT-04 (Pelestarian Anggaran Keterlibatan Rendah)' },
  'RULE-ACT-05 (Product Cross-Sell Affinity)': { id: 'RULE-ACT-05 (Afinitas Cross-Sell Produk)' },
  'RULE-ACT-06 (Seasonal Demand Timing)': { id: 'RULE-ACT-06 (Waktu Permintaan Musiman)' },

  'Provide early access to new catalog launches, priority support channels, and exclusive loyalty tier memberships.': { id: 'Berikan akses awal ke peluncuran katalog baru, saluran dukungan prioritas, dan keanggotaan tingkat loyalitas eksklusif.' },
  'Send complementary product recommendations (cross-sell) and replenishment reminders within 14–21 days post-purchase.': { id: 'Kirim rekomendasi produk pelengkap (cross-sell) dan pengingat isi ulang dalam 14–21 hari pasca pembelian.' },
  'Send a brief satisfaction survey to detect service friction and offer a reactivation voucher with a minimum spend threshold.': { id: 'Kirim survei kepuasan singkat untuk mendeteksi hambatan layanan dan tawarkan voucher reaktivasi dengan ambang belanja minimum.' },
  'Include in weekly newsletters and seasonal broadcasts without individual discount incentives.': { id: 'Sertakan dalam newsletter mingguan dan siaran musiman tanpa insentif diskon individu.' },
  'Create promotional bundles of top products displayed during checkout for orders containing similar items.': { id: 'Buat bundel promosi produk terlaris yang ditampilkan saat checkout untuk pesanan yang berisi item serupa.' },
  'Begin seasonal product showcases 6 weeks ahead of holiday peaks and intensify email marketing cadence.': { id: 'Mulai pameran produk musiman 6 minggu sebelum puncak liburan dan tingkatkan frekuensi pemasaran email.' },

  'The dataset does not include product profit margins, so reward programs must account for actual cost structures.': { id: 'Dataset tidak menyertakan margin laba produk, sehingga program reward harus memperhitungkan struktur biaya aktual.' },
  'Retention program effectiveness has not yet been validated through randomized controlled trials (A/B testing).': { id: 'Efektivitas program retensi belum divalidasi melalui uji terkontrol acak (A/B testing).' },
  'Transaction history is still limited, so product category preferences may not be fully established.': { id: 'Riwayat transaksi masih terbatas, sehingga preferensi kategori produk mungkin belum sepenuhnya terbentuk.' },
  'Repeat order lift must be verified against a control group.': { id: 'Peningkatan pesanan berulang harus diverifikasi terhadap kelompok kontrol.' },
  'Historical data does not capture reasons why customers stopped shopping (e.g., stockouts vs. price sensitivity).': { id: 'Data historis tidak menangkap alasan pelanggan berhenti berbelanja (mis. stok habis vs sensitivitas harga).' },
  'No campaign delivery cost data is available to guarantee promotional ROI.': { id: 'Tidak ada data biaya pengiriman kampanye yang tersedia untuk menjamin ROI promosi.' },
  'Response rates from dormant segments are typically low and should not be assumed as guaranteed revenue projections.': { id: 'Tingkat respons dari segmen nonaktif biasanya rendah dan tidak boleh dianggap sebagai proyeksi pendapatan yang dijamin.' },
  'Historical retail dataset does not include current warehouse inventory or stock availability.': { id: 'Dataset retail historis tidak menyertakan inventaris gudang terkini atau ketersediaan stok.' },
  'Year-over-year fluctuations do not account for macroeconomic shifts or calendar day variations.': { id: 'Fluktuasi tahun ke tahun tidak memperhitungkan pergeseran makroekonomi atau variasi hari kalender.' },

  'High-Value Loyal Customers': { id: 'Pelanggan Setia Bernilai Tinggi' },
  'Promising New Customers': { id: 'Pelanggan Baru Menjanjikan' },
  'High-Value Customers at Churn Risk': { id: 'Pelanggan Bernilai Tinggi Berisiko Churn' },
  'Hibernating / Dormant Customers': { id: 'Pelanggan Hibernasi / Nonaktif' },
  'All Popular Product Buyers': { id: 'Semua Pembeli Produk Populer' },
  'Q4 Seasonal Buyer Segment': { id: 'Segmen Pembeli Musiman Q4' },
  'Segment B': { id: 'Segmen B' },

  'K-Means Cluster Profile': { id: 'Profil Cluster K-Means' },
  'Product Ranking Analysis': { id: 'Analisis Peringkat Produk' },
  'Sales Time-Series Trend': { id: 'Tren Time-Series Penjualan' },
  'RFM Profile': { id: 'Profil RFM' },
  'RFM profile': { id: 'Profil RFM' },

  days: { id: 'hari' },
  invoices: { id: 'invoice' },
  invoice: { id: 'invoice' },
  'transaction value': { id: 'nilai transaksi' },

  // Data Quality backend fields (types, roles, notes, indicators, categories, audit, warnings)
  string: { id: 'Teks (string)', en: 'String' },
  integer: { id: 'Bilangan bulat (integer)', en: 'Integer' },
  float: { id: 'Desimal (float)', en: 'Float' },
  datetime: { id: 'Tanggal & waktu (datetime)', en: 'Datetime' },
  'float/string': { id: 'Desimal / teks (float/string)', en: 'Float / string' },

  identifier: { id: 'Pengenal (identifier)', en: 'Identifier' },
  dimension: { id: 'Dimensi (dimension)', en: 'Dimension' },
  measure: { id: 'Ukuran / metrik (measure)', en: 'Measure' },
  timestamp: { id: 'Stempel waktu (timestamp)', en: 'Timestamp' },
  'Transaction identifier': { id: 'Pengenal transaksi', en: 'Transaction identifier' },
  'Product identifier': { id: 'Pengenal produk', en: 'Product identifier' },
  'Customer identifier': { id: 'Pengenal pelanggan', en: 'Customer identifier' },

  'Retail transaction invoice identifier.': { id: 'Pengenal invoice transaksi ritel.' },
  'Unique item/product identifier.': { id: 'Pengenal unik item/produk.' },
  'Transaction timestamp.': { id: 'Waktu transaksi.' },
  'Customer ordering country.': { id: 'Negara pemesan pelanggan.' },
  'Eligible line revenue (Quantity * Price).': { id: 'Pendapatan baris yang memenuhi syarat (Kuantitas * Harga).' },
  'Origin workbook sheet identifier.': { id: 'Pengenal sheet buku kerja asal.' },
  'Unique customer identifier.': { id: 'Pengenal unik pelanggan.' },
  'Days since last purchase relative to SnapshotDate.': { id: 'Hari sejak pembelian terakhir relatif terhadap SnapshotDate.' },
  'Count of unique eligible invoices.': { id: 'Jumlah invoice unik yang memenuhi syarat.' },
  'Total eligible customer spend.': { id: 'Total belanja pelanggan yang memenuhi syarat.' },
  "Date of customer's latest purchase.": { id: 'Tanggal pembelian terbaru pelanggan.' },
  'Reference observation date for RFM calculation.': { id: 'Tanggal observasi referensi untuk perhitungan RFM.' },
  'Preserved as an identifier.': { id: 'Dipertahankan sebagai pengenal.' },

  'Exact duplicate rows across all columns.': { id: 'Baris duplikat persis di seluruh kolom.' },
  'Exact duplicate rows across eligible sales columns.': { id: 'Baris duplikat persis di seluruh kolom penjualan yang memenuhi syarat.' },
  "Invoices prefixed with 'C' indicating cancelled transactions.": { id: "Invoice berawalan 'C' yang menandakan transaksi dibatalkan." },
  "All cancellation invoices ('C') have been excluded.": { id: "Semua invoice pembatalan ('C') telah dikecualikan." },
  'All cancellation invoices have been excluded.': { id: 'Semua invoice pembatalan telah dikecualikan.' },
  'Negative quantities represent cancellations or inventory adjustments.': { id: 'Kuantitas negatif menunjukkan pembatalan atau penyesuaian inventaris.' },
  'All rows have Quantity > 0.': { id: 'Semua baris memiliki Quantity > 0.' },
  'All rows have positive quantities.': { id: 'Semua baris memiliki kuantitas positif.' },
  'Transactions with zero or negative price (samples/technical adjustments) excluded from revenue.': { id: 'Transaksi dengan harga nol atau negatif (sampel/penyesuaian teknis) dikecualikan dari pendapatan.' },
  'All rows have Price > 0.': { id: 'Semua baris memiliki Price > 0.' },
  'All rows have positive prices.': { id: 'Semua baris memiliki harga positif.' },
  'All transaction dates are valid within ISO-8601 range.': { id: 'Semua tanggal transaksi valid dalam rentang ISO-8601.' },
  'All transactions contain a StockCode product identifier.': { id: 'Semua transaksi memiliki pengenal produk StockCode.' },
  'All sales rows contain a StockCode product identifier.': { id: 'Semua baris penjualan memiliki pengenal produk StockCode.' },
  'All rows contain a StockCode product identifier.': { id: 'Semua baris memiliki pengenal produk StockCode.' },
  'All required customer transaction fields are populated.': { id: 'Semua bidang transaksi pelanggan yang diperlukan telah terisi.' },
  'Checked across customer transaction identifiers.': { id: 'Diperiksa di seluruh pengenal transaksi pelanggan.' },
  'All rows are linked to a valid Customer ID.': { id: 'Semua baris terhubung ke Customer ID yang valid.' },
  'All Customer ID and RFM feature values are complete.': { id: 'Semua nilai Customer ID dan fitur RFM telah lengkap.' },
  'One unique aggregated row per Customer ID.': { id: 'Satu baris agregasi unik per Customer ID.' },
  'Aggregated strictly from eligible non-cancelled sales.': { id: 'Diagregasikan hanya dari penjualan yang memenuhi syarat dan tidak dibatalkan.' },
  'Aggregated strictly from positive-quantity purchases.': { id: 'Diagregasikan hanya dari pembelian dengan kuantitas positif.' },
  'Aggregated strictly from positive-price purchases.': { id: 'Diagregasikan hanya dari pembelian dengan harga positif.' },
  'All SnapshotDate values are valid and consistent.': { id: 'Semua nilai SnapshotDate valid dan konsisten.' },
  'Every RFM profile has a unique Customer ID.': { id: 'Setiap profil RFM memiliki Customer ID yang unik.' },
  'Pre-aggregated at customer level.': { id: 'Sudah diagregasikan sebelumnya di tingkat pelanggan.' },

  'Missing Values': { id: 'Nilai kosong' },
  'Duplicate Data': { id: 'Data duplikat' },
  'Anomalies & Returns': { id: 'Anomali & retur' },
  'Identity Integrity': { id: 'Integritas identitas' },
  'Customer ID and product description are empty in some rows.': { id: 'Customer ID dan deskripsi produk kosong pada beberapa baris.' },
  'Duplicate transaction entries in raw source data.': { id: 'Entri transaksi duplikat pada data sumber mentah.' },
  "Negative quantities, 'C' cancellations, and non-positive prices.": { id: "Kuantitas negatif, pembatalan 'C', dan harga tidak positif." },
  'Anonymous transactions are separated from customer-level RFM analysis.': { id: 'Transaksi anonim dipisahkan dari analisis RFM tingkat pelanggan.' },
  'Anonymous Customer ID and empty Description entries in eligible sales.': { id: 'Customer ID anonim dan entri Description kosong pada penjualan yang memenuhi syarat.' },
  'Duplicate entries in eligible sales transactions.': { id: 'Entri duplikat pada transaksi penjualan yang memenuhi syarat.' },
  'No cancellations, negative quantities, or non-positive prices remain.': { id: 'Tidak ada pembatalan, kuantitas negatif, atau harga tidak positif yang tersisa.' },
  'Anonymous sales rows are excluded from customer-level RFM.': { id: 'Baris penjualan anonim dikecualikan dari RFM tingkat pelanggan.' },
  'No missing Customer ID values in identified customer transactions.': { id: 'Tidak ada nilai Customer ID yang hilang pada transaksi pelanggan teridentifikasi.' },
  'Identified customer transactions ready for RFM aggregation.': { id: 'Transaksi pelanggan teridentifikasi siap untuk agregasi RFM.' },
  'No anomalies remain in identified customer transactions.': { id: 'Tidak ada anomali tersisa pada transaksi pelanggan teridentifikasi.' },
  '100% of rows have a valid Customer ID.': { id: '100% baris memiliki Customer ID yang valid.' },
  'No missing RFM values.': { id: 'Tidak ada nilai RFM yang hilang.' },
  'Unique per-customer RFM table.': { id: 'Tabel RFM unik per pelanggan.' },
  'No anomalous records in RFM summary.': { id: 'Tidak ada catatan anomali pada ringkasan RFM.' },

  "Cancellation invoices (prefixed with 'C')": { id: "Invoice pembatalan (berawalan 'C')" },
  'Non-positive quantity (<= 0)': { id: 'Kuantitas tidak positif (<= 0)' },
  'Invalid price (<= 0)': { id: 'Harga tidak valid (<= 0)' },
  'Invalid invoice date': { id: 'Tanggal invoice tidak valid' },

  'Cancellation Handling': { id: 'Penanganan Pembatalan' },
  "Exclude invoice transactions prefixed with 'C' from gross sales metrics.": { id: "Kecualikan transaksi invoice berawalan 'C' dari metrik penjualan kotor." },
  'Prevents distortion of sales volume and revenue.': { id: 'Mencegah distorsi volume penjualan dan pendapatan.' },
  'Zero/Negative Price Exclusion': { id: 'Pengecualian Harga Nol/Negatif' },
  'Exclude entries with Price <= 0 as they do not generate real transaction value.': { id: 'Kecualikan entri dengan Price <= 0 karena tidak menghasilkan nilai transaksi nyata.' },
  'Ensures integrity of sales value calculation (Quantity * Price).': { id: 'Menjamin integritas perhitungan nilai penjualan (Quantity * Price).' },
  'Empty Customer ID Separation': { id: 'Pemisahan Customer ID Kosong' },
  'Retain anonymous transactions for dashboard aggregates, exclude from RFM.': { id: 'Pertahankan transaksi anonim untuk agregat dasbor, kecualikan dari RFM.' },
  'RFM is computed strictly for validly identified customers.': { id: 'RFM dihitung hanya untuk pelanggan yang teridentifikasi secara valid.' },

  'Anonymous Transaction Data': { id: 'Data Transaksi Anonim' },
  'Historical Dataset Without Cost Data': { id: 'Dataset Historis Tanpa Data Biaya' },
  'Dataset only includes selling price, without cost of goods sold (COGS) or campaign expenses.': { id: 'Dataset hanya mencakup harga jual, tanpa harga pokok penjualan (HPP/COGS) atau biaya kampanye.' },
  'Metrics are presented as Transaction / Sales Value, not net profit.': { id: 'Metrik disajikan sebagai Nilai Transaksi / Penjualan, bukan laba bersih.' },

  // Customer RFM profiles
  'Champions / High Engagement': { id: 'Pelanggan Utama / Keterlibatan Tinggi', en: 'Champions / High Engagement' },
  'Active Customer': { id: 'Pelanggan Aktif', en: 'Active Customer' },
  'At Risk Spender': { id: 'Pembelanja Berisiko', en: 'At Risk Spender' },
  'Occasional / Dormant': { id: 'Sesekali / Tidak Aktif', en: 'Occasional / Dormant' },

  // Model Evaluation statistics
  mean: { id: 'Rata-rata', en: 'Mean' },
  Mean: { id: 'Rata-rata', en: 'Mean' },
  median: { id: 'median', en: 'median' },
  Median: { id: 'Median', en: 'Median' },

  // ML Studio & Decision Tree
  'RFM features are ready for K-Means modeling.': { id: 'Fitur RFM siap untuk pemodelan K-Means.', en: 'RFM features are ready for K-Means modeling.' },
  'Customer transaction data is unavailable for temporal evaluation.': { id: 'Data transaksi pelanggan tidak tersedia untuk evaluasi temporal.', en: 'Customer transaction data is unavailable for temporal evaluation.' },
  'Insufficient temporal customer observations.': { id: 'Observasi pelanggan temporal tidak mencukupi.', en: 'Insufficient temporal customer observations.' },
  'Clear & Operational Repeat Purchase Target Definition': { id: 'Definisi Target Pembelian Ulang yang Jelas & Operasional', en: 'Clear & Operational Repeat Purchase Target Definition' },
  'Valid Temporal Split Without Data Leakage': { id: 'Pemisahan Temporal Valid Tanpa Kebocoran Data', en: 'Valid Temporal Split Without Data Leakage' },
  'Class Balance Assessment': { id: 'Penilaian Keseimbangan Kelas', en: 'Class Balance Assessment' },
  'Evaluation Against Simple Reference Baseline (Zero-R)': { id: 'Evaluasi Terhadap Baseline Referensi Sederhana (Zero-R)', en: 'Evaluation Against Simple Reference Baseline (Zero-R)' },
}

const dynamicLegacyPatterns: DynamicLegacyPattern[] = [
  {
    pattern: /^Cluster\s+(\S+)\s+shows an average Recency of\s+([\d.]+)\s+days, frequency of\s+([\d.]+)x transactions, and average spend of\s+£(.+)\.$/i,
    template: { id: 'Cluster {{cluster}} menunjukkan rata-rata Recency {{recency}} hari, frekuensi {{frequency}}x transaksi, dan rata-rata pengeluaran £{{monetary}}.' },
    params: (match) => ({ cluster: match[1], recency: match[2], frequency: match[3], monetary: match[4] }),
  },
  {
    pattern: /^Cluster\s+(\S+)\s+transacted recently \(Recency\s+([\d.]+)\s+days\), but transaction frequency remains low \(([\d.]+)x\)\.$/i,
    template: { id: 'Cluster {{cluster}} bertransaksi baru-baru ini (Recency {{recency}} hari), tetapi frekuensi transaksi tetap rendah ({{frequency}}x).' },
    params: (match) => ({ cluster: match[1], recency: match[2], frequency: match[3] }),
  },
  {
    pattern: /^Cluster\s+(\S+)\s+has high historical spend \(£(.+)\), but has gone\s+([\d.]+)\s+days without a transaction\.$/i,
    template: { id: 'Cluster {{cluster}} memiliki pengeluaran historis tinggi (£{{monetary}}), tetapi sudah {{recency}} hari tanpa transaksi.' },
    params: (match) => ({ cluster: match[1], monetary: match[2], recency: match[3] }),
  },
  {
    pattern: /^Cluster\s+(\S+)\s+exhibits high Recency \(([\d.]+)\s+days\), low frequency \(([\d.]+)x\), and total spend of\s+£(.+)\.$/i,
    template: { id: 'Cluster {{cluster}} menunjukkan Recency tinggi ({{recency}} hari), frekuensi rendah ({{frequency}}x), dan total pengeluaran £{{monetary}}.' },
    params: (match) => ({ cluster: match[1], recency: match[2], frequency: match[3], monetary: match[4] }),
  },
  {
    pattern: /^Cluster\s+([^:]+):\s+(.+)$/,
    template: { id: 'Cluster {{cluster}}: {{segment}}' },
    params: (match) => ({ cluster: match[1].trim(), segment: match[2].trim() }),
  },
  {
    pattern: /^Found\s+(\d+)\s+rows with empty descriptions\.$/i,
    template: { id: 'Ditemukan {{count}} baris dengan deskripsi kosong.' },
    params: (match) => ({ count: match[1] }),
  },
  {
    pattern: /^Found\s+(\d+)\s+rows with negative quantities \(returns\/adjustments\)\.$/i,
    template: { id: 'Ditemukan {{count}} baris dengan kuantitas negatif (retur/penyesuaian).' },
    params: (match) => ({ count: match[1] }),
  },
  {
    pattern: /^Found\s+(\d+)\s+rows with price <= 0\.$/i,
    template: { id: 'Ditemukan {{count}} baris dengan harga <= 0.' },
    params: (match) => ({ count: match[1] }),
  },
  {
    pattern: /^Found\s+(\d+)\s+transactions without a customer ID\.$/i,
    template: { id: 'Ditemukan {{count}} transaksi tanpa Customer ID.' },
    params: (match) => ({ count: match[1] }),
  },
  {
    pattern: /^Found\s+(\d+)\s+transaction rows without a valid date\.$/i,
    template: { id: 'Ditemukan {{count}} baris transaksi tanpa tanggal yang valid.' },
    params: (match) => ({ count: match[1] }),
  },
  {
    pattern: /^Total missing cells:\s+(\d+)\s+in Customer ID and\s+(\d+)\s+in Description\.$/i,
    template: { id: 'Total sel kosong: {{cust}} pada Customer ID dan {{desc}} pada Description.' },
    params: (match) => ({ cust: match[1], desc: match[2] }),
  },
  {
    pattern: /^Transactions without Customer ID \((\d+)\s+clean transactions totaling £(.+)\) are excluded from individual RFM but included in aggregate sales\.$/i,
    template: { id: 'Transaksi tanpa Customer ID ({{count}} transaksi bersih dengan total £{{amount}}) dikecualikan dari RFM individu tetapi tetap masuk dalam agregat penjualan.' },
    params: (match) => ({ count: match[1], amount: match[2] }),
  },
  {
    pattern: /^Eligible sales rows without Customer ID \((\d+),\s+totaling £(.+)\) are included in aggregate sales\.$/i,
    template: { id: 'Baris penjualan yang memenuhi syarat tanpa Customer ID ({{count}}, total £{{amount}}) tetap masuk dalam agregat penjualan.' },
    params: (match) => ({ count: match[1], amount: match[2] }),
  },
  {
    pattern: /^All\s+([\d,]+)\s+customers uniquely identified\.$/i,
    template: { id: 'Seluruh {{count}} pelanggan teridentifikasi secara unik.' },
    params: (match) => ({ count: match[1] }),
  },
  {
    pattern: /^There are\s+(\d+)\s+transaction rows without a Customer ID\.$/i,
    template: { id: 'Terdapat {{count}} baris transaksi tanpa Customer ID.' },
    params: (match) => ({ count: match[1] }),
  },
  {
    pattern: /^Aggregate sales metrics include these transactions, whereas RFM covers only\s+([\d,]+)\s+identified customers\.$/i,
    template: { id: 'Metrik penjualan agregat mencakup transaksi ini, sedangkan RFM hanya mencakup {{count}} pelanggan teridentifikasi.' },
    params: (match) => ({ count: match[1] }),
  },
  {
    pattern: /^Cluster\s+(\S+)$/,
    template: { id: 'Cluster {{cluster}}' },
    params: (match) => ({ cluster: match[1] }),
  },
  {
    pattern: /^Cluster\s+(\d+)\s+\(Size:\s+([\d.]+)%\)$/i,
    template: { id: 'Cluster {{cluster}} (Ukuran: {{pct}}%)' },
    params: (match) => ({ cluster: match[1], pct: match[2] }),
  },
  {
    pattern: /^Computed for\s+([\d,]+)\s+identified customers with observation date\s+(.+)\.$/i,
    template: { id: 'Dihitung untuk {{count}} pelanggan teridentifikasi dengan tanggal observasi {{date}}.' },
    params: (match) => ({ count: match[1], date: match[2] }),
  },
  {
    pattern: /^K-Means with K=(\d+) successfully trained on\s+([\d,]+)\s+customers\.$/i,
    template: { id: 'K-Means dengan K={{k}} berhasil dilatih pada {{count}} pelanggan.' },
    params: (match) => ({ k: match[1], count: match[2] }),
  },
  {
    pattern: /^Computed using a representative data sample \(seed\s+(\d+)\)\.$/i,
    template: { id: 'Dihitung menggunakan sampel data representatif (seed {{seed}}).' },
    params: (match) => ({ seed: match[1] }),
  },
  {
    pattern: /^Silhouette computation not possible:\s*(.+)$/i,
    template: { id: 'Perhitungan Silhouette tidak memungkinkan: {{reason}}' },
    params: (match) => ({ reason: match[1] }),
  },
  {
    pattern: /^Target is defined as a repeat transaction in the final 100-day window \((.+)\s+to\s+(.+)\)\.$/i,
    template: { id: 'Target didefinisikan sebagai transaksi berulang pada jendela 100 hari terakhir ({{start}} hingga {{end}}).' },
    params: (match) => ({ start: match[1], end: match[2] }),
  },
  {
    pattern: /^RFM features are computed strictly using data prior to\s+(.+)\.$/i,
    template: { id: 'Fitur RFM dihitung secara ketat menggunakan data sebelum {{date}}.' },
    params: (match) => ({ date: match[1] }),
  },
  {
    pattern: /^Positive ratio:\s+([\d.]+)%\s+\((\d+)\s+of\s+(\d+)\s+active customers\)\.$/i,
    template: { id: 'Rasio positif: {{ratio}}% ({{pos}} dari {{total}} pelanggan aktif).' },
    params: (match) => ({ ratio: match[1], pos: match[2], total: match[3] }),
  },
  {
    pattern: /^Model accuracy \(([\d.]+)%\) compared against majority class accuracy \(([\d.]+)%\)\.$/i,
    template: { id: 'Akurasi model ({{acc}}%) dibandingkan dengan akurasi kelas mayoritas ({{baseline}}%).' },
    params: (match) => ({ acc: match[1], baseline: match[2] }),
  },
]

export function translateLegacyBackendText(
  text: string,
  language: Language,
  interpolate: (template: string, params?: MessageParams) => string,
  fallbackText: string,
  dictionary: LegacyBackendTextTranslations = legacyBackendTextTranslations,
): string {
  const key = text.trim()
  if (key.length === 0) return text
  if (isTechnicalBackendMessage(key)) return fallbackText

  const exact = dictionary[key]
  if (exact) {
    const translated = exact[language]
    if (translated) return translated
    if (language === 'en') return text
    return exact.id ?? text
  }

  for (const { pattern, template, params } of dynamicLegacyPatterns) {
    const match = key.match(pattern)
    if (!match) continue
    const rendered = template[language] ?? template.en ?? template.id
    if (!rendered) return match[0]
    const extracted = params ? params(match) : { cluster: match[1] }
    const segment = typeof extracted.segment === 'string'
      ? translateLegacyBackendText(extracted.segment, language, interpolate, fallbackText, dictionary)
      : extracted.segment
    return interpolate(rendered, { cluster: match[1], ...extracted, segment: segment ?? '' })
  }

  return text
}
