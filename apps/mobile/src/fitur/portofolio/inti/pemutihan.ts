import type { PemutihanLapangan } from "@opennael/contracts";
import { kunciWilayah } from "@opennael/domain";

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

export interface KelompokPemutihan {
  /** Kunci kampung (dinormalkan) — kunci render. */
  kunci: string;
  kampung: string;
  daftar: PemutihanLapangan[];
  /** Σ saldo diputihkan kampung ini — di judul kampung. */
  total: number;
}

/**
 * TAB PEMUTIHAN PORTOFOLIO (6 Des 2026): ringkasan "Saldo Diputihkan Rp … · N nasabah" dan
 * daftar pinjaman diputihkan per kampung (urutan server = rute kolektor, kampung, nama —
 * dipertahankan). `cari` (nama atau kampung, tanpa peduli huruf besar & spasi ganda)
 * menyaring kartu; kampung tanpa kartu cocok hilang; kampung yang namanya cocok tampil utuh.
 * PURE.
 */
export function kelompokPemutihan(
  daftar: readonly PemutihanLapangan[],
  cari = "",
): KelompokPemutihan[] {
  const kunciCari = kunciWilayah(cari);
  const kelompok = new Map<string, KelompokPemutihan>();
  for (const p of daftar) {
    const kunci = kunciWilayah(p.nasabah.kampung);
    if (
      kunciCari &&
      !kunciWilayah(p.nasabah.nama).includes(kunciCari) &&
      !kunci.includes(kunciCari)
    ) {
      continue;
    }
    const k = kelompok.get(kunci) ?? { kunci, kampung: p.nasabah.kampung, daftar: [], total: 0 };
    k.daftar.push(p);
    k.total += p.saldo;
    kelompok.set(kunci, k);
  }
  return [...kelompok.values()];
}

/**
 * Saldo diputihkan seluruhnya, banyaknya nasabah, dan TABUNGAN TERTAHAN (tabungan nasabah yang
 * diputihkan — tak disentuh pemutihan, aturan-usaha K). Satu nasabah bisa diputihkan > 1 kali:
 * nasabah & tabungannya dihitung sekali.
 */
export function ringkasPemutihan(daftar: readonly PemutihanLapangan[]): {
  saldo: number;
  nasabah: number;
  tabunganTertahan: number;
} {
  const tabungan = new Map(daftar.map((p) => [p.nasabah.id, p.tabungan]));
  return {
    saldo: daftar.reduce((n, p) => n + p.saldo, 0),
    nasabah: tabungan.size,
    tabunganTertahan: [...tabungan.values()].reduce((n, t) => n + t, 0),
  };
}
