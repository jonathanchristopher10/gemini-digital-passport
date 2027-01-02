/**
 * Guest-facing text in English and Bahasa Indonesia. Staff screens are
 * English only.
 */

export type Lang = "en" | "id";

export const isLang = (v: unknown): v is Lang => v === "en" || v === "id";

/** One step of a guide. The middle part is bold. */
export type Step = [before: string, bold?: string, after?: string];

const en = {
  appName: "Digital Passport",
  back: "Back",
  done: "Done",
  gotIt: "Got it",

  signInLede: "Sign in and start collecting stamps",
  signInGoogle: "Sign in with Google",
  signIn: "Sign in",
  googleNote: "We only receive an account ID, not your email, name or photo.",
  inAppTitle: "Open this page in Safari or Chrome",
  inAppBody: "Google sign-in doesn't work inside this app. Copy the link, then paste it into Safari or Chrome.",
  copyLink: "Copy link",
  copied: "Copied!",
  errCancelled: "Sign-in was cancelled. Tap the button to try again.",
  errSignIn: "Sign-in didn't finish. Please try again, or ask our usher.",

  howItWorks: "How it works",
  howLede: "Three steps to get a stamp",
  how1: "Play at any booth",
  how2: "Tap your phone on our usher’s card",
  how3: "Get your stamp",
  explore: "Explore Booth",

  fillPaw: "Fill the paw",
  pawComplete: "Paw complete!",
  progress: (done: number, total: number): string => {
    const left = total - done;
    const cheer =
      left === 0 ? "" : left === 1 ? ". One more to go!" : done * 2 === total ? ". Halfway there!" : ". Tap a zone to find it";
    return `${done} of ${total} stamps${cheer}`;
  },
  padText: "Complete a booth activity, then tap your phone with our usher to get a stamp.",
  tapNotWorking: "Tap not working?",
  completeHint: "Paw complete. Show this to our usher",
  stampLabel: (name: string, stamped: boolean) => `${name}, ${stamped ? "stamp collected, " : ""}show map`,

  locationSoon: "Location to be confirmed",
  sampleMap: "Sample map",
  mapLabel: "Sample venue map with the four booths",

  rewards: "Rewards",
  nextReward: (n: number, prize: string) => `${n} more ${n === 1 ? "stamp" : "stamps"} to unlock ${prize}`,
  allUnlocked: "All rewards unlocked",
  atStamps: (n: number): string => (n === 1 ? "1 stamp" : `${n} stamps`),
  locked: "Locked",
  open: "Open",
  claim: "Claim",
  claimed: "Claimed",
  soldOut: "All gone",
  soldOutBody: (prize: string) => `${prize} has run out`,
  whileStocksLast: "Swag gifts are available on a first come, first served basis, while stocks last.",

  stampsCollected: (n: number): string => (n === 1 ? "1 stamp collected" : `${n} stamps collected`),
  unlocked: (prize: string) => `You’ve unlocked ${prize}`,
  openPrompts: "Open Prompt Collection",
  keepExploring: "Keep exploring",
  stampsReward: (n: number): string => (n === 1 ? "1 stamp reward" : `${n} stamps reward`),
  claimNote: "Please show your QR code to our usher to redeem your gift at your selected Gemini booth.",
  passportCode: (code: string) => `Passport ${code}`,
  qrLabel: "Your Digital Passport QR code, for our usher to scan",
  newCodeIn: (seconds: number) => `New code in ${seconds}s`,
  newCodeSoon: "Getting a new code",
  qrLoading: "Loading your QR code",
  qrOffline: "No connection. Your QR code will come back once you have signal.",

  alreadyTitle: "Already collected",
  alreadyBody: (booth: string) => `You already have the ${booth} stamp. Nothing went wrong.`,

  androidTitle: "Turn on NFC",
  androidSteps: [
    ["Open your phone’s ", "Settings", "."],
    ["Search for ", "NFC", "."],
    ["Turn ", "NFC ON", "."],
    ["Keep your phone unlocked and ready to tap!"],
  ] as Step[],
  iosTitle: "Try tapping again",
  iosSteps: [
    ["Keep your phone unlocked and ready to tap!"],
    ["Hold the ", "top", " of your phone near the card."],
    ["Tap the ", "pop-up", " when it shows."],
  ] as Step[],
  tryAgain: "Try again",
  noNfc: "Phone doesn’t support NFC?",
  yourQr: "Your passport QR code",
  qrSteps: [
    ["Show this Digital Passport QR code to our usher."],
    ["Let the usher scan your QR code."],
    ["Your stamp is added automatically."],
  ] as Step[],

  promptsSoon: "The prompts will be added here soon",
  promptN: (n: number) => `Prompt ${n}`,
  comingSoon: "Coming soon",

  signOut: "Not you? Sign out",
  notFound: "Passport not found",
  notFoundBody: "This link doesn't match a Digital Passport.",

  tagUnknown: "Card not recognised",
  tagUnknownBody: "This card isn't part of the event, or it was replaced. Please ask our usher.",
  boothClosed: "No stamps here right now",
  boothClosedBody: "This booth isn't giving stamps at the moment. Try another booth, in any order you like.",
  openPassport: "Open my passport",
};

export type Dict = typeof en;

