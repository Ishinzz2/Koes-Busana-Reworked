"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Bahasa = "id" | "en";

type KonteksBahasa = {
  bahasa: Bahasa;
  setBahasa: (b: Bahasa) => void;
  t: (id: string, en: string) => string;
};

const Ctx = createContext<KonteksBahasa>({
  bahasa: "id",
  setBahasa: () => {},
  t: (id) => id,
});

export function useBahasa() {
  return useContext(Ctx);
}

/** Kamus terjemahan frasa/kalimat utama situs Koes Busana (ID -> EN). */
const KAMUS_EN: Record<string, string> = {
  // Navigasi & Kategori
  "Pria": "Men",
  "Wanita": "Women",
  "Anak": "Kids",
  "Seragam": "Uniform",
  "Koleksi": "Collection",
  "Layanan": "Services",
  "Beranda": "Home",
  "Katalog": "Catalog",
  "Kategori": "Categories",
  "Favorit": "Favorites",
  "Wishlist": "Favorites",
  "Keranjang": "Bag",
  "Akun": "Account",
  "Akun saya": "My account",
  "Masuk": "Sign in",
  "Daftar": "Register",
  "Keluar": "Sign out",
  "Jelajahi": "Explore",
  "Informasi": "Information",
  "Kontak": "Contact",
  "Tentang kami": "About us",
  "Panduan ukuran": "Size guide",
  "Lokasi toko": "Store location",
  "Syarat dan ketentuan": "Terms and conditions",
  "Kebijakan privasi": "Privacy policy",
  "Langsung ke isi": "Skip to content",

  // Hero & Beranda
  "Busana pilihan, sentuhan personal": "Curated attire, personal touch",
  "Temukan busana yang pas untuk setiap cerita.": "Find the perfect attire for every story.",
  "Koes Busana melayani jahit custom dengan hasil rapi dan harga yang disepakati lebih dulu. Pilih model, siapkan ukuran, dan pesan langsung dari situs ini.":
    "Koes Busana offers custom tailoring with neat craftsmanship and upfront pricing. Choose a model, prepare your measurements, and order directly from this site.",
  "Mulai pemesanan": "Start ordering",
  "Lihat katalog": "View catalog",
  "Belanja berdasarkan kategori": "Shop by category",
  "Temukan model yang sesuai kebutuhanmu dari kategori yang tersedia di Koes Busana.":
    "Find models that suit your needs from the categories available at Koes Busana.",
  "Koleksi terbaru": "Latest collection",
  "Model pilihan yang siap dipesan, lengkap dengan harga dan pilihan ukuran.":
    "Curated models ready to order, complete with pricing and size options.",
  "Lihat semua": "View all",
  "Di balik jahitan": "Behind the seams",
  "Lihat bagaimana busanamu dijahit": "See how your garment is tailored",
  "Lihat produk di video": "View product in video",
  "Jahit custom": "Custom tailoring",
  "Siap membuat pesanan custom?": "Ready to place a custom order?",
  "Mulai dari memilih kebutuhan, lalu kirim ukuranmu. Kami bantu wujudkan model yang kamu inginkan.":
    "Start by choosing your needs, then send your measurements. We help bring your desired model to life.",
  "Pilih model atau kirim referensi": "Choose a model or send a reference",
  "Isi ukuran badan": "Fill in body measurements",
  "Sepakati harga & bayar DP": "Agree on price & pay deposit",
  "Pantau proses hingga selesai": "Track progress until completion",
  "Harga konsultasi": "Consult for price",
  "Konsultasi": "Consult",

  // Footer
  "Busana pilihan, sentuhan personal. Busana berkualitas dengan jahitan terbaik untuk setiap momen berharga.":
    "Curated attire, personal touch. Quality garments with fine tailoring for every cherished moment.",
  "© Koes Busana · Katalog dan jahit busana custom": "© Koes Busana · Catalog and custom tailoring",
  "Kualitas jahitan, kenyamanan, dan detail yang bertahan lama.":
    "Fine craftsmanship, comfort, and details built to last.",

  // Katalog & Pencarian
  "Katalog busana": "Fashion catalog",
  "Semua model Koes Busana yang bisa dipesan, lengkap dengan harga dan ukuran.":
    "All Koes Busana models available to order, complete with prices and sizes.",
  "Cari produk": "Search products",
  "Cari busana": "Search catalog",
  "Semua": "All",
  "Urutkan": "Sort by",
  "Terbaru": "Newest",
  "Harga terendah": "Lowest price",
  "Harga tertinggi": "Highest price",
  "Belum ada produk": "No products yet",
  "Kembali ke katalog": "Back to catalog",
  "Kembali ke Beranda": "Back to Home",

  // Form Pemesanan (Tahap 1 & 2)
  "Form pemesanan": "Order form",
  "Form Pemesanan": "Order Form",
  "Lengkapi informasi kontak dan pengantaran Anda, atau konsultasikan ukuran custom via WhatsApp.":
    "Complete your contact and shipping information, or consult custom measurements via WhatsApp.",
  "Metode & pembayaran": "Method & payment",
  "Periksa kembali data pengiriman, pilih skema serta metode pembayaran, lalu selesaikan transaksi.":
    "Review your shipping details, choose a payment scheme and method, then complete the transaction.",
  "Data & Pengantaran": "Details & Shipping",
  "Metode & Bayar": "Method & Payment",
  "Model dipilih": "Selected models",
  "Pilih model": "Choose model",
  "Ubah / tambah model": "Edit / add model",
  "Tutup katalog": "Close catalog",
  "Pengantaran": "Shipping",
  "Nama depan": "First name",
  "Nama belakang": "Last name",
  "Alamat lengkap": "Full address",
  "Apartemen, suite, patokan, dsb. (opsional)": "Apartment, suite, landmark, etc. (optional)",
  "Kota / Kabupaten": "City / Regency",
  "Kecamatan": "District",
  "Provinsi": "Province",
  "Kode pos": "Postal code",
  "Nomor telepon / WhatsApp": "Phone / WhatsApp number",
  "Kirimi saya email berita, promo, dan update status pesanan":
    "Email me with news, offers, and order status updates",
  "Simpan informasi ini untuk pemesanan berikutnya":
    "Save this information for next time",
  "Metode pengiriman": "Shipping method",
  "Kirim ke alamat (Ekspedisi Reguler)": "Ship to address (Regular Courier)",
  "Ambil langsung di butik Koes Busana": "Pick up at Koes Busana boutique",
  "Gratis": "Free",
  "Cara menentukan ukuran": "How to set your size",
  "Pilih satu. Berlaku untuk semua model di pesanan ini.": "Choose one. It applies to every model in this order.",
  "Ukuran standar": "Standard size",
  "Ukuran badan sendiri": "My own measurements",
  "Diukur di tempat jahit": "Measured at the tailor shop",
  "Tanggal datang": "Visit date",
  "Jam datang": "Visit time",
  "Catatan jahit (opsional)": "Tailoring notes (optional)",
  "Konfirmasi pesanan": "Confirm order",
  "Konfirmasi Pesanan": "Confirm Order",
  "Kirim pesanan": "Place order",
  "Periksa lagi": "Review again",
  "Alamat penagihan": "Billing address",
  "Sama dengan alamat pengiriman": "Same as shipping address",
  "Pakai alamat penagihan lain": "Use a different billing address",
  "Lanjut ke Metode Pembayaran": "Continue to Payment Method",
  "Ketentuan dan kebijakan": "Terms and policies",
  "Butuh ukuran khusus, ganti bahan, atau model custom?":
    "Need custom sizing, different fabric, or a bespoke design?",
  "Konsultasi Custom via WhatsApp": "Custom Consultation via WhatsApp",
  "Anda akan diarahkan langsung ke chat WhatsApp penjahit Koes Busana.":
    "You will be redirected directly to our Koes Busana tailor on WhatsApp.",
  "Kode diskon": "Discount code",
  "Pakai": "Apply",
  "Subtotal": "Subtotal",
  "Subtotal produk": "Product subtotal",
  "Estimasi jahit / persiapan": "Estimated tailoring / prep",
  "Estimasi pengerjaan": "Estimated turnaround",
  "Pengiriman": "Shipping",
  "Masukkan alamat pengiriman": "Enter shipping address",
  "Ringkasan invoice": "Invoice summary",
  "Skema pembayaran": "Payment scheme",
  "Pilih metode pembayaran": "Choose payment method",
  "Bayar Lunas (100%)": "Pay in Full (100%)",
  "Bayar DP (50%)": "Pay Deposit (50%)",
  "Total": "Total",
  "Total bayar": "Total due",
  "Ubah": "Change",
  "Kirim ke": "Ship to",
  "Kembali ke Data & Pengantaran": "Back to Details & Shipping",
  "Batalkan pesanan": "Cancel order",
  "Jaminan Penjahitan Koes Busana": "Koes Busana Tailoring Guarantee",
  "Progres jahitan (pemotongan kain, penjahitan, hingga resi kirim) akan dikirimkan otomatis melalui WhatsApp Anda.":
    "Tailoring progress (fabric cutting, sewing, and tracking number) will be sent automatically via WhatsApp.",

  // Instruksi Pembayaran
  "Selesaikan Pembayaran": "Complete Payment",
  "Salin Nominal": "Copy Amount",
  "Salin Nomor": "Copy Number",
  "Tersalin": "Copied",
  "Ganti Metode Pembayaran": "Change Payment Method",
  "Pembayaran Selesai!": "Payment Complete!",
  "Pantau Pesanan Saya": "Track My Order",
};

