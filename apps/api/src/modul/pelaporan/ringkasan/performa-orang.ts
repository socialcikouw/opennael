import {
  type BahanMingguan,
  type BahanTempoan,
  geserTanggal,
  ketepatanMingguan,
  lunasTepatTempoan,
  persenOrang,
} from "@opennael/domain";
import { and, between, eq, gte, inArray, isNull, lt, ne, or } from "drizzle-orm";
import { liburNasabah, nasabah, pinjaman, transaksi } from "../../../platform/db/skema";
import { jatuhTempoTempoan } from "../../../platform/db/tempo";
import type { Aktor } from "../../../platform/http/aktor";
import { jumlah, type Konteks } from "./data";

/**
 * Deret performa MINGGUAN & TEMPOAN PER ORANG — aturan-usaha N3a & N3b (6 Des 2026, cara
 * aplikasi lama): tiap hari `wajib` & `tepat` (orang) dan `persentase` = tepat ÷ wajib;
 * `patokan` null (bukan rupiah). Setoran murni jenis itu tetap disertakan (keterangan).
 * Pemegang = pegangan kolektor sekarang (`nasabah.kolektor_id`).
 */
export async function performaOrang(
  k: Konteks,
  aktor: Aktor,
  jenis: "mingguan" | "tempoan",
  kolektorId: string | undefined,
  mulai: string,
  selesai: string,
) {
  const hariIni = await k.hariIni(aktor);
  const murni = await k.db
    .select({ tanggal: transaksi.tanggal, murni: jumlah(transaksi.setoranMurni) })
    .from(transaksi)
    .innerJoin(pinjaman, eq(pinjaman.id, transaksi.pinjamanId))
    .where(
      and(
        eq(transaksi.kantorId, aktor.kantorId),
        between(transaksi.tanggal, mulai, selesai),
        isNull(transaksi.dibatalkanAt),
        eq(pinjaman.jenis, jenis),
        kolektorId ? eq(transaksi.pencatatId, kolektorId) : undefined,
      ),
    )
    .groupBy(transaksi.tanggal);
  const murniPer = new Map(murni.map((b) => [b.tanggal as string, b.murni]));

  // Pinjaman relevan: bukan batal, akad sebelum hari terakhir, belum selesai sebelum hari pertama.
  const daftar = await k.db
    .select({
      id: pinjaman.id,
      tanggalAkad: pinjaman.tanggalAkad,
      status: pinjaman.status,
      tanggalSelesai: pinjaman.tanggalSelesai,
      jatuhTempo: jatuhTempoTempoan(),
    })
    .from(pinjaman)
    .innerJoin(nasabah, eq(nasabah.id, pinjaman.nasabahId))
    .where(
      and(
        eq(pinjaman.kantorId, aktor.kantorId),
        eq(pinjaman.jenis, jenis),
        ne(pinjaman.status, "batal"),
        kolektorId ? eq(nasabah.kolektorId, kolektorId) : undefined,
        lt(pinjaman.tanggalAkad, selesai),
        or(isNull(pinjaman.tanggalSelesai), gte(pinjaman.tanggalSelesai, mulai)),
      ),
    );

  let hitung: (hari: string) => { wajib: number; tepat: number };
  if (jenis === "mingguan") {
    const ids = daftar.map((p) => p.id);
    const setoran = ids.length
      ? await k.db
          .select({ pinjamanId: transaksi.pinjamanId, tanggal: transaksi.tanggal })
          .from(transaksi)
          .where(
            and(
              inArray(transaksi.pinjamanId, ids),
              isNull(transaksi.dibatalkanAt),
              between(transaksi.tanggal, geserTanggal(mulai, -6), selesai),
            ),
          )
      : [];
    const libur = ids.length
      ? await k.db
          .select({ pinjamanId: liburNasabah.pinjamanId, tanggal: liburNasabah.tanggal })
          .from(liburNasabah)
          .where(
            and(
              inArray(liburNasabah.pinjamanId, ids),
              between(liburNasabah.tanggal, mulai, selesai),
            ),
          )
      : [];
    const bahan: BahanMingguan[] = daftar.map((p) => ({
      tanggalAkad: p.tanggalAkad,
      status: p.status,
      tanggalSelesai: p.tanggalSelesai,
      setoran: setoran.filter((s) => s.pinjamanId === p.id).map((s) => s.tanggal),
      libur: new Set(libur.filter((l) => l.pinjamanId === p.id).map((l) => l.tanggal)),
    }));
    hitung = (hari) => ketepatanMingguan(bahan, hari);
  } else {
    const bahan: BahanTempoan[] = daftar.flatMap((p) =>
      p.jatuhTempo
        ? [{ jatuhTempo: p.jatuhTempo, status: p.status, tanggalSelesai: p.tanggalSelesai }]
        : [],
    );
    hitung = (hari) => lunasTepatTempoan(bahan, hari, hariIni);
  }

  const deret = [];
  for (let t = mulai; t <= selesai; t = geserTanggal(t, 1)) {
    const h = hitung(t);
    deret.push({
      tanggal: t,
      setoranMurni: murniPer.get(t) ?? 0,
      patokan: null,
      persentase: persenOrang(h),
      wajib: h.wajib,
      tepat: h.tepat,
    });
  }
  return deret;
}
