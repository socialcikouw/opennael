import { WARNA } from "@/tema";
import type { KunciTingkat } from "./tingkat";

/**
 * Warna tiap tingkat performa (keputusan pemilik 29 Nov 2026): Sempurna hijau, Istimewa biru,
 * Baik toska, Lumayan kuning, Buruk merah — tanpa terakota (merek tetap untuk aksi); ungu &
 * amber dibuang karena mirip biru & merah. Sempurna, Istimewa & Buruk kapsul PEKAT bertulisan
 * putih; Baik lembut; Lumayan kuning cerah bertulisan coklat tua. Tanpa ikon.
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
    isi: WARNA.tingkatLumayanIsi,
    lembut: WARNA.tingkatLumayanLatar,
    teks: WARNA.tingkatLumayanTeks,
    kapsul: { latar: WARNA.tingkatLumayanKapsul, teks: WARNA.tingkatLumayanTeksAtas },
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
