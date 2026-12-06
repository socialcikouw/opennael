import type { JenisPerforma } from "@opennael/contracts";
import type { JenisPinjaman } from "@opennael/domain";
import { gabungPerforma, selisihHari } from "@opennael/domain";
import { asc, eq, sql } from "drizzle-orm";
import { pengguna } from "../../../platform/db/skema";
import type { Aktor } from "../../../platform/http/aktor";
import { melanggar } from "../../../platform/http/galat";
import { wajibPeran } from "../../../platform/http/peran";
import { angka, angkaPerJenis } from "./angka";
import { type Konteks, RENTANG_PERFORMA_MAKS, saring } from "./data";
import { performaHarian, performaPeriodik } from "./performa";
import { performaOrang } from "./performa-orang";

/** Bacaan RINGKASAN: angka satu rentang, per kolektor, dan deret performa penagihan. */
export function buatKueriRingkasan(k: Konteks) {
  return {
    /** Angka satu rentang — kantor, atau satu kolektor; `jenis` menyaring penagihan & akad. */
    async ringkasan(
      aktor: Aktor,
      s: { mulai?: string; selesai?: string; kolektorId?: string; jenis?: JenisPinjaman },
    ) {
      const { kolektorId, mulai, selesai } = await saring(k, aktor, s);
      return {
        mulai,
        selesai,
        ...(await angka(k, aktor, mulai, selesai, kolektorId, s.jenis)),
        perJenis: await angkaPerJenis(k, aktor, mulai, selesai, kolektorId),
      };
    },

    /**
     * Bulan yang punya storting atau droping (`YYYY-MM`, terbaru dulu, ≤ 24) — kantor, atau
     * satu kolektor (pencatat setoran / pencair akad). Pil bulan Ringkasan HP.
     */
    async bulan(aktor: Aktor, s: { kolektorId?: string }): Promise<string[]> {
      const { kolektorId } = await saring(k, aktor, s);
      const olehSetor = kolektorId ? sql`and pencatat_id = ${kolektorId}` : sql``;
      const olehAkad = kolektorId ? sql`and pencair_id = ${kolektorId}` : sql``;
      const baris = (await k.db.execute(sql`
        select bulan from (
          select to_char(tanggal, 'YYYY-MM') as bulan from transaksi
          where kantor_id = ${aktor.kantorId} and dibatalkan_at is null ${olehSetor}
          union
          select to_char(tanggal_akad, 'YYYY-MM') from pinjaman
          where kantor_id = ${aktor.kantorId} and dibatalkan_at is null and asal <> 'migrasi'
            ${olehAkad}
        ) b order by bulan desc limit 24`)) as unknown as { bulan: string }[];
      return baris.map((b) => b.bulan);
    },

    /** Angka satu rentang per kolektor (bos, pengawas). */
    async perKolektor(aktor: Aktor, s: { mulai?: string; selesai?: string }) {
      wajibPeran(aktor, "bos", "pengawas");
      const { mulai, selesai } = await saring(k, aktor, s);
      const kolektor = await k.db
        .select({ id: pengguna.id, nama: pengguna.nama })
        .from(pengguna)
        .where(eq(pengguna.kolektorKantorId, aktor.kantorId))
        .orderBy(asc(pengguna.nama));
      return Promise.all(
        kolektor.map(async (orang) => ({
          kolektor: orang,
          ...(await angka(k, aktor, mulai, selesai, orang.id)),
        })),
      );
    },

    /**
     * Deret performa penagihan harian (aturan-usaha N) — paling panjang 366 hari.
     * `jenis`: harian (bawaan, N1), mingguan · tempoan (N3), semua (N4).
     */
    async performa(
      aktor: Aktor,
      s: { mulai?: string; selesai?: string; kolektorId?: string; jenis?: JenisPerforma },
    ) {
      const { kolektorId, mulai, selesai } = await saring(k, aktor, s);
      if (selisihHari(mulai, selesai) >= RENTANG_PERFORMA_MAKS) {
        throw melanggar("RENTANG_TERLALU_PANJANG", `Paling panjang ${RENTANG_PERFORMA_MAKS} hari`);
      }
      const jenis = s.jenis ?? "harian";
      if (jenis === "harian") return performaHarian(k, aktor, kolektorId, mulai, selesai);
      if (jenis === "semua") {
        // N4: ketiga deret mencakup tanggal yang sama, jadi sejajar menurut indeks.
        const harian = await performaHarian(k, aktor, kolektorId, mulai, selesai);
        const mingguan = await performaPeriodik(k, aktor, "mingguan", kolektorId, mulai, selesai);
        const tempoan = await performaPeriodik(k, aktor, "tempoan", kolektorId, mulai, selesai);
        return harian.map((h, i) => {
          const lain = [mingguan[i], tempoan[i]].flatMap((x) => (x ? [x] : []));
          return { tanggal: h.tanggal, ...gabungPerforma([h, ...lain]), wajib: null, tepat: null };
        });
      }
      // N3 (6 Des 2026): mingguan & tempoan per orang.
      return performaOrang(k, aktor, jenis, kolektorId, mulai, selesai);
    },
  };
}
