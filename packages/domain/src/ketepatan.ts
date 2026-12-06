import { geserTanggal, hariPekanDari } from "./kalender";

/**
 * PERFORMA PER ORANG mingguan & tempoan — aturan-usaha N3a & N3b (6 Des 2026, cara aplikasi
 * lama). Harian tetap rupiah (N1). Tanggal = teks `YYYY-MM-DD` kalender kantor. PURE.
 */

/** Status pinjaman yang dibaca ukuran ini. */
type Status = "berjalan" | "macet" | "lunas" | "digulung" | "batal" | "diputihkan";

/** Bahan satu pinjaman mingguan. */
export interface BahanMingguan {
  tanggalAkad: string;
  status: Status;
  tanggalSelesai: string | null;
  /** Tanggal setoran berlaku (angsuran, pelunasan, gulung) pinjaman ini. */
  setoran: readonly string[];
  /** Tanggal pinjaman ini diliburkan. */
  libur: ReadonlySet<string>;
}

export interface HitunganOrang {
  wajib: number;
  tepat: number;
}

/**
 * N3a. Ketepatan hari tagih mingguan pada hari D: wajib = pinjaman (bukan batal) yang hari akadnya
 * sama hari-pekan dengan D, akad sebelum D, masih terbuka pada D (diputihkan pada/sebelum D tidak),
 * dan tak diliburkan pada D; tepat = yang punya setoran dalam D−6 … D.
 */
export function ketepatanMingguan(
  daftar: readonly BahanMingguan[],
  hari: string,
): HitunganOrang & { libur: number } {
  const pekan = hariPekanDari(hari);
  const awal = geserTanggal(hari, -6);
  let wajib = 0;
  let tepat = 0;
  let libur = 0;
  for (const p of daftar) {
    if (p.status === "batal") continue;
    if (p.tanggalAkad >= hari || hariPekanDari(p.tanggalAkad) !== pekan) continue;
    if (p.tanggalSelesai !== null && p.tanggalSelesai < hari) continue;
    if (p.status === "diputihkan" && p.tanggalSelesai !== null && p.tanggalSelesai <= hari)
      continue;
    if (p.libur.has(hari)) {
      libur++;
      continue;
    }
    wajib++;
    if (p.setoran.some((t) => t >= awal && t <= hari)) tepat++;
  }
  return { wajib, tepat, libur };
}

/** Bahan satu pinjaman tempoan. */
export interface BahanTempoan {
  /** Jatuh tempo (hari masuk kerja ke-6, A4). */
  jatuhTempo: string;
  status: Status;
  tanggalSelesai: string | null;
}

/**
 * N3b. Lunas tepat jatuh tempo pada hari D (pinjaman yang jatuh temponya D): tepat = lunas/digulung
 * paling lambat D; telat = sesudahnya; belum = masih terbuka padahal D sudah lewat, atau
 * diputihkan; yang jatuh tempo hari ini & masih terbuka belum dinilai. wajib = tepat + telat + belum.
 */
export function lunasTepatTempoan(
  daftar: readonly BahanTempoan[],
  hari: string,
  hariIni: string,
): HitunganOrang & { telat: number; belum: number } {
  let tepat = 0;
  let telat = 0;
  let belum = 0;
  for (const p of daftar) {
    if (p.status === "batal" || p.jatuhTempo !== hari) continue;
    const selesaiBayar = p.status === "lunas" || p.status === "digulung";
    if (selesaiBayar && p.tanggalSelesai !== null) {
      if (p.tanggalSelesai <= hari) tepat++;
      else telat++;
    } else if (p.status === "diputihkan" || hari < hariIni) {
      belum++;
    }
    // Jatuh tempo hari ini & masih terbuka: belum dinilai.
  }
  return { wajib: tepat + telat + belum, tepat, telat, belum };
}

/** Persen orang: tepat ÷ wajib × 100; null bila wajib 0. */
export function persenOrang(h: HitunganOrang): number | null {
  return h.wajib > 0 ? (h.tepat / h.wajib) * 100 : null;
}
