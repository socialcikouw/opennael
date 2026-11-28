import { WARNA } from "@/tema";
import type { KunciTingkat } from "./tingkat";

/**
 * Warna tiap tingkat performa (keputusan pemilik 29 Nov 2026): Sempurna hijau, Istimewa biru,
 * Baik ungu, Lumayan amber, Buruk merah — tanpa terakota (merek tetap untuk aksi). KEPEKATAN
 * menonjolkan kedua ujung: Sempurna, Istimewa & Buruk kapsul PEKAT bertulisan putih; Baik &
 * Lumayan lembut. Biru (Istimewa) & ungu (Baik) bersebelahan tetap terbedakan: pekat vs lembut.
 * Tanpa ikon.
 *   `isi`     batang grafik, cincin, titik legenda;
 *   `lembut`  latar kartu (semburat);
 *   `teks`    tulisan/nominal di atas `lembut` atau alas biasa;
 *   `kapsul`  latar & tulisan kapsul tingkat/persen.
 * Kontras pasangan teks diuji `tema/token.test.ts`.
 */
export const WARNA_TINGKAT: Record<
  KunciTingkat,
  { isi: string; lembut: string; teks: string; kapsul: { latar: string; teks: string } }
> = {
  sempurna: {
    isi: WARNA.sukses,
    lembut: WARNA.suksesLembut,
    teks: WARNA.sukses,
    kapsul: { latar: WARNA.sukses, teks: WARNA.teksAtasSukses },
  },
  istimewa: {
    isi: WARNA.tingkatIstimewaIsi,
    lembut: WARNA.tingkatIstimewaLatar,
    teks: WARNA.tingkatIstimewaTeks,
    kapsul: { latar: WARNA.tingkatIstimewaIsi, teks: WARNA.tingkatIstimewaTeksAtas },
  },
  baik: {
    isi: WARNA.tingkatBaikIsi,
    lembut: WARNA.tingkatBaikLatar,
    teks: WARNA.tingkatBaikTeks,
    kapsul: { latar: WARNA.tingkatBaikLembut, teks: WARNA.tingkatBaikTeks },
  },
  lumayan: {
    isi: WARNA.waspada,
    lembut: WARNA.waspadaLembut,
    teks: WARNA.waspada,
    kapsul: { latar: WARNA.waspadaMuda, teks: WARNA.waspadaTua },
  },
  buruk: {
    isi: WARNA.bahaya,
    lembut: WARNA.bahayaLembut,
    teks: WARNA.bahayaTeks,
    kapsul: { latar: WARNA.bahaya, teks: WARNA.teksAtasBahaya },
  },
  kosong: {
    isi: WARNA.garisTegas,
    lembut: WARNA.isiNetral,
    teks: WARNA.redup,
    kapsul: { latar: WARNA.isiNetral, teks: WARNA.teksLabel },
  },
};