const KAMUS_REGEX: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^Konfirmasi & Bayar — (.+)$/, (m) => `Confirm & Pay — ${m[1]}`],
  [/^(\d+)\s+model\s*·\s*(\d+)\s+potong$/, (m) => `${m[1]} model(s) · ${m[2]} item(s)`],
  [/^Ukuran\s+(.+)$/, (m) => `Size ${m[1]}`],
  [/^(\d+)\s*–\s*(\d+)\s*hari kerja$/, (m) => `${m[1]} – ${m[2]} business days`],
];

function terjemahkanTeks(asli: string): string {
  const rapih = asli.replace(/\s+/g, " ").trim();
  if (!rapih) return asli;
  const langsung = KAMUS_EN[rapih];
  if (langsung) {
    return asli.replace(rapih, langsung);
  }
  for (const [pola, fn] of KAMUS_REGEX) {
    const cocok = rapih.match(pola);
    if (cocok) return asli.replace(rapih, fn(cocok));
  }
  return asli;
}

const teksAsli = new WeakMap<Text, string>();

function terapkanBahasaDom(bahasa: Bahasa) {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent) return NodeFilter.FILTER_REJECT;
      const tag = parent.tagName;
      if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT") {
        return NodeFilter.FILTER_REJECT;
      }
      if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  const nodes: Text[] = [];
  let n: Node | null;
  while ((n = walker.nextNode())) {
    nodes.push(n as Text);
  }

  for (const node of nodes) {
    if (bahasa === "en") {
      if (!teksAsli.has(node)) {
        teksAsli.set(node, node.nodeValue ?? "");
      }
      const orig = teksAsli.get(node) ?? "";
      const baru = terjemahkanTeks(orig);
      if (baru !== node.nodeValue) {
        node.nodeValue = baru;
      }
    } else if (teksAsli.has(node)) {
      const orig = teksAsli.get(node) ?? "";
      if (node.nodeValue !== orig) {
        node.nodeValue = orig;
      }
    }
  }
}

export function BahasaProvider({ children }: { children: ReactNode }) {
  const [bahasa, setBahasaState] = useState<Bahasa>("id");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("koes-lang");
      if (saved === "en" || saved === "id") {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setBahasaState(saved);
        document.documentElement.lang = saved;
      }
    } catch {
      // Abaikan jika storage tidak tersedia.
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = bahasa;
    terapkanBahasaDom(bahasa);

    if (bahasa !== "en") return;
    let frame = 0;
    const obs = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => terapkanBahasaDom("en"));
    });
    obs.observe(document.body, { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(frame);
      obs.disconnect();
    };
  }, [bahasa]);

  const setBahasa = (b: Bahasa) => {
    setBahasaState(b);
    document.documentElement.lang = b;
    try {
      localStorage.setItem("koes-lang", b);
    } catch {
      // Abaikan jika storage diblokir.
    }
  };

  return (
    <Ctx.Provider value={{ bahasa, setBahasa, t: (id, en) => (bahasa === "en" ? en : id) }}>
      {children}
    </Ctx.Provider>
  );
}
