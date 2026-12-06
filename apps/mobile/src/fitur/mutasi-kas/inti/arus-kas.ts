import type { HariKas, RincianKasJawaban } from "@opennael/contracts";

/**
 * SEGMEN MUTASI KAS (Ringkasan, Mode Rekap) — arus kas kolektor hari ini menurut aturan-usaha
 * I1: kas lapangan + storting + tabungan masuk + admin − droping − transfer −
 * biaya tak terduga = tunai yang harus disetor. Angkanya dari server
 * (`GET /hari-kolektor`, rincian milik kolektor sendiri); di sini hanya
 * disusun menjadi baris dan keadaan hari. PURE.
 */

export interface BarisArus {
  kunci: keyof RincianKasJawaban;
  label: string;
  /** Tanda di depan label: masuk (+), keluar (−), atau titik awal. */
  tanda: "awal" | "masuk" | "keluar";
  nilai: number;
}

export function barisArusKas(r: RincianKasJawaban): BarisArus[] {
  return [
    {
      kunci: "kasLapangan",
      label: "Kas Lapangan (dibawa pagi)",
      tanda: "awal",
      nilai: r.kasLapangan,
    },
    { kunci: "storting", label: "Storting", tanda: "masuk", nilai: r.storting },
    {
      kunci: "tabunganMasuk",
      label: "Tabungan Masuk Akad",
      tanda: "masuk",
      nilai: r.tabunganMasuk,
    },
    { kunci: "potonganAdmin", label: "Potongan Admin", tanda: "masuk", nilai: r.potonganAdmin },
    { kunci: "droping", label: "Droping", tanda: "keluar", nilai: r.droping },
    { kunci: "transfer", label: "Transfer Setoran", tanda: "keluar", nilai: r.transfer },
    { kunci: "biaya", label: "Biaya Tak Terduga", tanda: "keluar", nilai: r.biaya },
  ];
}

/**
 * Baris arus yang TAMPIL di kartu Mutasi Kas (6 Des 2026): kas lapangan selalu; baris masuk/keluar
 * bernilai nol disembunyikan supaya tak ramai. Jumlahnya tetap = tunai seharusnya. PURE.
 */
export function barisArusTampil(r: RincianKasJawaban): BarisArus[] {
  return barisArusKas(r).filter((b) => b.tanda === "awal" || b.nilai !== 0);
}

/**
 * Keadaan hari kolektor dari sisi kas, urut alur sehari:
 * belum absen → tidak kerja | lapangan (laporan belum dibuka) → laporan dibuka
 * (menunggu kasir) → kas diterima (terkunci, ada tekor/lebih setor).
 */
export type KeadaanKas = "belum-absen" | "tidak-kerja" | "lapangan" | "laporan" | "diterima";

export function keadaanKas(h: HariKas | undefined): KeadaanKas {
  if (!h) return "belum-absen";
  if (h.absensi === "tidak_kerja") return "tidak-kerja";
  if (h.serahTerima) return "diterima";
  if (h.laporanDibukaAt) return "laporan";
  return "lapangan";
}
