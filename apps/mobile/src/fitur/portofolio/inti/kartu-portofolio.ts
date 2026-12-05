import type { Portofolio, PortofolioJenis } from "@opennael/contracts";
import type { JenisPinjaman } from "@opennael/domain";
import { LABEL_JENIS, rupiah } from "@opennael/format";
import { susunSegmen } from "../../../komponen/statistik/komposisi";
import type { KartuVM, SorotVM } from "../../../komponen/statistik/tipe";
import {
  type Pembanding,
  pembandingUntuk,
  portofolioUntuk,
  URUTAN_JENIS,
  vsLalu,
  vsPotret,
} from "./portofolio";
import { saldoJenis, sorotSaldoLapangan, sorotTabungan } from "./sorot-portofolio";

/**
 * KARTU PORTOFOLIO per TOPIK (6 Des 2026, keputusan pemilik — menggantikan pil jenis Semua ·
 * Harian · Mingguan · Tempoan): tab **Saldo · Tabungan · Target · Selesai**, dibuka di Saldo;
 * tiap tab memuat semua jenis dengan pecahannya sendiri.
 *   Saldo    — sorot Saldo Lapangan (semua) + Saldo Harian · Mingguan · Tempoan + Nasabah Aktif;
 *   Tabungan — sorot Tabungan Nasabah + Tabungan Keluar bulan ini;
 *   Target   — Target Harian · Mingguan · Tempoan (irama beda, tak dijumlah);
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

export function kartuNasabah(p: PortofolioJenis, pb: Pembanding): KartuVM {
  const t = pb.potret;
  const aktif = p.berjalan.jumlah + p.macet.jumlah;
  return {
    kunci: "nasabah",
    judul: "Nasabah Aktif",
    ikon: "users",
    nilai: aktif,
    satuan: "nasabah",
    rumus: "Berjalan + macet",
    meta: `Lunas sepanjang masa: ${p.lunas.jumlah} pinjaman`,
    selisih: vsPotret(aktif, t ? t.jumlahBerjalan + t.jumlahMacet : undefined, pb, {
      satuan: "nasabah",
    }),
    segmen: susunSegmen([
      { label: "Berjalan", nilai: p.berjalan.jumlah },
      { label: "Macet", nilai: p.macet.jumlah },
    ]),
    grid: false,
    rincian: [
      {
        ikon: "circle-check",
        label: "Berjalan",
        nilai: p.berjalan.jumlah,
        satuan: "orang",
        selisih: vsPotret(p.berjalan.jumlah, t?.jumlahBerjalan, pb, { satuan: "orang" }),
      },
      {
        ikon: "triangle-alert",
        label: "Macet",
        nilai: p.macet.jumlah,
        satuan: "orang",
        ...(p.macet.jumlah > 0 ? { nada: "bahaya" as const } : {}),
        selisih: vsPotret(p.macet.jumlah, t?.jumlahMacet, pb, { naikBaik: false, satuan: "orang" }),
      },
      {
        ikon: "circle-alert",
        label: "Macet baru bulan ini",
        nilai: pb.ini.macetBaru,
        satuan: "orang",
        selisih: vsLalu(pb.ini.macetBaru, pb.lalu.macetBaru, pb, {
          naikBaik: false,
          satuan: "orang",
        }),
      },
      {
        ikon: "badge-check",
        label: "Lunas bulan ini",
        nilai: pb.ini.lunas,
        satuan: "pinjaman",
        selisih: vsLalu(pb.ini.lunas, pb.lalu.lunas, pb, { satuan: "pinjaman" }),
      },
    ],
    kaki: null,
    daftar: null,
  };
}

const IRAMA: Record<JenisPinjaman, string> = {
  harian: "per hari",
  mingguan: "per minggu",
  tempoan: "sekali bayar",
};

/**
 * Target angsuran satu jenis (tab Target: tiga kartu berdampingan). Irama tiap jenis beda
 * (per hari, per minggu, sekali bayar), jadi tak pernah dijumlah lintas jenis.
 */
