import type { LunasLapangan } from "@opennael/contracts";
import { and, asc, between, eq, sql } from "drizzle-orm";
import type { Db } from "../../../platform/db/klien";
import { nasabah, pinjaman, ruteWilayah, wilayah } from "../../../platform/db/skema";
import type { Aktor } from "../../../platform/http/aktor";
import { wajibPeran } from "../../../platform/http/peran";
import { bacaKalender } from "../../kantor";

/**
 * DAFTAR LUNAS BULAN INI kolektor (6 Des 2026, tab Selesai Portofolio HP): pinjaman berstatus
 * lunas (digulung tidak) dengan tanggal selesai 1 s/d hari ini bulan berjalan, milik nasabah
 * yang kini dipegangnya — Σ tabungan keluar setoran berlakunya, dan apa yang terjadi SESUDAH
 * lunas: `diblokir` (nasabah kini diblokir — DIDAHULUKAN: blokir hanya lewat pemutihan pinjaman
 * berikutnya, jadi nasabah yang diblokir pasti sudah pinjam lagi), `pinjam_lagi` (ada pinjaman
 * ke- berikutnya yang tak batal), selain itu `belum`. Urut rute kolektor, kampung, nama.
 */
export function buatKueriLunas(deps: { db: Db; sekarang?: (() => Date) | undefined }) {
  const sekarang = deps.sekarang ?? (() => new Date());
  return {
    async lunas(aktor: Aktor): Promise<LunasLapangan[]> {
      wajibPeran(aktor, "kolektor");
      const { tanggal } = await bacaKalender(deps.db, aktor.kantorId, sekarang());
      const baris = await deps.db
        .select({
          id: pinjaman.id,
          nasabahId: nasabah.id,
          nama: nasabah.nama,
          kampung: wilayah.nama,
          ruteKe: ruteWilayah.urutan,
          pinjamanKe: pinjaman.pinjamanKe,
          jenis: pinjaman.jenis,
          pokok: pinjaman.pokok,
          tanggalAkad: pinjaman.tanggalAkad,
          tanggalLunas: pinjaman.tanggalSelesai,
          tabunganKeluar: sql<number>`coalesce((
            select sum(t.tabungan_keluar) from transaksi t
            where t.pinjaman_id = ${pinjaman.id} and t.dibatalkan_at is null), 0)`.mapWith(Number),
          pinjamLagi: sql<boolean>`exists (
            select 1 from pinjaman p2
            where p2.nasabah_id = ${pinjaman.nasabahId}
              and p2.pinjaman_ke > ${pinjaman.pinjamanKe} and p2.status <> 'batal')`,
          diblokirAt: nasabah.diblokirAt,
        })
        .from(pinjaman)
        .innerJoin(nasabah, eq(nasabah.id, pinjaman.nasabahId))
        .innerJoin(wilayah, eq(wilayah.id, nasabah.wilayahId))
        .leftJoin(
          ruteWilayah,
          and(
            eq(ruteWilayah.kolektorId, aktor.penggunaId),
            eq(ruteWilayah.wilayahId, nasabah.wilayahId),
          ),
        )
        .where(
          and(
            eq(pinjaman.kantorId, aktor.kantorId),
            eq(nasabah.kolektorId, aktor.penggunaId),
            eq(pinjaman.status, "lunas"),
            between(pinjaman.tanggalSelesai, `${tanggal.slice(0, 7)}-01`, tanggal),
          ),
        )
        .orderBy(sql`${ruteWilayah.urutan} ASC NULLS LAST`, asc(wilayah.nama), asc(nasabah.nama));
      return baris.map(
        ({ nasabahId, nama, kampung, tanggalLunas, pinjamLagi, diblokirAt, ...p }) => ({
          ...p,
          nasabah: { id: nasabahId, nama, kampung },
          tanggalLunas: tanggalLunas ?? p.tanggalAkad,
          setelah: diblokirAt ? "diblokir" : pinjamLagi ? "pinjam_lagi" : "belum",
        }),
      );
    },
  };
}
