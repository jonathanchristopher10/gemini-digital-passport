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
  kicker: "Booth stamp challenge",
  headline: (n: number) => `${EN_NUMBERS[n] ?? n} booths. One stronger you.`,
  cta: "Get started",
  openCard: "Open my stamp card",
  alreadyStarted: "Already started?",
  signIn: "Sign in",
  back: "Back",

  howItWorks: "How it works",
  step1: "Sign in with Google",
  step1Body: "One tap and your stamp card opens. No app, no new password.",
  step2: "Tap the tag at each booth",
  step2Body: (n: number) => `${n} booths, any order.`,
  step3: "Claim your prizes",
  step3Body: "Prizes unlock as your card fills. Collect them at the prize booth.",

  welcome: "Welcome",
  registerLede: (n: number) =>
    `Collect a stamp at each of the ${n} booths, in any order you like, and unlock prizes along the way.`,
  continueGoogle: "Continue with Google",
  googleNote: "New here or coming back: use the same button. We only receive an account ID, not your email, name or photo.",
  inAppTitle: "Open this page in Safari or Chrome",
  inAppBody: "Google sign-in doesn't work inside this app. Copy the link, then paste it into Safari or Chrome.",
  copyLink: "Copy link",
  errCancelled: "Sign-in was cancelled. Tap the button to try again.",
  errSignIn: "Sign-in didn't finish. Please try again, or ask the crew.",

  yourProgress: "Your progress",
  challengeComplete: "Challenge complete",
  stampsCollected: (n: number): string => (n === 1 ? "Stamp collected" : "Stamps collected"),
  tapStampHint: "Tap a stamp to see where its booth is.",
  howToCollect: "How to collect a stamp",
  androidTitle: "On Android",
  androidSteps: [
    "Open Settings and search for “NFC”.",
    "Turn NFC on.",
    "Keep your phone unlocked and hold its back against the stamp at the booth.",
    "If a link pops up, tap it to get your stamp.",
  ],
  iosTitle: "On iPhone",
  iosSteps: [
    "Keep your phone unlocked, with the screen on.",
    "Hold the top of your iPhone near the stamp at the booth.",
    "Tap the notification that appears to get your stamp.",
  ],
  noNfc: "Phone doesn't support NFC",
  showQrTitle: "Show your QR",
  qrSteps: [
    "Show this QR to the booth usher.",
    "Let the usher scan it and add your stamp.",
    "Tap “Refresh my card”. Your stamp will be there.",
  ],
  refreshCard: "Refresh my card",
  refreshing: "Checking…",
  noNewStamp: "No new stamp yet. Ask the usher if they've added it, then refresh again.",
  backToGuide: "Back to the NFC steps",
  boothLocation: "Booth location",
  mapSoon: "Map coming soon",
  locationSoon: "We'll show the exact spot here before the event.",
  alreadyStamped: "You already have this stamp.",
  close: "Close",
  copied: "Copied!",

  prizes: "Your prizes",
  tierAt: (n: number): string => (n === 1 ? "At 1 stamp" : `At ${n} stamps`),
  openPrompts: "Open",
  claim: "Claim",
  claimFailed: "Couldn't open it. Try again.",
  stampsHeading: (n: number): string => (n === 1 ? "1 stamp collected" : `${n} stamps collected`),
  unlocked: (prize: string) => `You've unlocked ${prize}`,
  voucherHint: "Please present your voucher to our usher to redeem your gift at your selected Gemini booth.",
  notScanned: "Not collected yet. Ask the usher to scan the barcode.",
  promptBank: "Prompt bank",
  promptBankSoon: "Your prompt collection is on its way.",
  promptN: (n: number) => `Prompt ${n}`,
  promptPlaceholder: "Coming soon",
  tierClaimed: "Collected",
  tierSoldOut: "All gone",
  revealCode: "Show my code",
  yourCode: "Your code",

  qrTitle: "Your QR",
  qrStation: "Tag not working? Show this to the booth usher",
  cardCode: "Card code",
  footSignIn: "On another phone or browser? Sign in with the same Google account to open this card.",
  signOut: "Not you? Sign out",

  notFound: "Card not found",
  notFoundBody: "This link doesn't match a stamp card.",
};

export type Dict = typeof en;

