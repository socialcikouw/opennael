import { z } from "zod";
import { orang, tanggal } from "../bersama/dasar";
import { jenisPinjamanSchema } from "../pembiayaan/pinjaman";

/**
 * RINGKASAN (web bos; pengawas & kolektor membaca miliknya) — angka satu
 * rentang tanggal, per kolektor, dan deret performa penagihan harian
 * (aturan-usaha N). Semua dari catatan berlaku; yang batal tidak dihitung.
 */

/** Rentang; tanpa isian = hari ini. Kolektor selalu dibatasi ke dirinya. */
export const saringRingkasanSchema = z.object({
  mulai: tanggal.optional(),
  selesai: tanggal.optional(),
  kolektorId: z.uuid().optional(),
});

/**
 * `GET /ringkasan` — `jenis` (opsional) menyaring `penagihan` & `akad` ke satu jenis
 * pinjaman; `kasLapangan` dan `perJenis` tidak ikut tersaring (kas tak berjenis).
 */
export const saringRingkasanJenisSchema = saringRingkasanSchema.extend({
  jenis: jenisPinjamanSchema.optional(),
});

/**
 * `GET /ringkasan/performa` — jenis yang diukur (aturan-usaha N): `harian` (bawaan,
 * N1), `mingguan` · `tempoan` (N3), atau `semua` (N4: ketiganya dijumlah).
 */
export const jenisPerformaSchema = z.enum(["harian", "mingguan", "tempoan", "semua"]);
export type JenisPerforma = z.infer<typeof jenisPerformaSchema>;

export const saringPerformaSchema = saringRingkasanSchema.extend({
  jenis: jenisPerformaSchema.default("harian"),
});

export const angkaRingkasanSchema = z.object({
  /** Setoran dari nasabah — menurut pencatat & tanggal transaksi. */
  penagihan: z.object({
    jumlahSetoran: z.number(),
    setoranMurni: z.number(),
    setoranPelunasan: z.number(),
    tabunganKeluar: z.number(),
    /** murni + pelunasan − tabungan keluar. */
    storting: z.number(),
    /** Bagian setoran yang dibayar lewat transfer (dicatat kasir), ikut saringan jenis. */
    transfer: z.number(),
  }),
  /** Akad (bukan salinan migrasi) — menurut pencair & tanggal akad. */
  akad: z.object({
    jumlahAkad: z.number(),
    droping: z.number(),
    dropBaru: z.number(),
    dropGulung: z.number(),
    pokokBerkurang: z.number(),
    potonganAdmin: z.number(),
    tabunganMasuk: z.number(),
    pencairan: z.number(),
  }),
  /**
   * Pinjaman yang kini lunas & Σ pokoknya, menurut tanggal & pencatat setoran pelunasannya
   * (digulung tidak). Kartu Pokok Lunas Ringkasan HP (6 Des 2026); ikut saringan jenis.
   */
  lunas: z.object({ jumlah: z.number(), pokok: z.number() }),
  /** Hari kolektor & setoran sore. */
  kasLapangan: z.object({
    hariKerja: z.number(),
    kasLapangan: z.number(),
    uangJalan: z.number(),
    transfer: z.number(),
    biayaTakTerduga: z.number(),
    tunaiDiterima: z.number(),
    tekor: z.number(),
    lebihSetor: z.number(),
  }),
});

/**
 * Storting & droping satu jenis pinjaman — komposisi per jenis (tak ikut saringan jenis).
 * Penyusun storting & droping (6 Des 2026, rincian Ringkasan HP per bulan).
 */
export const angkaPerJenisSchema = z.object({
  jenis: jenisPinjamanSchema,
  jumlahSetoran: z.number(),
  storting: z.number(),
  setoranMurni: z.number(),
  setoranPelunasan: z.number(),
  tabunganKeluar: z.number(),
  jumlahAkad: z.number(),
  droping: z.number(),
  dropBaru: z.number(),
  dropGulung: z.number(),
  jumlahLunas: z.number(),
  pokokLunas: z.number(),
});

export const ringkasanSchema = angkaRingkasanSchema.extend({
  mulai: z.string(),
  selesai: z.string(),
  /** Selalu tiga baris: harian, mingguan, tempoan. */
  perJenis: z.array(angkaPerJenisSchema),
});

export const ringkasanKolektorSchema = angkaRingkasanSchema.extend({ kolektor: orang });

/** `GET /ringkasan/performa` — paling panjang 366 hari. */
export const performaHarianSchema = z.object({
  tanggal: z.string(),
  setoranMurni: z.number(),
  /** Angsuran berjalan harian akhir kemarin − angsuran mati hari ini; null = belum ada potret. */
  patokan: z.number().nullable(),
  persentase: z.number().nullable(),
  /**
   * Mingguan & tempoan PER ORANG (aturan-usaha N3, 6 Des 2026): wajib & tepat hari itu
   * (persentase = tepat ÷ wajib; patokan null). Harian & semua: null.
   */
  wajib: z.number().nullable(),
  tepat: z.number().nullable(),
});

/**
 * `GET /ringkasan/bulan` — bulan (`YYYY-MM`, terbaru dulu, paling banyak 24) yang punya
 * storting atau droping: setoran berlaku menurut pencatat, akad (bukan salinan) tak batal
 * menurut pencair. Pil bulan Ringkasan HP (6 Des 2026). Kolektor: miliknya.
 */
export const saringBulanRingkasanSchema = z.object({ kolektorId: z.uuid().optional() });
export const bulanRingkasanSchema = z.array(z.string());

export type Ringkasan = z.infer<typeof ringkasanSchema>;
export type AngkaPerJenis = z.infer<typeof angkaPerJenisSchema>;
