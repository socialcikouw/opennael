import type { PemutihanLapangan } from "@opennael/contracts";
import { rupiah } from "@opennael/format";
import { kelompokPerKampung } from "./per-kampung";

type Alasan = PemutihanLapangan["alasan"];

/**
 * LENCANA ALASAN PEMUTIHAN (6 Des 2026, permintaan pemilik — tiga macam): enum alasan di
 * database tetap `macet_lama` · `meninggal` · `lainnya`; HP menamainya MACET TOTAL · MENINGGAL ·
 * PINDAH/KABUR (`lainnya` = pindah/kabur).
 */
export const LENCANA_PEMUTIHAN: Record<Alasan, { teks: string; nada: "merah" | "kuning" | "abu" }> =
  {
    macet_lama: { teks: "MACET TOTAL", nada: "merah" },
    lainnya: { teks: "PINDAH/KABUR", nada: "kuning" },
    meninggal: { teks: "MENINGGAL", nada: "abu" },
  };

/**
 * TAB PEMUTIHAN PORTOFOLIO (6 Des 2026): daftar pinjaman diputihkan per kampung (total = Σ saldo
 * diputihkan), cari nama atau kampung — lihat `kelompokPerKampung`. PURE.
 */
export const kelompokPemutihan = (daftar: readonly PemutihanLapangan[], cari = "") =>
  kelompokPerKampung(daftar, (p) => p.saldo, cari);

/**
 * Kartu HUTANG DIPUTIHKAN (6 Des 2026, permintaan pemilik): hutang bersih = saldo diputihkan −
 * tabungan nasabahnya (tabungan tak disentuh pemutihan, aturan-usaha K — masih milik nasabah,
 * menutup sebagian hutangnya). Satu nasabah bisa diputihkan > 1 kali: tabungannya dihitung
 * sekali. Banyaknya per alasan = banyak pinjaman diputihkan.
 */
export function ringkasPemutihan(daftar: readonly PemutihanLapangan[]): {
  saldo: number;
  tabungan: number;
  hutang: number;
  perAlasan: Record<Alasan, number>;
} {
  const tabunganNasabah = new Map(daftar.map((p) => [p.nasabah.id, p.tabungan]));
  const saldo = daftar.reduce((n, p) => n + p.saldo, 0);
  const tabungan = [...tabunganNasabah.values()].reduce((n, t) => n + t, 0);
  const perAlasan: Record<Alasan, number> = { macet_lama: 0, meninggal: 0, lainnya: 0 };
  for (const p of daftar) perAlasan[p.alasan] += 1;
  return { saldo, tabungan, hutang: saldo - tabungan, perAlasan };
}

/** "Saldo Rp … dikurangi Tabungan Rp …" lalu "N kabur, N macet, N meninggal". */
export function keteranganHutang(r: ReturnType<typeof ringkasPemutihan>): string {
  const { lainnya, macet_lama, meninggal } = r.perAlasan;
  return [
    `Saldo ${rupiah(r.saldo)} dikurangi Tabungan ${rupiah(r.tabungan)}`,
    `${lainnya} kabur, ${macet_lama} macet, ${meninggal} meninggal`,
  ].join("\n");
}
