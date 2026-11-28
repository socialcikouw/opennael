import { and, eq, gt, isNull } from "drizzle-orm";
import type { Db } from "../../../platform/db/klien";
import { pengguna, perangkat } from "../../../platform/db/skema";

/** Lama hasil "masih tertaut" diingat per perangkat (ms). */
export const INGAT_TERTAUT_MS = 10_000;

/**
 * PENJAGA PERANGKAT (29 Nov 2026, schema-perangkat "Penjaga perangkat") — setiap permintaan
 * bertoken akses memastikan perangkatnya masih tertaut: belum diputus, belum kedaluwarsa,
 * penggunanya aktif. Tanda tangan JWT saja tak cukup: token akses hidup 15 menit, padahal
 * HP yang diputus bos harus berhenti SAAT ITU JUGA.
 *
 * Supaya tak membaca database di tiap permintaan, hasil "tertaut" diingat ≤ 10 detik per
 * perangkat (satu proses API, tanpa Redis); `lupakan()` dipanggil setiap kali ada perangkat
 * yang diputus, jadi pemutusan berlaku pada permintaan berikutnya. Hasil "tidak tertaut"
 * tak diingat (jarang, dan permintaannya memang ditolak).
 */
export function buatPenjagaPerangkat(db: Db, sekarang: () => Date) {
  const tertaut = new Map<string, number>();

  return {
    /** `true` bila perangkat masih boleh dipakai. */
    async masihTertaut(perangkatId: string): Promise<boolean> {
      const ingat = tertaut.get(perangkatId);
      if (ingat !== undefined && ingat > Date.now()) return true;
      const [p] = await db
        .select({ id: perangkat.id })
        .from(perangkat)
        .innerJoin(pengguna, eq(pengguna.id, perangkat.penggunaId))
        .where(
          and(
            eq(perangkat.id, perangkatId),
            isNull(perangkat.diputusAt),
            gt(perangkat.kedaluwarsaAt, sekarang()),
            isNull(pengguna.dinonaktifkanAt),
          ),
        )
        .limit(1);
      if (!p) {
        tertaut.delete(perangkatId);
        return false;
      }
      tertaut.set(perangkatId, Date.now() + INGAT_TERTAUT_MS);
      return true;
    },

    /** Lupakan semua hasil "tertaut" — dipanggil sesudah perangkat mana pun diputus. */
    lupakan(): void {
      tertaut.clear();
    },
  };
}

export type PenjagaPerangkat = ReturnType<typeof buatPenjagaPerangkat>;
