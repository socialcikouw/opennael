import { WARNA } from "@/tema";
import type { KunciTingkat } from "./tingkat";

/**
 * Warna tiap tingkat performa (keputusan pemilik 29 Nov 2026): Sempurna terakota, Istimewa
 * hijau — keduanya kapsul PEKAT; Baik biru, Lumayan ungu, Buruk merah — kapsul lembut.
 * Terakota di sini pengecualian sadar dari aturan "terakota = merek & aksi": kapsulnya coral
 * bertulisan GELAP (bukan tombol: tanpa ikon, kecil, di samping angka). Tanpa ikon centang.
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
    isi: WARNA.utamaIsi,
    lembut: WARNA.utamaLembut,
    teks: WARNA.utama,
    kapsul: { latar: WARNA.utamaIsi, teks: WARNA.teksAtasUtama },
  },
  istimewa: {
    isi: WARNA.sukses,
    lembut: WARNA.suksesLembut,
    teks: WARNA.sukses,
    kapsul: { latar: WARNA.sukses, teks: WARNA.teksAtasSukses },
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
    kapsul: { latar: WARNA.tingkatLumayanLembut, teks: WARNA.tingkatLumayanTeks },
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
