import { CATALOG_STATS } from '../data/landing-facts'
import { fmt } from '../lib/format'

/**
 * Landing copy, both languages in one file.
 *
 * The app itself stays Indonesian — that is the real product for the real
 * user. Only the landing and the about page are bilingual, so someone who
 * cannot read the clinical copy can still understand what this is. Keeping
 * both languages side by side in one structure is the same anti-drift rule we
 * applied to the metadata: a translation maintained in a separate file gets
 * updated on one side only.
 *
 * The figures come from data/landing-facts — a catalog subset whose every value
 * is asserted against the real catalog by a test, so the landing can state them
 * without pulling the whole catalog onto its critical path. Nothing here is a
 * testimonial, a logo or a claim the catalog cannot back.
 */

export type Lang = 'id' | 'en'

const drugCount = CATALOG_STATS.drugs
const groupCount = CATALOG_STATS.groups
const sources: readonly string[] = CATALOG_STATS.sources

export const CATALOG_FACTS = {
  drugs: drugCount,
  groups: groupCount,
  sources,
  calculators: 5,
}

interface Titled {
  title: string
  body: string
}

interface LandingCopy {
  nav: { how: string; sources: string; open: string }
  eyebrow: string
  title: string
  lede: string
  ctaPrimary: string
  ctaSecondary: string
  proof: string[]
  disclaimer: string
  stepsTitle: string
  steps: Titled[]
  workingTitle: string
  workingLede: string
  workingNotes: Titled[]
  localTitle: string
  localLede: string
  local: (Titled & { example: string })[]
  reviewTitle: string
  reviewBody: string
  facts: { value: string; label: string; href?: string }[]
  anywhereTitle: string
  anywhere: Titled[]
  closingTitle: string
  closingBody: string
  closingCta: string
}

