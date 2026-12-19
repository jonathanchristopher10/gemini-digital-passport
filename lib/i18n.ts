/**
 * Guest-facing text in English and Bahasa Indonesia. Staff screens are
 * English only.
 */

export type Lang = "en" | "id";

export const isLang = (v: unknown): v is Lang => v === "en" || v === "id";

const EN_NUMBERS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const ID_NUMBERS = ["Nol", "Satu", "Dua", "Tiga", "Empat", "Lima", "Enam", "Tujuh", "Delapan", "Sembilan", "Sepuluh"];

const en = {
  appName: "HYROX Stamp Challenge",
  kicker: "Station stamp challenge",
  headline: (n: number) => `${EN_NUMBERS[n] ?? n} stations. One stronger you.`,
  cta: "Get started",
  openCard: "Open my stamp card",
  alreadyStarted: "Already started?",
  findCard: "Find my card",
  back: "Back",

  howItWorks: "How it works",
  step1: "Register once",
  step1Body: "Name and email. No account, no password.",
  step2: "Tap the tag at each station",
  step2Body: (n: number) => `${n} stations, any order. Each stamp unlocks a coach's card.`,
  step3: "Claim your prizes",
  step3Body: "Prizes unlock as your card fills. Collect them at the prize booth.",

  welcome: "Welcome",
  registerLede: (n: number) =>
    `Collect a stamp at each of the ${n} stations, in any order you like, and unlock prizes along the way.`,
  name: "Full name",
  namePh: "Enter your full name",
  email: "Email",
  emailPh: "Enter your email",
  goal: "Your HYROX goal",
  goals: {
    first: "My first race",
    faster: "A faster time",
    curious: "Just curious",
  },
  consent:
    "I agree that my name and email are used to run this event (including emailing me my card link and a recap) and deleted afterwards.",
  submit: "Get my stamp card",
  submitting: "Creating your card…",
  privacyNote:
    "No account, no password. Your stamp card lives at a private link: keep this page open, or bookmark it.",
  haveCard: "Already have a card?",
  findWithEmail: "Find it with your email.",
  errName: "Please enter your name.",
  errEmail: "Please enter a valid email address.",
  errConsent: "Please tick the box to agree.",
  errBusy: "Too many tries. Please wait a few minutes, or ask the crew.",
  alreadyTitle: "You already have a card",
  alreadyBody: (to: string) =>
    `We sent a login link to ${to}. Open it on this phone to get back to your stamp card.`,

  yourProgress: "Your progress",
  challengeComplete: "Challenge complete",
  stationsCompleted: (n: number): string => (n === 1 ? "Station completed" : "Stations completed"),
  tapStationHint: "Tap a station to see its coach's card.",
  firstStampHint: "Hold the top back of your phone on a station's tag to collect your first stamp.",
  nfcHelp: "Android: turn on NFC in Settings. iPhone XS or newer: nothing to switch on.",
  coachCard: "Coach's card",
  cardCount: (n: number) => (n === 1 ? "1 tip" : `${n} tips`),
  stationLocked: "Finish this station and tap its tag to unlock this card.",
  racePlan: "Race-day plan",
  racePlanLocked: "Collect every stamp to unlock it.",
  close: "Close",
  copy: "Copy",
  copied: "Copied!",

  prizes: "Your prizes",
  tierAt: (n: number) => `At ${n} stamps`,
  tierReady: "Ready to collect",
  tierClaimed: "Collected",
  tierSoldOut: "All gone",
  revealCode: "Show my code",
  yourCode: "Your code",

  qrTitle: "Your QR",
  qrPrize: "Show this at the prize booth",
  qrStation: "Tag not working? Show this to the station crew",
  cardCode: "Card code",
  footBookmark: "Bookmark this page: it is your stamp card.",
  lostIt: "Lost it?",

  recoverTitle: "Find my card",
  recoverBody: "Enter the email you registered with. We'll send you a login link.",
  recoverSend: "Send login link",
  recoverSent:
    "If that email is registered, a login link is on its way. It works once and expires in 15 minutes.",
  linkExpired: "This link has expired or was already used.",
  notFound: "Card not found",
  notFoundBody: "This link doesn't match a stamp card.",
};

export type Dict = typeof en;

