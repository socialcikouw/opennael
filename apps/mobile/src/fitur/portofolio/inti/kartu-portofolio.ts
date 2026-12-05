import type { Portofolio, PortofolioJenis } from "@opennael/contracts";
import { rupiah } from "@opennael/format";
import type { KartuVM, SorotVM } from "../../../komponen/statistik/tipe";
import {
  type Pembanding,
  pembandingUntuk,
  portofolioUntuk,
  URUTAN_JENIS,
  vsLalu,
} from "./portofolio";
import { saldoJenis, sorotSaldoLapangan } from "./sorot-portofolio";
import { type ArusTabunganVM, arusTabunganVM, sorotTabungan } from "./tabungan-portofolio";
import { targetJenis } from "./target-portofolio";

/**
 * KARTU PORTOFOLIO per TOPIK (6 Des 2026, keputusan pemilik — menggantikan pil jenis Semua ·
 * Harian · Mingguan · Tempoan): tab **Saldo · Tabungan · Target · Selesai**, dibuka di Saldo;
 * tiap tab memuat semua jenis dengan pecahannya sendiri.
 *   Saldo    — sorot Saldo Lapangan (semua) + Saldo Harian · Mingguan · Tempoan;
 *   Tabungan — sorot Tabungan Nasabah (delta hitung mundur) + Arus Bulan Ini (masuk, keluar, …);
 *   Target   — sorot Target Harian + Target Mingguan · Tempoan (irama beda, tak dijumlah);
 *   Selesai  — Penyelesaian Piutang bulan ini + Diputihkan (bila ada).
 * Delta: POSISI vs potret akhir bulan lalu, ARUS bulan ini vs rentang sepadan bulan lalu; warna =
 * arti (saldo naik hijau, macet naik merah). PURE.
 */

export type TopikPortofolio = "saldo" | "tabungan" | "target" | "selesai";

export const TOPIK_PORTOFOLIO: readonly { nilai: TopikPortofolio; label: string }[] = [
  { nilai: "saldo", label: "Saldo" },
  { nilai: "tabungan", label: "Tabungan" },
  { nilai: "target", label: "Target" },
  { nilai: "selesai", label: "Selesai" },
];

/** Penyelesaian piutang BULAN INI (pokok terlunasi murni, tabungan keluar, pokok berkurang). */
export function kartuPenyelesaian(p: PortofolioJenis, pb: Pembanding): KartuVM {
  return {
    kunci: "penyelesaian",
    judul: "Penyelesaian Piutang",
    ikon: "check-check",
    nilai: pb.ini.pokokLunas,
    rumus: `Pokok terlunasi murni bulan ini · ${pb.ini.lunas} pinjaman`,
    meta: `Sepanjang masa ${rupiah(p.lunas.pokok)} · ${p.lunas.jumlah} pinjaman lunas`,
    selisih: vsLalu(pb.ini.pokokLunas, pb.lalu.pokokLunas, pb),
    segmen: null,
    grid: false,
    rincian: [
      {
        ikon: "piggy-bank",
        label: "Tabungan keluar",
        nilai: pb.ini.tabunganKeluar,
        selisih: vsLalu(pb.ini.tabunganKeluar, pb.lalu.tabunganKeluar, pb),
      },
      {
        ikon: "trending-down",
        label: "Pokok berkurang (gulung)",
        nilai: pb.ini.pokokBerkurang,
        selisih: vsLalu(pb.ini.pokokBerkurang, pb.lalu.pokokBerkurang, pb),
      },
    ],
    kaki: null,
    daftar: null,
  };
}

/** Piutang yang dihapus bos (pemutihan, K); null bila tak pernah ada. */
export function kartuDiputihkan(p: PortofolioJenis): KartuVM | null {
  if (p.diputihkan.jumlah === 0) return null;
  return {
    kunci: "diputihkan",
    judul: "Diputihkan",
    ikon: "eraser",
    nilai: p.diputihkan.saldo,
    rumus: "Saldo yang dihapus bos, sepanjang masa",
    meta: `${p.diputihkan.jumlah} pinjaman`,
    selisih: null,
    segmen: null,
    grid: false,
    rincian: [],
    kaki: null,
    daftar: null,
  };
}

const CATATAN: Record<TopikPortofolio, string | null> = {
  saldo: "Nasabah yang kini Anda pegang. Pinjaman lunas, digulung, dan batal tidak masuk saldo.",
  tabungan:
    "Tabungan tidak dipotret harian: posisi akhir bulan lalu dihitung mundur dari arus bulan ini.",
  target:
    "Target tiap jenis tidak dijumlah karena iramanya beda: per hari, per minggu, sekali bayar.",
  selesai: null,
};

/**
 * Isi satu tab: kartu sorot (Saldo, Tabungan, Target), kartu per jenis (Saldo, Target), arus tabungan
 * (Tabungan), kartu-kartu di bawahnya, dan catatan kaki.
 */
export function susunPortofolio(
  data: Portofolio,
  topik: TopikPortofolio,
): {
  sorot: SorotVM | null;
  /** Kartu terang per jenis di bawah kartu pekat (Saldo: tiga jenis; Target: mingguan & tempoan). */
  perJenis: { judul: string; kartu: SorotVM[] } | null;
  arusTabungan: ArusTabunganVM | null;
  kartu: KartuVM[];
  pembanding: Pembanding;
  catatan: string | null;
} {
  const p = portofolioUntuk(data, null);
  const pb = pembandingUntuk(data.pembanding, null);
  const isi: { sorot: SorotVM | null; kartu: (KartuVM | null)[] } =
    topik === "saldo"
      ? { sorot: sorotSaldoLapangan(data), kartu: [] }
      : topik === "tabungan"
        ? { sorot: sorotTabungan(data), kartu: [] }
        : topik === "target"
          ? { sorot: targetJenis(data, "harian"), kartu: [] }
          : { sorot: null, kartu: [kartuPenyelesaian(p, pb), kartuDiputihkan(p)] };
  return {
    sorot: isi.sorot,
    perJenis:
      topik === "saldo"
        ? { judul: "PER JENIS", kartu: URUTAN_JENIS.map((j) => saldoJenis(data, j)) }
        : topik === "target"
          ? {
              judul: "JENIS LAIN",
              kartu: [targetJenis(data, "mingguan"), targetJenis(data, "tempoan")],
            }
          : null,
    arusTabungan: topik === "tabungan" ? arusTabunganVM(data) : null,
    kartu: isi.kartu.filter((k): k is KartuVM => k !== null),
    pembanding: pb,
    catatan: CATATAN[topik],
  };
}
