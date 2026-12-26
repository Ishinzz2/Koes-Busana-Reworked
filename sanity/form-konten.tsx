import { useState, type CSSProperties } from "react";
import { CircleCheck, CircleDashed, EyeOff, LoaderCircle, OctagonAlert, TriangleAlert } from "lucide-react";
import {
  getPublishedId,
  type DocumentActionComponent,
  type DocumentActionProps,
  type ObjectInputProps,
  type PreviewProps,
} from "sanity";
import { alamatKonten, periksaKonten, statusKonten, type Kekurangan, type StatusKonten } from "../lib/konten";
import { useKeadaanKonten } from "./pengamat-konten";
import { useSlugOtomatis } from "./slug-otomatis";

// Warna tetap, bukan dari tema: harus sama jelasnya di mode terang dan gelap. Semua
// teks putih di atasnya berkontras minimal 4,5 banding 1.
const WARNA: Record<StatusKonten["nada"], string> = {
  hijau: "#17693a",
  oranye: "#a34a00",
  merah: "#b3261e",
  biru: "#1f5fa8",
  abu: "#565d69",
};
const IKON = {
  hijau: CircleCheck,
  oranye: TriangleAlert,
  merah: OctagonAlert,
  biru: LoaderCircle,
  abu: CircleDashed,
};

const tombolTeks: CSSProperties = {
  background: "none",
  border: 0,
  padding: "0.25rem 0",
  color: "inherit",
  font: "inherit",
  textAlign: "left",
  textDecoration: "underline",
  textUnderlineOffset: "0.2em",
  cursor: "pointer",
};

function DaftarKurang({ kurang, onPilih }: { kurang: Kekurangan[]; onPilih?: (k: Kekurangan) => void }) {
  return (
    <ul style={{ margin: "0.25rem 0 0", paddingLeft: "1.25rem", listStyle: "disc" }}>
      {kurang.map((k) => (
        <li key={k.isian}>
          {onPilih ? (
            <button type="button" style={tombolTeks} onClick={() => onPilih(k)}>
              {k.pesan}
            </button>
          ) : (
            k.pesan
          )}
        </li>
      ))}
    </ul>
  );
}

type Isi = { _id?: string; _type?: string; isAvailable?: boolean; slug?: { current?: string } };

/** Formulir konten: papan status yang selalu terlihat di atas, lalu isian biasa. */
export function FormKonten(props: ObjectInputProps) {
  useSlugOtomatis(props);
  const { siap, draf, terbit, tahap } = useKeadaanKonten();
  const isi = (props.value ?? {}) as Isi;
  const tipe = props.schemaType.name;
  const id = getPublishedId(isi._id ?? "");
  const kurang = periksaKonten(tipe, isi);
  const status = statusKonten({
    adaDraf: draf.has(id),
    adaTerbit: terbit.has(id),
    jumlahKurang: kurang.length,
    dijual: isi.isAvailable !== false,
    tahap: tahap.get(id),
  });
  const alamat = status.nada === "hijau" ? alamatKonten(tipe, isi.slug?.current) : null;
  const Ikon = status.singkat === "Disembunyikan" ? EyeOff : IKON[status.nada];

  function keIsian(k: Kekurangan) {
    if (k.grup) props.onFieldGroupSelect(k.grup);
    // Tab yang baru dibuka perlu tergambar dulu sebelum isiannya bisa disorot.
    setTimeout(() => props.onPathFocus([k.isian]), 100);
  }

  return (
    <>
      {siap && (
        <div
          role="status"
          style={{
            position: "sticky",
            top: 0,
            zIndex: 10,
            display: "flex",
            gap: "0.75rem",
            marginBottom: "1.5rem",
            padding: "0.875rem 1rem",
            borderRadius: 8,
            background: WARNA[status.nada],
            color: "#fff",
            fontSize: "0.875rem",
            lineHeight: 1.45,
            boxShadow: "0 2px 10px rgb(0 0 0 / 0.25)",
          }}
        >
          <Ikon aria-hidden size={22} style={{ flexShrink: 0, marginTop: 1 }} />
          <div style={{ minWidth: 0 }}>
            <strong style={{ display: "block", fontSize: "1rem" }}>{status.judul}</strong>
            {status.teks}{" "}
            {alamat && (
              <a href={alamat} target="_blank" rel="noopener noreferrer" style={{ color: "inherit", fontWeight: 600 }}>
                Lihat di website
              </a>
            )}
            {status.nada === "merah" && <DaftarKurang kurang={kurang} onPilih={keIsian} />}
          </div>
        </div>
      )}
      {props.renderDefault(props)}
    </>
  );
}

/** Baris di daftar: titik warna bawaan Studio diganti label yang bisa dibaca. */
export function BarisKonten(props: PreviewProps) {
  const { siap, draf, terbit, tahap } = useKeadaanKonten();
  // Kolom tambahan dari `prepare` di skema ikut terkirim ke komponen ini.
  const { idKonten, disembunyikan, jumlahKurang } = props as PreviewProps & {
    idKonten?: string;
    disembunyikan?: boolean;
    jumlahKurang?: number;
  };
  if (!siap || !idKonten) return props.renderDefault(props);
  const id = getPublishedId(idKonten);
  const status = statusKonten({
    adaDraf: draf.has(id),
    adaTerbit: terbit.has(id),
    jumlahKurang: jumlahKurang ?? 0,
    dijual: !disembunyikan,
    tahap: tahap.get(id),
  });
  return props.renderDefault({
    ...props,
    status: (
      <span
        style={{
          padding: "0.2rem 0.5rem",
          borderRadius: 999,
          background: WARNA[status.nada],
          color: "#fff",
          fontSize: "0.6875rem",
          fontWeight: 600,
          lineHeight: 1.3,
          whiteSpace: "nowrap",
        }}
      >
        {status.singkat}
      </span>
    ),
  });
}

const aksiTampilkan = new WeakMap<DocumentActionComponent, DocumentActionComponent>();

/**
 * Tombol "Tampilkan di website". Bila ada isian wajib yang kurang, tombolnya tidak sekadar
 * mati: warnanya merah dan saat ditekan menyebutkan apa yang harus dibetulkan.
 */
export function denganPenjelasan(asli: DocumentActionComponent): DocumentActionComponent {
  const ada = aksiTampilkan.get(asli);
  if (ada) return ada;
  const Aksi: DocumentActionComponent = (props: DocumentActionProps) => {
    const hasil = asli(props);
    const [buka, setBuka] = useState(false);
    const kurang = props.draft ? periksaKonten(props.type, props.draft) : [];
    if (!hasil || kurang.length === 0) return hasil;
    return {
      ...hasil,
      label: `Belum bisa tampil: ${kurang.length} isian kurang`,
      title: "Klik untuk melihat apa yang perlu dibetulkan",
      tone: "critical",
      icon: OctagonAlert,
      disabled: false,
      onHandle: () => setBuka(true),
      dialog: buka && {
        type: "dialog",
        header: "Belum bisa ditampilkan di website",
        onClose: () => setBuka(false),
        content: (
          <div style={{ lineHeight: 1.6 }}>
            <p style={{ margin: 0 }}>Datamu aman tersimpan sebagai draf. Betulkan dulu:</p>
            <DaftarKurang kurang={kurang} />
          </div>
        ),
      },
    };
  };
  Aksi.action = asli.action;
  Aksi.displayName = "TampilkanDiWebsite";
  aksiTampilkan.set(asli, Aksi);
  return Aksi;
}
