import { WARNA } from "@/tema";
import type { KunciTingkat } from "./tingkat";

/**
 * Warna tiap tingkat performa (rombak 29 Nov 2026) — HANYA tiga warna arti tema: hijau =
 * berhasil, amber = peringatan, merah = bahaya (terakota merek & tinta hitam tak dipakai lagi).
 * Penuh & Baik sama-sama hijau, dibedakan KEPEKATAN: Penuh kapsul pekat + ✓, Baik lembut;
 * batang/cincin Penuh hijau tua, Baik hijau sedang.
 *   `isi`        batang grafik, cincin, titik legenda;
 *   `lembut`     latar kartu;
 *   `teks`       tulisan/nominal di atas `lembut` atau alas biasa;
 *   `kapsul`     latar & tulisan kapsul tingkat/persen (Penuh pekat, lainnya lembut).
 * Kontras pasangan teks diuji `tema/token.test.ts`.
 */
export const WARNA_TINGKAT: Record<
  KunciTingkat,
  { isi: string; lembut: string; teks: string; kapsul: { latar: string; teks: string } }
> = {
  penuh: {
    isi: WARNA.sukses,
    lembut: WARNA.suksesLembut,
    teks: WARNA.sukses,
    kapsul: { latar: WARNA.sukses, teks: WARNA.teksAtasSukses },
  },
  baik: {
    isi: WARNA.suksesSedang,
    lembut: WARNA.suksesLembut,
    teks: WARNA.sukses,
    kapsul: { latar: WARNA.suksesMuda, teks: WARNA.suksesTua },
  },
  kurang: {
    isi: WARNA.waspada,
    lembut: WARNA.waspadaLembut,
    teks: WARNA.waspada,
    kapsul: { latar: WARNA.waspadaMuda, teks: WARNA.waspadaTua },
  },
  buruk: {
    isi: WARNA.bahaya,
    lembut: WARNA.bahayaLembut,
    teks: WARNA.bahayaTeks,
    kapsul: { latar: WARNA.bahayaMuda, teks: WARNA.bahayaTua },
  },
  kosong: {
    isi: WARNA.garisTegas,
    lembut: WARNA.isiNetral,
    teks: WARNA.redup,
    kapsul: { latar: WARNA.isiNetral, teks: WARNA.teksLabel },
  },
};
