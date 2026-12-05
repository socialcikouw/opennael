import { rupiah } from "@opennael/format";
import type { BagianTeksVM } from "./tipe";

/**
 * Kalimat naik/turun di bawah angka kartu (6 Des 2026, permintaan pemilik): "<Subjek> naik/turun
 * Rp … dibanding bulan lalu" — nominal naik hijau / turun merah, "tetap" putih (netral). Tanpa
 * pembanding = kalimat `cadangan`. `naikBaik: false` (pemutihan): naik merah, turun hijau.
 */
export function keteranganNaikTurun(
  subjek: string,
  sekarang: number,
  dulu: number | undefined,
  cadangan: string,
  opsi: { naikBaik?: boolean } = {},
): BagianTeksVM[] {
  if (dulu === undefined) return [{ teks: cadangan }];
  if (sekarang === dulu) {
    return [
      { teks: `${subjek} ` },
      { teks: "tetap", nada: "netral" },
      { teks: " dibanding bulan lalu" },
    ];
  }
  const naik = sekarang > dulu;
  const baik = naik === (opsi.naikBaik ?? true);
  return [
    { teks: `${subjek} ${naik ? "naik" : "turun"} ` },
    { teks: rupiah(Math.abs(sekarang - dulu)), nada: baik ? "baik" : "buruk" },
    { teks: " dibanding bulan lalu" },
  ];
}
