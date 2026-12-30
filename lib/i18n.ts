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
  signIn: "Sign in",
  back: "Back",

  howItWorks: "How it works",
  step1: "Sign in with Google",
  step1Body: "Pick a nickname and your stamp card opens. No app, no new password.",
  step2: "Tap the tag at each station",
  step2Body: (n: number) => `${n} stations, any order. Each stamp unlocks a coach's card.`,
  step3: "Claim your prizes",
  step3Body: "Prizes unlock as your card fills. Collect them at the prize booth.",

  welcome: "Welcome",
  registerLede: (n: number) =>
    `Collect a stamp at each of the ${n} stations, in any order you like, and unlock prizes along the way.`,
  continueGoogle: "Continue with Google",
  googleNote: "New here or coming back: use the same button. We only receive an account ID, not your email, name or photo.",
  almostThere: "Almost there",
  nicknameLede: "Pick a nickname for your stamp card.",
  inAppTitle: "Open this page in Safari or Chrome",
  inAppBody: "Google sign-in doesn't work inside this app. Copy the link, then paste it into Safari or Chrome.",
  otherAccount: "Use a different Google account",
  copyLink: "Copy link",
  errCancelled: "Sign-in was cancelled. Tap the button to try again.",
  errSignIn: "Sign-in didn't finish. Please try again, or ask the crew.",
  name: "Nickname",
  namePh: "What should we call you?",
  goal: "Your HYROX goal",
  goals: {
    first: "My first race",
    faster: "A faster time",
    curious: "Just curious",
  },
  consent: "I agree that my Google account ID, nickname, browser ID, answers and activity at this event are used to run it, and deleted afterwards.",
  submit: "Get my stamp card",
  submitting: "Creating your card…",
  privacyNote: "We never see your email, Google name, photo or password.",
  errName: "Please enter a nickname, 2 to 40 characters.",
  errConsent: "Please tick the box to agree.",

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
  footSignIn: "On another phone or browser? Sign in with the same Google account to open this card.",
  signOut: "Not you? Sign out",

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
  signIn: "Masuk",
  back: "Kembali",

  howItWorks: "Cara main",
  step1: "Masuk dengan Google",
  step1Body: "Pilih nama panggilan dan kartu stempelmu terbuka. Tanpa aplikasi, tanpa password baru.",
  step2: "Tempelkan ponsel di tag setiap station",
  step2Body: (n: number) => `${n} station, urutan bebas. Setiap stempel membuka kartu pelatih.`,
  step3: "Ambil hadiahmu",
  step3Body: "Hadiah terbuka seiring kartumu terisi. Ambil di booth hadiah.",

  welcome: "Selamat datang",
  registerLede: (n: number) =>
    `Kumpulkan stempel di ${n} station, dengan urutan bebas, dan buka hadiah di sepanjang jalan.`,
  continueGoogle: "Lanjutkan dengan Google",
  googleNote: "Baru atau kembali lagi: pakai tombol yang sama. Kami hanya menerima ID akun, bukan email, nama, atau fotomu.",
  almostThere: "Sedikit lagi",
  nicknameLede: "Pilih nama panggilan untuk kartu stempelmu.",
  inAppTitle: "Buka halaman ini di Safari atau Chrome",
  inAppBody: "Masuk dengan Google tidak bisa dilakukan di dalam aplikasi ini. Salin link-nya, lalu tempel di Safari atau Chrome.",
  otherAccount: "Pakai akun Google lain",
  copyLink: "Salin link",
  errCancelled: "Proses masuk dibatalkan. Ketuk tombolnya untuk mencoba lagi.",
  errSignIn: "Proses masuk belum selesai. Coba lagi, atau tanya ke kru.",
  name: "Nama panggilan",
  namePh: "Mau dipanggil siapa?",
  goal: "Target HYROX kamu",
  goals: {
    first: "Race pertama saya",
    faster: "Waktu lebih cepat",
    curious: "Penasaran saja",
  },
  consent: "Saya setuju ID akun Google, nama panggilan, ID browser, jawaban, dan aktivitas saya di acara ini dipakai untuk menjalankan acara, dan dihapus setelahnya.",
  submit: "Ambil kartu stempel",
  submitting: "Membuat kartumu…",
  privacyNote: "Kami tidak pernah melihat email, nama Google, foto, atau password kamu.",
  errName: "Silakan isi nama panggilan, 2 sampai 40 karakter.",
  errConsent: "Silakan centang kotak persetujuan.",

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
  footSignIn: "Pindah ponsel atau browser? Masuk dengan akun Google yang sama untuk membuka kartu ini.",
  signOut: "Bukan kamu? Keluar",

  notFound: "Kartu tidak ditemukan",
  notFoundBody: "Link ini tidak cocok dengan kartu stempel mana pun.",
};

export function t(lang: Lang): Dict {
  return lang === "id" ? id : en;
}