export function kartuAngsuran(data: Portofolio, j: JenisPinjaman): KartuVM {
  const p = data[j];
  const pb = pembandingUntuk(data.pembanding, j);
  const t = pb.potret;
  const total = p.berjalan.angsuran + p.macet.angsuran;
  return {
    kunci: `angsuran-${j}`,
    judul: `Target ${LABEL_JENIS[j]}`,
    ikon: "calendar",
    nilai: total,
    rumus: `Angsuran ${LABEL_JENIS[j].toLowerCase()} berjalan + macet, ${IRAMA[j]}`,
    meta: `${p.berjalan.jumlah + p.macet.jumlah} nasabah aktif`,
    selisih: vsPotret(total, t ? t.angsuranBerjalan + t.angsuranMacet : undefined, pb),
    segmen: susunSegmen([
      { label: "Berjalan", nilai: p.berjalan.angsuran },
      { label: "Macet", nilai: p.macet.angsuran },
    ]),
    grid: false,
    rincian: [
      {
        ikon: "trending-up",
        label: "Berjalan",
        nilai: p.berjalan.angsuran,
        selisih: vsPotret(p.berjalan.angsuran, t?.angsuranBerjalan, pb),
      },
      {
        ikon: "circle-alert",
        label: "Macet",
        nilai: p.macet.angsuran,
        ...(p.macet.angsuran > 0 ? { nada: "bahaya" as const } : {}),
        selisih: vsPotret(p.macet.angsuran, t?.angsuranMacet, pb, { naikBaik: false }),
      },
    ],
    kaki: null,
    daftar: null,
  };
}

/** Tabungan yang keluar BULAN INI (lunas & gulung), per jenis, vs rentang sepadan bulan lalu. */
export function kartuTabunganKeluar(data: Portofolio): KartuVM {
  const pb = pembandingUntuk(data.pembanding, null);
  return {
    kunci: "tabungan-keluar",
    judul: "Tabungan Keluar",
    ikon: "banknote-arrow-up",
    nilai: pb.ini.tabunganKeluar,
    rumus: "Tabungan yang dikembalikan ke nasabah bulan ini",
    meta: null,
    selisih: vsLalu(pb.ini.tabunganKeluar, pb.lalu.tabunganKeluar, pb),
    segmen: null,
    grid: false,
    rincian: URUTAN_JENIS.map((j) => {
      const pj = pembandingUntuk(data.pembanding, j);
      return {
        ikon:
          j === "harian" ? "calendar-days" : j === "mingguan" ? "calendar-range" : "calendar-clock",
        label: LABEL_JENIS[j],
        nilai: pj.ini.tabunganKeluar,
        selisih: vsLalu(pj.ini.tabunganKeluar, pj.lalu.tabunganKeluar, pj),
      };
    }),
    kaki: null,
    daftar: null,
  };
}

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
  tabungan: null,
  target:
    "Target tiap jenis tidak dijumlah karena iramanya beda: per hari, per minggu, sekali bayar.",
  selesai: null,
};

/**
 * Isi satu tab: kartu sorot (Saldo, Tabungan), saldo per jenis (Saldo), kartu-kartu di bawahnya,
 * dan catatan kaki.
 */
export function susunPortofolio(
  data: Portofolio,
  topik: TopikPortofolio,
): {
  sorot: SorotVM | null;
  saldoJenis: SorotVM[];
  kartu: KartuVM[];
  pembanding: Pembanding;
  catatan: string | null;
} {
  const p = portofolioUntuk(data, null);
  const pb = pembandingUntuk(data.pembanding, null);
  const isi: { sorot: SorotVM | null; kartu: (KartuVM | null)[] } =
    topik === "saldo"
      ? { sorot: sorotSaldoLapangan(data), kartu: [kartuNasabah(p, pb)] }
      : topik === "tabungan"
        ? { sorot: sorotTabungan(data), kartu: [kartuTabunganKeluar(data)] }
        : topik === "target"
          ? { sorot: null, kartu: URUTAN_JENIS.map((j) => kartuAngsuran(data, j)) }
          : { sorot: null, kartu: [kartuPenyelesaian(p, pb), kartuDiputihkan(p)] };
  return {
    sorot: isi.sorot,
    saldoJenis: topik === "saldo" ? URUTAN_JENIS.map((j) => saldoJenis(data, j)) : [],
    kartu: isi.kartu.filter((k): k is KartuVM => k !== null),
    pembanding: pb,
    catatan: CATATAN[topik],
  };
}