const id: Dict = {
  appName: "HYROX Stamp Challenge",
  kicker: "Tantangan stempel booth",
  headline: (n: number) => `${ID_NUMBERS[n] ?? n} booth. Satu kamu yang lebih tangguh.`,
  cta: "Mulai",
  openCard: "Buka kartu stempel saya",
  alreadyStarted: "Sudah mulai?",
  signIn: "Masuk",
  back: "Kembali",

  howItWorks: "Cara main",
  step1: "Masuk dengan Google",
  step1Body: "Sekali ketuk dan kartu stempelmu terbuka. Tanpa aplikasi, tanpa password baru.",
  step2: "Tempelkan ponsel di tag setiap booth",
  step2Body: (n: number) => `${n} booth, urutan bebas.`,
  step3: "Ambil hadiahmu",
  step3Body: "Hadiah terbuka seiring kartumu terisi. Ambil di booth hadiah.",

  welcome: "Selamat datang",
  registerLede: (n: number) =>
    `Kumpulkan stempel di ${n} booth, dengan urutan bebas, dan buka hadiah di sepanjang jalan.`,
  continueGoogle: "Lanjutkan dengan Google",
  googleNote: "Baru atau kembali lagi: pakai tombol yang sama. Kami hanya menerima ID akun, bukan email, nama, atau fotomu.",
  inAppTitle: "Buka halaman ini di Safari atau Chrome",
  inAppBody: "Masuk dengan Google tidak bisa dilakukan di dalam aplikasi ini. Salin link-nya, lalu tempel di Safari atau Chrome.",
  copyLink: "Salin link",
  errCancelled: "Proses masuk dibatalkan. Ketuk tombolnya untuk mencoba lagi.",
  errSignIn: "Proses masuk belum selesai. Coba lagi, atau tanya ke kru.",

  yourProgress: "Progresmu",
  challengeComplete: "Tantangan selesai",
  stampsCollected: () => "Stempel terkumpul",
  tapStampHint: "Ketuk stempel untuk melihat lokasi booth-nya.",
  howToCollect: "Cara dapat stempel",
  androidTitle: "Di Android",
  androidSteps: [
    "Buka Setelan dan cari “NFC”.",
    "Nyalakan NFC.",
    "Pastikan ponsel tidak terkunci, lalu tempelkan bagian belakangnya ke stempel di booth.",
    "Kalau muncul link, ketuk untuk mendapat stempelmu.",
  ],
  iosTitle: "Di iPhone",
  iosSteps: [
    "Pastikan ponsel tidak terkunci dan layarnya menyala.",
    "Dekatkan bagian atas iPhone ke stempel di booth.",
    "Ketuk notifikasi yang muncul untuk mendapat stempelmu.",
  ],
  noNfc: "Ponsel tidak mendukung NFC",
  showQrTitle: "Tunjukkan QR kamu",
  qrSteps: [
    "Tunjukkan QR ini ke usher booth.",
    "Biarkan usher memindainya dan menambahkan stempelmu.",
    "Ketuk “Perbarui kartu saya”. Stempelmu akan muncul.",
  ],
  refreshCard: "Perbarui kartu saya",
  refreshing: "Mengecek…",
  noNewStamp: "Belum ada stempel baru. Tanyakan ke usher apakah sudah ditambahkan, lalu perbarui lagi.",
  backToGuide: "Kembali ke langkah NFC",
  boothLocation: "Lokasi booth",
  mapSoon: "Peta segera hadir",
  locationSoon: "Lokasi persisnya akan kami tampilkan di sini sebelum acara.",
  alreadyStamped: "Kamu sudah punya stempel ini.",
  close: "Tutup",
  copied: "Tersalin!",

  prizes: "Hadiahmu",
  tierAt: (n: number) => `Di ${n} stempel`,
  openPrompts: "Buka",
  claim: "Klaim",
  claimFailed: "Gagal dibuka. Coba lagi.",
  stampsHeading: (n: number) => `${n} stempel terkumpul`,
  unlocked: (prize: string) => `Kamu mendapatkan ${prize}`,
  voucherHint: "Tunjukkan voucher ini ke usher kami untuk menukar hadiahmu di booth Gemini pilihanmu.",
  notScanned: "Belum diambil. Minta usher memindai barcode-nya.",
  promptBank: "Bank prompt",
  promptBankSoon: "Koleksi prompt kamu segera hadir.",
  promptN: (n: number) => `Prompt ${n}`,
  promptPlaceholder: "Segera hadir",
  tierClaimed: "Sudah diambil",
  tierSoldOut: "Habis",
  revealCode: "Tampilkan kode saya",
  yourCode: "Kode kamu",

  qrTitle: "QR kamu",
  qrStation: "Tag tidak berfungsi? Tunjukkan ini ke usher booth",
  cardCode: "Kode kartu",
  footSignIn: "Pindah ponsel atau browser? Masuk dengan akun Google yang sama untuk membuka kartu ini.",
  signOut: "Bukan kamu? Keluar",

  notFound: "Kartu tidak ditemukan",
  notFoundBody: "Link ini tidak cocok dengan kartu stempel mana pun.",
};

export function t(lang: Lang): Dict {
  return lang === "id" ? id : en;
}
