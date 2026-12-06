import type { NamaIkon } from "../ui/daftar-ikon";
import type { SegmenVM, SelisihVM } from "./komposisi";

/**
 * KONTRAK VM KARTU STATISTIK bersama layar Rekap (Ringkasan, Performa, Portofolio — rupa
 * aplikasi lama, 27 Nov 2026). Tiap fitur menyusun VM-nya sendiri di `inti/` (murni, diuji);
 * komponen di folder ini hanya menempelkan angka & teks. Angka = rupiah, kecuali `satuan`
 * diisi (mis. "nasabah") — lalu tampil "12 nasabah".
 */

export type { SegmenVM, SelisihVM };

export interface RincianVM {
  ikon: NamaIkon;
  label: string;
  nilai: number;
  /** Diisi = hitungan ("12 orang"), bukan rupiah. */
  satuan?: string;
  /** Warna nilai: bahaya (tekor, macet) / sukses (lebih setor). */
  nada?: "bahaya" | "sukses";
  /** Naik/turun baris ini terhadap pembanding (kecil di bawah nilai). */
  selisih?: SelisihVM | null;
}

export interface KartuVM {
  kunci: string;
  judul: string;
  ikon: NamaIkon;
  nilai: number;
  /** Diisi = hitungan, bukan rupiah. */
  satuan?: string;
  rumus: string | null;
  /** Keterangan kecil di bawah rumus. */
  meta: string | null;
  selisih: SelisihVM | null;
  segmen: SegmenVM[] | null;
  rincian: RincianVM[];
  /** 2×2 keping (4 rincian) atau daftar baris. */
  grid: boolean;
  kaki: RincianVM | null;
  /** Kartu bisa diketuk menuju rincian (fitur memutuskan tujuannya); null = tidak. */
  daftar: string | null;
}

/** Satu keping di kaki kartu sorot; `satuan` diisi = hitungan ("3 hari"), bukan rupiah. */
export interface KepingVM {
  label: string;
  /** Bagian bar komposisi yang diwakilinya (0, 1, …) — titik sewarna di depan label. */
  titik?: number;
  /** Baris kecil redup di bawah nilai (keping rinci): "40 nasabah". */
  keterangan?: string;
  nilai: number;
  satuan?: string;
  selisih?: SelisihVM | null;
}

export interface SorotVM {
  label: string;
  ikon: NamaIkon;
  nilai: number;
  /** Tulisan kecil di samping angka ("/hari", "sekali bayar") — irama target. */
  akhiran?: string;
  /** Kartu terang tanpa isi (angka 0, tanpa pembanding): kalimat penggantinya. */
  teksKosong?: string;
  /** Diisi = hitungan ("21 hari"), bukan rupiah. */
  satuan?: string;
  /** Keping kecil di kepala: "Perkiraan", "Sudah Dibayar", "Minus", "12% macet". */
  lencana: string | null;
  rumus: string;
  selisih: SelisihVM | null;
  segmen: SegmenVM[] | null;
  keping: KepingVM[];
  /** Satu keping di bawah, di tengah (mis. Tabungan keluar). */
  kepingBawah: KepingVM | null;
  /**
   * Baris kecil tepat di bawah angka besar (mis. Saldo Lapangan per jenis saat Semua):
   * label + keterangan kiri ("Harian" / "25 nasabah"), nominal rata kanan.
   */
  baris?: BarisSorotVM[] | null;
  /**
   * `rumus` yang sebagiannya berwarna arti (mis. nominal naik hijau / turun merah); diisi =
   * dicetak menggantikan `rumus` (isinya sama).
   */
  rumusBagian?: BagianTeksVM[] | null;
}

/** Potongan kalimat; `nada` diisi = berwarna tebal (baik hijau, buruk merah, netral putih). */
export interface BagianTeksVM {
  teks: string;
  nada?: "baik" | "buruk" | "netral";
}

/** Satu baris kartu rincian per kelompok (Ringkasan, Mutasi Kas). */
export interface BarisRincian {
  label: string;
  nilai: number;
  /** Baris pokok kelompok (Storting X) — tebal. */
  utama?: boolean;
  /** Mengurangi (Tabungan Keluar) — dicetak "−Rp …". */
  kurang?: boolean;
}

/** Satu kelompok kartu rincian: judul kecil + keterangan + baris; bisa diketuk bila `bisaDibuka`. */
export interface KelompokRincian {
  judul: string;
  /** Kunci untuk `onBuka` (bawaan: judul). */
  kunci?: string;
  /** Kecil di samping judul, mis. "12 setoran". */
  keterangan?: string;
  bisaDibuka?: boolean;
  baris: BarisRincian[];
}

/** Satu baris di bawah angka kartu sorot; `nilai` rupiah. */
export interface BarisSorotVM {
  label: string;
  nilai: number;
  keterangan: string;
}

/** "Rp 1.250.000" atau "12 nasabah". */
export function teksNilai(
  nilai: number,
  satuan: string | undefined,
  rupiah: (n: number) => string,
): string {
  return satuan ? `${nilai.toLocaleString("id-ID")} ${satuan}` : rupiah(nilai);
}
