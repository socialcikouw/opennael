import type { Portofolio } from "@opennael/contracts";
import type { KartuVM, SorotVM } from "../../../komponen/statistik/tipe";
import { pemutihanJenis, pernahDiputihkan, sorotPemutihan } from "./pemutihan-portofolio";
import { type Pembanding, pembandingUntuk, portofolioUntuk, URUTAN_JENIS } from "./portofolio";
import { kartuSepanjangMasa, lunasJenis, sorotLunas } from "./selesai-portofolio";
import { saldoJenis, sorotSaldoLapangan } from "./sorot-portofolio";
import { type ArusTabunganVM, arusTabunganVM, sorotTabungan } from "./tabungan-portofolio";
import { targetJenis } from "./target-portofolio";

/**
 * KARTU PORTOFOLIO per TOPIK (6 Des 2026, keputusan pemilik — menggantikan pil jenis Semua ·
 * Harian · Mingguan · Tempoan): tab **Saldo · Tabungan · Target · Selesai · Pemutihan**, dibuka di Saldo;
 * tiap tab memuat semua jenis dengan pecahannya sendiri.
 *   Saldo    — sorot Saldo Lapangan (semua) + Saldo Harian · Mingguan · Tempoan;
 *   Tabungan — sorot Tabungan Nasabah (delta hitung mundur) + Arus Bulan Ini (masuk, keluar, …);
 *   Target   — sorot Target Harian + Target Mingguan · Tempoan (irama beda, tak dijumlah);
 *   Selesai  — sorot Lunas Bulan Ini + Lunas per jenis + Lunas Sepanjang Masa;
 *   Pemutihan — sorot Piutang Diputihkan (dihapus bos) + Diputihkan per jenis (bila pernah ada).
 * Delta: POSISI vs potret akhir bulan lalu, ARUS bulan ini vs rentang sepadan bulan lalu; warna =
 * arti (saldo naik hijau, macet naik merah). PURE.
 */

export type TopikPortofolio = "saldo" | "tabungan" | "target" | "selesai" | "pemutihan";

export const TOPIK_PORTOFOLIO: readonly { nilai: TopikPortofolio; label: string }[] = [
  { nilai: "saldo", label: "Saldo" },
  { nilai: "tabungan", label: "Tabungan" },
  { nilai: "target", label: "Target" },
  { nilai: "selesai", label: "Selesai" },
  { nilai: "pemutihan", label: "Pemutihan" },
];

const CATATAN: Record<TopikPortofolio, string | null> = {
  saldo: "Nasabah yang kini Anda pegang. Pinjaman lunas, digulung, dan batal tidak masuk saldo.",
  tabungan:
    "Tabungan tidak dipotret harian: posisi akhir bulan lalu dihitung mundur dari arus bulan ini.",
  target:
    "Target tiap jenis tidak dijumlah karena iramanya beda: per hari, per minggu, sekali bayar.",
  selesai: "Lunas = dibayar habis oleh nasabah. Piutang yang dihapus bos ada di tab Pemutihan.",
  pemutihan:
    "Piutang yang dihapus bos (macet lama, meninggal, dll.): tidak ditagih lagi dan tidak masuk Saldo Lapangan.",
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
  /** Judul bagian di atas `kartu` (Selesai: "SEPANJANG MASA"). */
  judulKartu: string | null;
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
          : topik === "selesai"
            ? { sorot: sorotLunas(data), kartu: [kartuSepanjangMasa(p)] }
            : { sorot: sorotPemutihan(data), kartu: [] };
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
          : topik === "selesai"
            ? { judul: "PER JENIS", kartu: URUTAN_JENIS.map((j) => lunasJenis(data, j)) }
            : topik === "pemutihan" && pernahDiputihkan(data)
              ? { judul: "PER JENIS", kartu: URUTAN_JENIS.map((j) => pemutihanJenis(data, j)) }
              : null,
    judulKartu: topik === "selesai" ? "SEPANJANG MASA" : null,
    arusTabungan: topik === "tabungan" ? arusTabunganVM(data) : null,
    kartu: isi.kartu.filter((k): k is KartuVM => k !== null),
    pembanding: pb,
    catatan: CATATAN[topik],
  };
}
