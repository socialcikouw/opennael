import type { PemutihanLapangan } from "@opennael/contracts";
import { and, asc, eq, sql } from "drizzle-orm";
import type { Db } from "../../../platform/db/klien";
import { nasabah, pinjaman, ruteWilayah, wilayah } from "../../../platform/db/skema";
import type { Aktor } from "../../../platform/http/aktor";
import { wajibPeran } from "../../../platform/http/peran";

/**
 * DAFTAR PEMUTIHAN kolektor (6 Des 2026, tab Pemutihan Portofolio HP): pinjaman berstatus
 * diputihkan milik nasabah yang kini dipegangnya — saldo yang dihapus bos, alasan, keterangan,
 * tanggal. Urut rute kolektor (seperti daftar tagih), lalu kampung & nama. Satu kueri.
 */
export function buatKueriPemutihan(deps: { db: Db }) {
  return {
    async pemutihan(aktor: Aktor): Promise<PemutihanLapangan[]> {
      wajibPeran(aktor, "kolektor");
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
          angsuran: pinjaman.angsuran,
          saldo: pinjaman.saldo,
          tabungan: nasabah.saldoTabungan,
          tanggalAkad: pinjaman.tanggalAkad,
          tanggalDiputihkan: pinjaman.tanggalSelesai,
          alasan: pinjaman.alasanPemutihan,
          keterangan: pinjaman.keteranganPemutihan,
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
            eq(pinjaman.status, "diputihkan"),
          ),
        )
        .orderBy(sql`${ruteWilayah.urutan} ASC NULLS LAST`, asc(wilayah.nama), asc(nasabah.nama));
      // Penanda pemutihan selalu terisi untuk status diputihkan (CHECK pinjaman_pemutihan_check).
      return baris.map(
        ({ nasabahId, nama, kampung, tanggalDiputihkan, alasan, keterangan, ...p }) => ({
          ...p,
          nasabah: { id: nasabahId, nama, kampung },
          tanggalDiputihkan: tanggalDiputihkan ?? p.tanggalAkad,
          alasan: alasan ?? "lainnya",
          keterangan: keterangan ?? "",
        }),
      );
    },
  };
}
