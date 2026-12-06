import type { HariKas } from "@opennael/contracts";
import type { GerbangMutasi } from "../../lapangan/inti/gerbang-mutasi";

/** Kemajuan tagih hari ini: yang sudah dicatat (bayar + libur) dari semua yang wajib. */
export interface KemajuanTagih {
  dicatat: number;
  total: number;
}

export function kemajuanDari(r: { bayar: number; libur: number; sisa: number }): KemajuanTagih {
  return { dicatat: r.bayar + r.libur, total: r.bayar + r.libur + r.sisa };
}

export type StatusLangkah = "selesai" | "aktif" | "belum";

export interface LangkahAlur {
  kunci: "absen" | "menagih" | "laporan" | "diterima";
  label: string;
  /** Angka kecil di bawah label: "28/30", jam laporan, jam kas diterima. */
  keterangan: string | null;
  status: StatusLangkah;
}

/**
 * PENANDA ALUR SORE (Mutasi Kas, 6 Des 2026): Absen → Menagih → Laporan → Kas Diterima.
 * Langkah pertama yang belum selesai = aktif. Tidak kerja / masih memuat = tanpa penanda (null).
 * `jam` memformat waktu ISO ke jam kantor. PURE.
 */
export function langkahAlurSore(b: {
  gerbang: GerbangMutasi;
  hari: HariKas | undefined;
  kemajuan: KemajuanTagih | null;
  jam: (iso: string) => string;
}): LangkahAlur[] | null {
  const { gerbang, hari } = b;
  if (gerbang === "memuat" || gerbang === "tidak-kerja" || hari?.absensi === "tidak_kerja") {
    return null;
  }
  const absen = hari?.absensi === "masuk_kerja";
  const selesai = [
    absen,
    absen && gerbang === "siap",
    !!hari?.laporanDibukaAt,
    !!hari?.serahTerima,
  ];
  const aktif = selesai.indexOf(false);
  const k = b.kemajuan;
  const dasar: Omit<LangkahAlur, "status">[] = [
    { kunci: "absen", label: "Absen", keterangan: null },
    {
      kunci: "menagih",
      label: "Menagih",
      keterangan: absen && k && k.total > 0 ? `${k.dicatat}/${k.total}` : null,
    },
    {
      kunci: "laporan",
      label: "Laporan",
      keterangan: hari?.laporanDibukaAt ? b.jam(hari.laporanDibukaAt) : null,
    },
    {
      kunci: "diterima",
      label: "Kas Diterima",
      keterangan: hari?.serahTerima ? b.jam(hari.serahTerima.dibuatAt) : null,
    },
  ];
  return dasar.map((l, i) => ({
    ...l,
    status: selesai[i] ? "selesai" : i === aktif ? "aktif" : "belum",
  }));
}

/** Hasil serah terima sore (aturan-usaha I2): kurang = tekor, lebih = lebih setor, sama = pas. */
export function hasilSetor(selisih: number): {
  label: "Tekor" | "Lebih Setor" | "Pas";
  nada: "bahaya" | "sukses" | "netral";
  nilai: number;
} {
  if (selisih < 0) return { label: "Tekor", nada: "bahaya", nilai: -selisih };
  if (selisih > 0) return { label: "Lebih Setor", nada: "sukses", nilai: selisih };
  return { label: "Pas", nada: "netral", nilai: 0 };
}