export const LANDING: Record<Lang, LandingCopy> = {
  id: {
    nav: { how: 'Cara kerja', sources: 'Sumber', open: 'Buka kalkulator' },
    eyebrow: 'Kalkulator dosis berbasis berat badan',
    title: 'Dosis yang benar, dalam sepuluh detik.',
    lede:
      'Untuk dokter di Indonesia: masukkan berat badan pasien, dapatkan dosis dalam mg, volume ' +
      'dalam mL, dan takaran sediaan yang benar-benar ada di apotek — lengkap dengan cara hitungnya.',
    ctaPrimary: 'Buka kalkulator',
    ctaSecondary: 'Lihat cara kerjanya',
    proof: ['Anak dan dewasa', 'Puyer, cairan, drip', 'Gratis, tanpa akun', 'Bekerja offline'],
    disclaimer:
      'DoseRx adalah alat bantu hitung, bukan sistem pendukung keputusan klinis atau resep. ' +
      'Nilai preset adalah referensi umum; verifikasi setiap dosis dengan panduan institusi ' +
      'dan penilaian klinis Anda sebelum digunakan.',
    stepsTitle: 'Tiga ketukan, bukan formulir',
    steps: [
      {
        title: 'Masukkan berat badan',
        body: 'Sekali saja, di bagian atas. Berat itu dipakai oleh setiap obat, paket darurat, puyer dan cairan.',
      },
      {
        title: 'Pilih obat',
        body: 'Dosis tiap obat sudah tampil di daftar. Cari dengan nama generik, merek, atau keluhan.',
      },
      {
        title: 'Baca dosis dan jejak hitungnya',
        body: 'Satu angka besar untuk diberikan, volume yang ditarik, dan setiap langkah yang menghasilkannya.',
      },
    ],
    workingTitle: 'Setiap angka bisa ditelusuri',
    workingLede:
      'Dosis bukan hasil tebakan yang muncul begitu saja. Aplikasi menampilkan rantai hitungnya — ' +
      'termasuk di titik mana dosis maksimum mengambil alih.',
    workingNotes: [
      {
        title: 'Batas maksimum terlihat',
        body: 'Saat dosis dibatasi, angka aslinya dicoret di sebelah angka yang dipakai, dan panel jawaban diberi tanda.',
      },
      {
        title: 'Rentang, bukan klaim aman',
        body: 'Skala posisi dosis menunjukkan rentang yang dipublikasikan sumbernya — bukan penilaian aman atau tidak aman.',
      },
      {
        title: 'Pembulatan yang jujur',
        body: 'Tablet hanya bisa dibelah ¼, ½, ¾. Dosis yang benar-benar diberikan dan selisihnya ikut ditampilkan.',
      },
    ],
    localTitle: 'Dibuat untuk praktik di Indonesia',
    localLede:
      'Kalkulator mg/kg umum tidak tahu sediaan apa yang ada di apotek Anda. DoseRx tahu.',
    local: [
      {
        title: 'Acuan lokal',
        body: `Dosis mengacu pada ${sources.join(', ')} — dicantumkan di tempat angkanya muncul.`,
        example: 'Acuan dosis IDAI',
      },
      {
        title: 'Racik puyer',
        body: 'Gabungkan beberapa obat menjadi satu resep per bungkus, dengan pecahan tablet yang bisa dibelah.',
        example: '½ tab 500 mg × 10 bungkus',
      },
      {
        title: 'Sediaan nyata',
        body: 'Hasil diterjemahkan ke takaran sirup, drop, tablet atau supp yang benar-benar tersedia.',
        example: '7,5 mL sirup 125 mg/5 mL',
      },
    ],
    reviewTitle: 'Ditinjau, bukan disalin',
    reviewBody:
      'Obat, rute dan aturan baru masuk sebagai draf dengan sumber yang dikutip, dan tidak tampil ' +
      'sampai klinisi memeriksanya. Angka di bawah dihitung dari katalog itu sendiri.',
    facts: [
      { value: fmt(drugCount), label: 'obat', href: '/obat' },
      { value: fmt(groupCount), label: 'golongan klinis', href: '/obat' },
      { value: fmt(sources.length), label: 'sumber acuan', href: '/tentang' },
      { value: '5', label: 'alat hitung', href: '/obat' },
    ],
    anywhereTitle: 'Bekerja di mana saja',
    anywhere: [
      {
        title: 'Tanpa internet',
        body: 'Setelah dibuka sekali, seluruh katalog tetap berjalan saat sinyal hilang di bangsal.',
      },
      {
        title: 'Tidak ada data yang keluar',
        body: 'Semua perhitungan berjalan di perangkat Anda. Tidak ada server, akun, atau pelacakan.',
      },
      {
        title: 'Pasang ke layar utama',
        body: 'Buka langsung ke daftar obat, satu ketukan dari layar utama ponsel Anda.',
      },
    ],
    closingTitle: 'Siap menghitung?',
    closingBody: 'Tidak perlu daftar, tidak perlu pasang apa pun.',
    closingCta: 'Buka kalkulator',
  },

  en: {
    nav: { how: 'How it works', sources: 'Sources', open: 'Open the calculator' },
    eyebrow: 'Weight-based dose calculator',
    title: 'The right dose, in ten seconds.',
    lede:
      "For doctors in Indonesia: enter a patient's weight and get the dose in mg, the volume in " +
      'mL, and the amount of a real pharmacy preparation — with the working shown, not just the answer.',
    ctaPrimary: 'Open the calculator',
    ctaSecondary: 'See how it works',
    proof: ['Children and adults', 'Compounding, fluids, drips', 'Free, no account', 'Works offline'],
    disclaimer:
      'DoseRx is a calculation aid, not a clinical decision support or prescribing system. ' +
      'Preset values are general references; verify every dose against your institutional ' +
      'guidelines and clinical judgement before use.',
    stepsTitle: 'Three taps, not a form',
    steps: [
      {
        title: 'Enter the weight',
        body: 'Once, at the top. Every drug, emergency pack, compounded powder and fluid uses it.',
      },
      {
        title: 'Pick the drug',
        body: 'Every drug already shows its dose in the list. Search by generic name, brand or complaint.',
      },
      {
        title: 'Read the dose and its working',
        body: 'One large number to give, the volume to draw up, and every step that produced it.',
      },
    ],
    workingTitle: 'Every number is traceable',
    workingLede:
      'A dose is a derivation, not a lookup. The app shows the chain — including the point where a ' +
      'maximum takes over.',
    workingNotes: [
      {
        title: 'Caps are visible',
        body: 'When a maximum applies, the original figure is struck through beside the one used, and the answer is flagged.',
      },
      {
        title: 'A range, not a safety claim',
        body: "The dose-position scale shows the source's published range — not a safe/unsafe judgement.",
      },
      {
        title: 'Honest rounding',
        body: 'Tablets split into ¼, ½, ¾. The dose actually delivered, and the gap, are shown too.',
      },
    ],
    localTitle: 'Built for Indonesian practice',
    localLede: 'A generic mg/kg calculator does not know what is on your pharmacy shelf. DoseRx does.',
    local: [
      {
        title: 'Local references',
        body: `Dosing follows ${sources.join(', ')} — cited where the number appears.`,
        example: 'Acuan dosis IDAI',
      },
      {
        title: 'Compounded powders',
        body: 'Combine several drugs into one per-sachet recipe (puyer), with tablet fractions you can actually split.',
        example: '½ tab 500 mg × 10 sachets',
      },
      {
        title: 'Real preparations',
        body: 'Results translate into the syrup, drops, tablet or suppository actually available.',
        example: '7,5 mL syrup 125 mg/5 mL',
      },
    ],
    reviewTitle: 'Reviewed, not scraped',
    reviewBody:
      'New drugs, routes and rules enter as drafts with a cited source and stay hidden until a ' +
      'clinician signs them off. The figures below are counted from the catalog itself.',
    facts: [
      { value: fmt(drugCount), label: 'drugs', href: '/obat' },
      { value: fmt(groupCount), label: 'clinical groups', href: '/obat' },
      { value: fmt(sources.length), label: 'reference sources', href: '/en/about' },
      { value: '5', label: 'calculators', href: '/obat' },
    ],
    anywhereTitle: 'Works anywhere',
    anywhere: [
      {
        title: 'No connection needed',
        body: 'After one visit the whole catalog keeps working when the ward signal drops.',
      },
      {
        title: 'Nothing leaves the device',
        body: 'Every calculation runs on your device. No server, no account, no tracking.',
      },
      {
        title: 'Install to the home screen',
        body: 'Opens straight into the drug list, one tap from your phone’s home screen.',
      },
    ],
    closingTitle: 'Ready to calculate?',
    closingBody: 'No sign-up, nothing to install.',
    closingCta: 'Open the calculator',
  },
}

/** The app UI is Indonesian-only; the landing pair is the only bilingual surface. */
export const LANG_PATHS: Record<Lang, string> = { id: '/', en: '/en' }
