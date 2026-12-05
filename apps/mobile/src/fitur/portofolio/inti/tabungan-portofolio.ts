import type { ArusTabungan, Portofolio } from "@opennael/contracts";
import { namaBulan } from "@opennael/format";
import { type SelisihVM, selisih, susunSegmen } from "../../../komponen/statistik/komposisi";
import type { SorotVM } from "../../../komponen/statistik/tipe";
import { portofolioUntuk } from "./portofolio";
import { keteranganNaikTurun } from "./sorot-portofolio";

/**
 * TAB TABUNGAN PORTOFOLIO (6 Des 2026, keputusan pemilik "nomor 1") — tabungan nasabah pegangan
 * dan ARUSNYA bulan ini (aturan-usaha H1):
 *
 *   bersih = masuk + pembuka − keluar − ditarik + koreksi
 *
 * Tabungan tak dipotret harian, jadi posisi akhir bulan lalu DIHITUNG MUNDUR:
 * tabungan sekarang − bersih bulan ini. PURE.
 */

/** Pergeseran tabungan satu rentang. */
export const bersihTabungan = (a: ArusTabungan) =>
  a.masuk + a.pembuka - a.keluar - a.ditarik + a.koreksi;

/** "akhir November" — bulan sebelum bulan berjalan. */
const akhirBulanLalu = (data: Portofolio) =>
  `akhir ${namaBulan(data.pembanding.bulanLalu.mulai).split(" ")[0] ?? ""}`;

/**
 * Kartu pekat Tabungan Nasabah: tabungan yang masih dipegang nasabah berjalan + macet, kapsul %
 * & kalimat "Tabungan naik Rp … dibanding bulan lalu" (pembanding hitung mundur), bar & keping
 * Berjalan · Macet (nominal + banyak nasabah).
 */
export function sorotTabungan(data: Portofolio): SorotVM {
  const p = portofolioUntuk(data, null);
  const total = p.berjalan.tabungan + p.macet.tabungan;
  const dulu = total - bersihTabungan(data.pembanding.tabungan.ini);
  const keterangan = keteranganNaikTurun(
    "Tabungan",
    total,
    dulu,
    "Masih dipegang nasabah berjalan + macet",
  );
  return {
    label: "Tabungan Nasabah",
    ikon: "piggy-bank",
    nilai: total,
    lencana: null,
    rumus: keterangan.map((b) => b.teks).join(""),
    rumusBagian: keterangan,
    selisih: selisih(total, dulu, akhirBulanLalu(data)),
    segmen: susunSegmen([
      { label: "Berjalan", nilai: p.berjalan.tabungan },
      { label: "Macet", nilai: p.macet.tabungan },
    ]),
    keping: [
      {
        label: "Berjalan",
        titik: 0,
        nilai: p.berjalan.tabungan,
        keterangan: `${p.berjalan.jumlah} nasabah`,
      },
      {
        label: "Macet",
        titik: 1,
        nilai: p.macet.tabungan,
        keterangan: `${p.macet.jumlah} nasabah`,
      },
    ],
    kepingBawah: null,
    baris: null,
  };
}

export interface BarisArusVM {
  kunci: keyof ArusTabungan;
  label: string;
  keterangan: string;
  /** Bertanda: masuk positif, keluar/ditarik negatif, koreksi sesuai tandanya. */
  nilai: number;
  /** Bulan ini vs rentang sepadan bulan lalu; null = tak dibandingkan (koreksi). */
  selisih: SelisihVM | null;
}

export interface ArusTabunganVM {
  /** "dibanding November 1–6". */
  pembanding: string;
  baris: BarisArusVM[];
  bersih: { nilai: number; selisih: SelisihVM | null };
}

/**
 * Kartu Arus Bulan Ini: Masuk · Keluar · Ditarik selalu tampil; Pembuka (salinan buku lama) &
 * Koreksi hanya bila ada di bulan ini atau bulan lalu. Warna delta = arti bagi tabungan: masuk
 * naik hijau, keluar & ditarik naik merah.
 */
export function arusTabunganVM(data: Portofolio): ArusTabunganVM {
  const { ini, lalu } = data.pembanding.tabungan;
  const bl = data.pembanding.bulanLalu;
  const label = `${namaBulan(bl.mulai).split(" ")[0] ?? ""} 1–${Number(bl.selesai.slice(8, 10))}`;
  const banding = (kunci: keyof ArusTabungan, naikBaik: boolean) =>
    selisih(ini[kunci], lalu[kunci], label, { naikBaik });
  const ada = (kunci: keyof ArusTabungan) => ini[kunci] !== 0 || lalu[kunci] !== 0;
  const baris: (BarisArusVM | null)[] = [
    {
      kunci: "masuk",
      label: "Masuk",
      keterangan: "Potongan tabungan akad harian",
      nilai: ini.masuk,
      selisih: banding("masuk", true),
    },
    ada("pembuka")
      ? {
          kunci: "pembuka",
          label: "Pembuka",
          keterangan: "Tabungan salinan dari buku lama",
          nilai: ini.pembuka,
          selisih: banding("pembuka", true),
        }
      : null,
    {
      kunci: "keluar",
      label: "Keluar",
      keterangan: "Dikembalikan saat pelunasan",
      nilai: -ini.keluar,
      selisih: banding("keluar", false),
    },
    {
      kunci: "ditarik",
      label: "Ditarik",
      keterangan: "Diserahkan bos dari kas kantor",
      nilai: -ini.ditarik,
      selisih: banding("ditarik", false),
    },
    ada("koreksi")
      ? {
          kunci: "koreksi",
          label: "Koreksi",
          keterangan: "Pembetulan angka oleh bos",
          nilai: ini.koreksi,
          selisih: null,
        }
      : null,
  ];
  const bersih = bersihTabungan(ini);
  return {
    pembanding: `dibanding ${label}`,
    baris: baris.filter((b): b is BarisArusVM => b !== null),
    bersih: { nilai: bersih, selisih: selisih(bersih, bersihTabungan(lalu), label) },
  };
}