const id: Dict = {
  appName: "Digital Passport",
  back: "Kembali",
  done: "Selesai",
  gotIt: "Oke",

  signInLede: "Masuk dan mulai kumpulkan stempel",
  signInGoogle: "Masuk dengan Google",
  signIn: "Masuk",
  googleNote: "Kami hanya menerima ID akun, bukan email, nama, atau fotomu.",
  inAppTitle: "Buka halaman ini di Safari atau Chrome",
  inAppBody: "Masuk dengan Google tidak bisa dilakukan di dalam aplikasi ini. Salin link-nya, lalu tempel di Safari atau Chrome.",
  copyLink: "Salin link",
  copied: "Tersalin!",
  errCancelled: "Proses masuk dibatalkan. Ketuk tombolnya untuk mencoba lagi.",
  errSignIn: "Proses masuk belum selesai. Coba lagi, atau tanya usher kami.",

  howItWorks: "Cara main",
  howLede: "Tiga langkah untuk dapat stempel",
  how1: "Main di booth mana saja",
  how2: "Tempelkan ponselmu ke kartu usher kami",
  how3: "Dapatkan stempelmu",
  explore: "Jelajahi Booth",

  fillPaw: "Lengkapi tapaknya",
  pawComplete: "Tapak lengkap!",
  progress: (done, total) => {
    const left = total - done;
    const cheer =
      left === 0 ? "" : left === 1 ? ". Satu lagi!" : done * 2 === total ? ". Sudah setengah jalan!" : ". Ketuk zona untuk lokasinya";
    return `${done} dari ${total} stempel${cheer}`;
  },
  padText: "Selesaikan aktivitas di booth, lalu tempelkan ponselmu ke usher kami.",
  tapNotWorking: "Tap tidak berhasil?",
  completeHint: "Tapak lengkap. Tunjukkan ke usher kami",
  stampLabel: (name, stamped) => `${name}, ${stamped ? "stempel sudah didapat, " : ""}lihat peta`,

  locationSoon: "Lokasi akan dikonfirmasi",
  sampleMap: "Contoh peta",
  mapLabel: "Contoh peta lokasi keempat booth",

  rewards: "Hadiah",
  nextReward: (n, prize) => `${n} stempel lagi untuk membuka ${prize}`,
  allUnlocked: "Semua hadiah terbuka",
  atStamps: (n) => `${n} stempel`,
  locked: "Terkunci",
  open: "Buka",
  claim: "Klaim",
  claimed: "Sudah diklaim",
  soldOut: "Habis",
  soldOutBody: (prize) => `${prize} sudah habis`,
  whileStocksLast: "Hadiah diberikan berdasarkan urutan kedatangan, selama persediaan masih ada.",

  stampsCollected: (n) => `${n} stempel terkumpul`,
  unlocked: (prize) => `Kamu membuka ${prize}`,
  openPrompts: "Buka Koleksi Prompt",
  keepExploring: "Lanjut jelajah",
  stampsReward: (n) => `Hadiah ${n} stempel`,
  claimNote: "Tunjukkan QR code ini ke usher kami untuk menukar hadiahmu di booth Gemini pilihanmu.",
  passportCode: (code) => `Passport ${code}`,
  qrLabel: "QR code Digital Passport kamu, untuk dipindai usher kami",
  newCodeIn: (seconds) => `Kode baru dalam ${seconds} detik`,
  newCodeSoon: "Mengambil kode baru",
  qrLoading: "Memuat QR code kamu",
  qrOffline: "Tidak ada koneksi. QR code kamu akan muncul lagi setelah ada sinyal.",

  alreadyTitle: "Sudah didapat",
  alreadyBody: (booth) => `Kamu sudah punya stempel ${booth}. Tidak ada yang salah.`,

  androidTitle: "Nyalakan NFC",
  androidSteps: [
    ["Buka ", "Setelan", " di ponselmu."],
    ["Cari ", "NFC", "."],
    ["", "Nyalakan NFC", "."],
    ["Pastikan ponselmu tidak terkunci dan siap ditempelkan!"],
  ],
  iosTitle: "Coba tempelkan lagi",
  iosSteps: [
    ["Pastikan ponselmu tidak terkunci dan siap ditempelkan!"],
    ["Dekatkan ", "bagian atas", " ponselmu ke kartu."],
    ["Ketuk ", "notifikasi", " yang muncul."],
  ],
  tryAgain: "Coba lagi",
  noNfc: "Ponsel tidak mendukung NFC?",
  yourQr: "QR code passport kamu",
  qrSteps: [
    ["Tunjukkan QR code Digital Passport ini ke usher kami."],
    ["Biarkan usher memindai QR code kamu."],
    ["Stempelmu otomatis ditambahkan."],
  ],

  promptsSoon: "Prompt akan segera ditambahkan di sini",
  promptN: (n) => `Prompt ${n}`,
  comingSoon: "Segera hadir",

  signOut: "Bukan kamu? Keluar",
  notFound: "Passport tidak ditemukan",
  notFoundBody: "Link ini tidak cocok dengan Digital Passport mana pun.",

  tagUnknown: "Kartu tidak dikenali",
  tagUnknownBody: "Kartu ini bukan bagian dari acara, atau sudah diganti. Silakan tanya usher kami.",
  boothClosed: "Belum ada stempel di sini",
  boothClosedBody: "Booth ini sedang tidak memberikan stempel. Coba booth lain, urutannya bebas.",
  openPassport: "Buka passport saya",
};

export function t(lang: Lang): Dict {
  return lang === "id" ? id : en;
}
