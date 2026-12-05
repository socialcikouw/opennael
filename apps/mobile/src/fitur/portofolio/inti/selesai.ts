import type { LunasLapangan } from "@opennael/contracts";
import { rupiah } from "@opennael/format";

/**
 * LENCANA SESUDAH LUNAS (tab Selesai Portofolio, 6 Des 2026, usulan disetujui pemilik) — apa
 * yang terjadi pada nasabah sesudah pinjamannya lunas: membantu kolektor mencari peluang akad
 * ulang.
 */
export const LENCANA_LUNAS: Record<
  LunasLapangan["setelah"],
  { teks: string; nada: "hijau" | "kuning" | "abu" }
> = {
  pinjam_lagi: { teks: "SUDAH PINJAM LAGI", nada: "hijau" },
  belum: { teks: "BELUM PINJAM LAGI", nada: "kuning" },
  diblokir: { teks: "DIBLOKIR", nada: "abu" },
};

/**
 * Kartu ringkas POKOK LUNAS BULAN INI: Σ pokok & banyak pinjaman lunas bulan ini, Σ tabungan
 * keluarnya, dan angka sepanjang masa (dari Portofolio; null bila belum termuat). PURE.
 */
export function ringkasLunas(
  daftar: readonly LunasLapangan[],
  sepanjangMasa: { jumlah: number; pokok: number } | null,
): { pokok: number; keterangan: string } {
  const pokok = daftar.reduce((n, l) => n + l.pokok, 0);
  const tabungan = daftar.reduce((n, l) => n + l.tabunganKeluar, 0);
  const baris = [`${daftar.length} pinjaman lunas · tabungan keluar ${rupiah(tabungan)}`];
  if (sepanjangMasa) {
    baris.push(`Sepanjang masa ${sepanjangMasa.jumlah} pinjaman · ${rupiah(sepanjangMasa.pokok)}`);
  }
  return { pokok, keterangan: baris.join("\n") };
}
