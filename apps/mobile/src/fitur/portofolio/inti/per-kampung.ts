import { kunciWilayah } from "@opennael/domain";

/** Butir daftar riwayat (pemutihan, lunas) — cukup nasabah & kampungnya. */
export interface ButirKampung {
  id: string;
  nasabah: { id: string; nama: string; kampung: string };
}

export interface KelompokKampung<T extends ButirKampung> {
  /** Kunci kampung (dinormalkan) — kunci render. */
  kunci: string;
  kampung: string;
  daftar: T[];
  /** Σ `nilai` butir kampung ini — di judul kampung. */
  total: number;
}

/**
 * DAFTAR PER KAMPUNG tab Pemutihan & Selesai Portofolio (6 Des 2026): urutan server (rute
 * kolektor, kampung, nama) dipertahankan. `cari` (nama ATAU kampung, tanpa peduli huruf besar &
 * spasi ganda) menyaring butir; kampung tanpa butir cocok hilang; kampung yang namanya cocok
 * tampil utuh. PURE.
 */
export function kelompokPerKampung<T extends ButirKampung>(
  daftar: readonly T[],
  nilai: (t: T) => number,
  cari = "",
): KelompokKampung<T>[] {
  const kunciCari = kunciWilayah(cari);
  const kelompok = new Map<string, KelompokKampung<T>>();
  for (const t of daftar) {
    const kunci = kunciWilayah(t.nasabah.kampung);
    if (
      kunciCari &&
      !kunciWilayah(t.nasabah.nama).includes(kunciCari) &&
      !kunci.includes(kunciCari)
    ) {
      continue;
    }
    const k = kelompok.get(kunci) ?? { kunci, kampung: t.nasabah.kampung, daftar: [], total: 0 };
    k.daftar.push(t);
    k.total += nilai(t);
    kelompok.set(kunci, k);
  }
  return [...kelompok.values()];
}

/** Hari dari `awal` sampai `akhir` (tanggal kantor `YYYY-MM-DD`). */
export function selangHari(awal: string, akhir: string): number {
  const ms = (t: string) =>
    Date.UTC(Number(t.slice(0, 4)), Number(t.slice(5, 7)) - 1, Number(t.slice(8, 10)));
  return Math.round((ms(akhir) - ms(awal)) / 86_400_000);
}
