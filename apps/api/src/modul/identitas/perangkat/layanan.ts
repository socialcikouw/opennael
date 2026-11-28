import type { PerangkatJawaban } from "@opennael/contracts";
import { and, desc, eq, isNull } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { Db } from "../../../platform/db/klien";
import { pengguna, perangkat } from "../../../platform/db/skema";
import type { Aktor } from "../../../platform/http/aktor";
import { bentrok, dilarang, tidakDitemukan } from "../../../platform/http/galat";

/**
 * PERANGKAT YANG MASUK — daftar (bos: seluruh kantor, peran lain: miliknya)
 * dan memutus satu perangkat (HANYA BOS, 29 Nov 2026). Milik sendiri → alasan `keluar`;
 * perangkat karyawan → `diputus`. Berlaku seketika: penjaga perangkat menolak permintaan
 * berikutnya walau token aksesnya belum habis.
 * Docs: schema-perangkat.md.
 */
export interface PerangkatDeps {
  db: Db;
  sekarang?: () => Date;
  /** Penjaga perangkat: lupakan hasil "tertaut" sesudah memutus (berlaku seketika). */
  lupakanPerangkat?: () => void;
}

const pemutus = alias(pengguna, "pemutus");

export function buatLayananPerangkat(deps: PerangkatDeps) {
  const sekarang = deps.sekarang ?? (() => new Date());

  return {
    async daftar(aktor: Aktor, saring: { termasukDiputus?: "true" | "false" | undefined }) {
      const riwayat = saring.termasukDiputus === "true";
      if (riwayat && aktor.peran !== "bos") {
        throw dilarang("PERAN_DILARANG", "Riwayat perangkat hanya untuk bos");
      }
      const baris = await deps.db
        .select({
          id: perangkat.id,
          penggunaId: pengguna.id,
          penggunaNama: pengguna.nama,
          peran: pengguna.peran,
          nama: perangkat.nama,
          platform: perangkat.platform,
          terakhirAktifAt: perangkat.terakhirAktifAt,
          kedaluwarsaAt: perangkat.kedaluwarsaAt,
          dibuatAt: perangkat.dibuatAt,
          diputusAt: perangkat.diputusAt,
          alasanPutus: perangkat.alasanPutus,
          pemutusId: pemutus.id,
          pemutusNama: pemutus.nama,
        })
        .from(perangkat)
        .innerJoin(pengguna, eq(pengguna.id, perangkat.penggunaId))
        .leftJoin(pemutus, eq(pemutus.id, perangkat.diputusOleh))
        .where(
          and(
            eq(perangkat.kantorId, aktor.kantorId),
            aktor.peran === "bos" ? undefined : eq(perangkat.penggunaId, aktor.penggunaId),
            riwayat ? undefined : isNull(perangkat.diputusAt),
          ),
        )
        .orderBy(desc(perangkat.terakhirAktifAt));
      return baris.map(
        (b): PerangkatJawaban => ({
          id: b.id,
          pengguna: { id: b.penggunaId, nama: b.penggunaNama, peran: b.peran },
          nama: b.nama,
          platform: b.platform,
          terakhirAktifAt: b.terakhirAktifAt.toISOString(),
          kedaluwarsaAt: b.kedaluwarsaAt.toISOString(),
          dibuatAt: b.dibuatAt.toISOString(),
          sedangDipakai: b.id === aktor.perangkatId,
          diputus:
            b.diputusAt && b.alasanPutus
              ? {
                  at: b.diputusAt.toISOString(),
                  oleh:
                    b.pemutusId && b.pemutusNama ? { id: b.pemutusId, nama: b.pemutusNama } : null,
                  alasan: b.alasanPutus,
                }
              : null,
        }),
      );
    },

    /**
     * Putus satu perangkat — HANYA BOS (29 Nov 2026): milik sendiri (`keluar`) atau perangkat
     * karyawan (`diputus`). Berlaku seketika lewat penjaga perangkat.
     */
    async putus(aktor: Aktor, id: string) {
      if (aktor.peran !== "bos") {
        throw dilarang("HANYA_BOS_MEMUTUS", "HP karyawan hanya bisa diputus oleh bos");
      }
      const hasil = await deps.db.transaction(async (tx) => {
        const [p] = await tx
          .select({ penggunaId: perangkat.penggunaId, diputusAt: perangkat.diputusAt })
          .from(perangkat)
          .where(and(eq(perangkat.id, id), eq(perangkat.kantorId, aktor.kantorId)))
          .for("update");
        if (!p) throw tidakDitemukan("PERANGKAT_TIDAK_DITEMUKAN", "Perangkat tidak ditemukan");
        const milikSendiri = p.penggunaId === aktor.penggunaId;
        if (p.diputusAt) {
          throw bentrok("PERANGKAT_SUDAH_DIPUTUS", "Perangkat ini sudah tidak tertaut");
        }
        await tx
          .update(perangkat)
          .set({
            diputusAt: sekarang(),
            diputusOleh: aktor.penggunaId,
            alasanPutus: milikSendiri ? "keluar" : "diputus",
          })
          .where(eq(perangkat.id, id));
        return { id, alasan: milikSendiri ? ("keluar" as const) : ("diputus" as const) };
      });
      deps.lupakanPerangkat?.();
      return hasil;
    },
  };
}

export type LayananPerangkat = ReturnType<typeof buatLayananPerangkat>;
