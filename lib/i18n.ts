/**
 * Guest-facing text in English and Bahasa Indonesia. Staff screens are
 * English only.
 */

export type Lang = "en" | "id";

export const isLang = (v: unknown): v is Lang => v === "en" || v === "id";

const en = {
  appName: "Gemini Digital Passport",
  heroTitle: "Collect stamps. Unlock Gemini.",
  kicker: "Booth stamp challenge",
  heroBody:
    "Visit every booth and tap your phone to collect a stamp. Each stamp unlocks Gemini prompts to try, and prizes along the way.",
  start: "Get my passport",
  openPassport: "Open my passport",
  lostPassport: "Lost your passport?",

  registerTitle: "Get your passport",
  name: "Your name",
  phone: "Phone (WhatsApp)",
  email: "Email",
  interest: "What should Gemini help you with?",
  interests: {
    work: "Work",
    study: "Study",
    business: "My business",
    create: "Creating content",
    life: "Everyday life",
  },
  consent:
    "I agree that my name and email are used to run this event (including emailing me my passport link and a recap) and deleted afterwards.",
  submit: "Create my passport",
  submitting: "Creating…",
  errName: "Please enter your name.",
  errPhone: "That phone number doesn't look right. Example: 0812 3456 789",
  errEmail: "Please enter a valid email address.",
  errConsent: "Please tick the box to agree.",
  errBusy: "Too many tries. Please wait a few minutes, or ask the help desk.",
  alreadyTitle: "You already have a passport",
  alreadyBody: (to: string) =>
    `We sent a login link to ${to}. Open it on this phone to get back to your passport.`,

  hi: (name: string) => `Hi, ${name}`,
  stamps: "Stamps",
  progress: (done: number, total: number) => `${done} of ${total} stamps`,
  nextBooths: "Still to visit",
  allDone: "Passport complete!",
  howToTap: "Ask the usher to tap their card on the top back of your phone.",
  nfcOffHint:
    "Android: turn on NFC in Settings → Connected devices. iPhone XS or newer: nothing to switch on.",

  rewards: "Prizes",
  tierLocked: (n: number) => `Unlocks at ${n} stamps`,
  tierReady: "Ready: show at the prize desk",
  tierClaimed: "Claimed",
  tierSoldOut: "All gone",
  revealCode: "Show my code",
  yourCode: "Your code",
  redeemCodeLabel: "Prize desk code",

  prompts: "Your Gemini prompts",
  promptsEmpty: "Collect your first stamp to unlock prompts.",
  tapStampHint: "Tap a stamp to see its Gemini prompts.",
  boothLocked: "Visit this booth and get its stamp to unlock these prompts.",
  promptCount: (n: number) => (n === 1 ? "1 prompt" : `${n} prompts`),
  close: "Close",
  ultimate: "Ultimate Prompt Bank",
  ultimateLocked: "Collect every stamp to unlock it.",
  copy: "Copy",
  copied: "Copied!",
  openGemini: "Copy & open Gemini",

  recoverTitle: "Find your passport",
  recoverBody: "Enter the email you registered with. We'll send you a login link.",
  recoverSend: "Send login link",
  recoverSent:
    "If that email is registered, a login link is on its way. It works once and expires in 15 minutes.",
  linkExpired: "This link has expired or was already used.",
  linkAgain: "Send a new link",
};

export type Dict = typeof en;

const id: Dict = {
  appName: "Gemini Digital Passport",
  heroTitle: "Kumpulkan stempel. Buka Gemini.",
  kicker: "Tantangan stempel booth",
  heroBody:
    "Kunjungi setiap booth dan tempelkan ponselmu untuk mendapat stempel. Setiap stempel membuka prompt Gemini untuk dicoba, plus hadiah di sepanjang jalan.",
  start: "Ambil paspor saya",
  openPassport: "Buka paspor saya",
  lostPassport: "Paspor hilang?",

  registerTitle: "Ambil paspormu",
  name: "Nama kamu",
  phone: "Nomor HP (WhatsApp)",
  email: "Email",
  interest: "Gemini paling bisa bantu kamu untuk apa?",
  interests: {
    work: "Pekerjaan",
    study: "Belajar",
    business: "Usaha saya",
    create: "Bikin konten",
    life: "Kehidupan sehari-hari",
  },
  consent:
    "Saya setuju nama dan email saya dipakai untuk acara ini (termasuk mengirim link paspor dan ringkasan lewat email) dan dihapus setelahnya.",
  submit: "Buat paspor saya",
  submitting: "Membuat…",
  errName: "Silakan isi nama kamu.",
  errPhone: "Nomor HP sepertinya salah. Contoh: 0812 3456 789",
  errEmail: "Silakan isi alamat email yang valid.",
  errConsent: "Silakan centang kotak persetujuan.",
  errBusy: "Terlalu banyak percobaan. Tunggu beberapa menit, atau tanya ke help desk.",
  alreadyTitle: "Kamu sudah punya paspor",
  alreadyBody: (to: string) =>
    `Kami sudah mengirim link masuk ke ${to}. Buka link itu di ponsel ini untuk kembali ke paspormu.`,

  hi: (name: string) => `Hai, ${name}`,
  stamps: "Stempel",
  progress: (done: number, total: number) => `${done} dari ${total} stempel`,
  nextBooths: "Belum dikunjungi",
  allDone: "Paspor lengkap!",
  howToTap: "Minta usher menempelkan kartunya di bagian atas belakang ponselmu.",
  nfcOffHint:
    "Android: nyalakan NFC di Setelan → Perangkat terhubung. iPhone XS ke atas: tidak perlu menyalakan apa pun.",

  rewards: "Hadiah",
  tierLocked: (n: number) => `Terbuka di ${n} stempel`,
  tierReady: "Siap: tunjukkan di meja hadiah",
  tierClaimed: "Sudah diambil",
  tierSoldOut: "Habis",
  revealCode: "Tampilkan kode saya",
  yourCode: "Kode kamu",
  redeemCodeLabel: "Kode meja hadiah",

  prompts: "Prompt Gemini kamu",
  promptsEmpty: "Kumpulkan stempel pertamamu untuk membuka prompt.",
  tapStampHint: "Ketuk stempel untuk melihat prompt Gemini-nya.",
  boothLocked: "Kunjungi booth ini dan dapatkan stempelnya untuk membuka prompt ini.",
  promptCount: (n: number) => `${n} prompt`,
  close: "Tutup",
  ultimate: "Ultimate Prompt Bank",
  ultimateLocked: "Kumpulkan semua stempel untuk membukanya.",
  copy: "Salin",
  copied: "Tersalin!",
  openGemini: "Salin & buka Gemini",

  recoverTitle: "Temukan paspormu",
  recoverBody: "Masukkan email yang kamu pakai saat daftar. Kami akan mengirim link masuk.",
  recoverSend: "Kirim link masuk",
  recoverSent:
    "Jika email itu terdaftar, link masuk sedang dikirim. Link hanya bisa dipakai sekali dan berlaku 15 menit.",
  linkExpired: "Link ini sudah kedaluwarsa atau sudah dipakai.",
  linkAgain: "Kirim link baru",
};

export function t(lang: Lang): Dict {
  return lang === "id" ? id : en;
}