const id: Dict = {
  appName: "HYROX Stamp Challenge",
  kicker: "Tantangan stempel station",
  headline: (n: number) => `${ID_NUMBERS[n] ?? n} station. Satu kamu yang lebih tangguh.`,
  cta: "Mulai",
  openCard: "Buka kartu stempel saya",
  alreadyStarted: "Sudah mulai?",
  findCard: "Cari kartu saya",
  back: "Kembali",

  howItWorks: "Cara main",
  step1: "Daftar sekali",
  step1Body: "Nama dan email. Tanpa akun, tanpa password.",
  step2: "Tempelkan ponsel di tag setiap station",
  step2Body: (n: number) => `${n} station, urutan bebas. Setiap stempel membuka kartu pelatih.`,
  step3: "Ambil hadiahmu",
  step3Body: "Hadiah terbuka seiring kartumu terisi. Ambil di booth hadiah.",

  welcome: "Selamat datang",
  registerLede: (n: number) =>
    `Kumpulkan stempel di ${n} station, dengan urutan bebas, dan buka hadiah di sepanjang jalan.`,
  name: "Nama lengkap",
  namePh: "Masukkan nama lengkapmu",
  email: "Email",
  emailPh: "Masukkan emailmu",
  goal: "Target HYROX kamu",
  goals: {
    first: "Race pertama saya",
    faster: "Waktu lebih cepat",
    curious: "Penasaran saja",
  },
  consent:
    "Saya setuju nama dan email saya dipakai untuk acara ini (termasuk mengirim link kartu dan ringkasan lewat email) dan dihapus setelahnya.",
  submit: "Ambil kartu stempel",
  submitting: "Membuat kartumu…",
  privacyNote:
    "Tanpa akun, tanpa password. Kartu stempelmu ada di link pribadi: biarkan halaman ini terbuka, atau simpan sebagai bookmark.",
  haveCard: "Sudah punya kartu?",
  findWithEmail: "Cari dengan emailmu.",
  errName: "Silakan isi nama kamu.",
  errEmail: "Silakan isi alamat email yang valid.",
  errConsent: "Silakan centang kotak persetujuan.",
  errBusy: "Terlalu banyak percobaan. Tunggu beberapa menit, atau tanya ke kru.",
  alreadyTitle: "Kamu sudah punya kartu",
  alreadyBody: (to: string) =>
    `Kami sudah mengirim link masuk ke ${to}. Buka link itu di ponsel ini untuk kembali ke kartu stempelmu.`,

  yourProgress: "Progresmu",
  challengeComplete: "Tantangan selesai",
  stationsCompleted: () => "Station selesai",
  tapStationHint: "Ketuk station untuk melihat kartu pelatihnya.",
  firstStampHint: "Tempelkan bagian atas belakang ponselmu di tag station untuk stempel pertamamu.",
  nfcHelp: "Android: nyalakan NFC di Setelan. iPhone XS ke atas: tidak perlu menyalakan apa pun.",
  coachCard: "Kartu pelatih",
  cardCount: (n: number) => `${n} tips`,
  stationLocked: "Selesaikan station ini dan tempelkan ponsel di tag-nya untuk membuka kartu ini.",
  racePlan: "Rencana hari race",
  racePlanLocked: "Kumpulkan semua stempel untuk membukanya.",
  close: "Tutup",
  copy: "Salin",
  copied: "Tersalin!",

  prizes: "Hadiahmu",
  tierAt: (n: number) => `Di ${n} stempel`,
  tierReady: "Siap diambil",
  tierClaimed: "Sudah diambil",
  tierSoldOut: "Habis",
  revealCode: "Tampilkan kode saya",
  yourCode: "Kode kamu",

  qrTitle: "QR kamu",
  qrPrize: "Tunjukkan ini di booth hadiah",
  qrStation: "Tag tidak berfungsi? Tunjukkan ini ke kru station",
  cardCode: "Kode kartu",
  footBookmark: "Simpan halaman ini: ini kartu stempelmu.",
  lostIt: "Hilang?",

  recoverTitle: "Cari kartu saya",
  recoverBody: "Masukkan email yang kamu pakai saat daftar. Kami akan mengirim link masuk.",
  recoverSend: "Kirim link masuk",
  recoverSent:
    "Jika email itu terdaftar, link masuk sedang dikirim. Link hanya bisa dipakai sekali dan berlaku 15 menit.",
  linkExpired: "Link ini sudah kedaluwarsa atau sudah dipakai.",
  notFound: "Kartu tidak ditemukan",
  notFoundBody: "Link ini tidak cocok dengan kartu stempel mana pun.",
};

export function t(lang: Lang): Dict {
  return lang === "id" ? id : en;
}
