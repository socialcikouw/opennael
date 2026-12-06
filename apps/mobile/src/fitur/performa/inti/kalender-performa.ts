import { geserTanggal, hariPekanDari } from "@opennael/domain";
import type { KunciTingkat } from "../../../komponen/statistik/tingkat";
import { tingkatDari } from "../../../komponen/statistik/tingkat";
import type { TitikPerforma } from "./performa";

/** Satu sel kalender kinerja. */
export interface SelPerforma {
  tanggal: string;
  angka: number;
  /** Hari tagih yang dinilai (ada titik); selain itu hari tanpa penilaian. */
  tagih: boolean;
  persentase: number | null;
  setoranMurni: number | null;
  patokan: number | null;
  /** Per orang (mingguan & tempoan): wajib & tepat; harian null. */
  wajib: number | null;
  tepat: number | null;
  tingkat: KunciTingkat;
  hariIni: boolean;
  mendatang: boolean;
}

/** Satu baris pekan Senin–Minggu; null = sel kosong di luar bulan. */
export type PekanPerforma = (SelPerforma | null)[];

/**
 * KALENDER KINERJA sebulan (6 Des 2026, menggantikan riwayat harian berbaris): tiap tanggal
 * satu sel Senin–Minggu; hari tagih yang dinilai berwarna tingkatnya dengan angka %, hari lain
 * (Minggu, libur kantor, tidak kerja, tanpa patokan) kosong, hari mendatang redup. PURE.
 */
export function susunKalenderPerforma(
  bulan: string,
  hariIni: string,
  titik: readonly TitikPerforma[],
): PekanPerforma[] {
  const per = new Map(titik.map((t) => [t.tanggal, t]));
  const awal = `${bulan}-01`;
  const pekan: PekanPerforma[] = [];
  // Senin = kolom pertama: Minggu (0) → 6, Senin (1) → 0.
  let baris: PekanPerforma = Array((hariPekanDari(awal) + 6) % 7).fill(null);
  for (let t = awal; t.startsWith(bulan); t = geserTanggal(t, 1)) {
    const p = per.get(t);
    baris.push({
      tanggal: t,
      angka: Number(t.slice(8, 10)),
      tagih: p !== undefined,
      persentase: p?.persentase ?? null,
      setoranMurni: p?.setoranMurni ?? null,
      patokan: p?.patokan ?? null,
      wajib: p?.wajib ?? null,
      tepat: p?.tepat ?? null,
      tingkat: tingkatDari(p?.persentase ?? null).kunci,
      hariIni: t === hariIni,
      mendatang: t > hariIni,
    });
    if (baris.length === 7) {
      pekan.push(baris);
      baris = [];
    }
  }
  if (baris.length > 0) pekan.push([...baris, ...Array(7 - baris.length).fill(null)]);
  return pekan;
}

/** Sel terpilih bawaan: hari tagih terakhir (hari ini bila hari tagih). */
export function selAwal(pekan: readonly PekanPerforma[]): string | null {
  let akhir: string | null = null;
  for (const p of pekan) for (const s of p) if (s?.tagih) akhir = s.tanggal;
  return akhir;
}
