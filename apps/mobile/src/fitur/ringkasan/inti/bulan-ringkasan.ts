import { namaBulan } from "@opennael/format";
import { daftarBulanBerdata } from "../../../lib/bulan";

export interface Rentang {
  mulai: string;
  selesai: string;
}

/** Satu pil bulan Ringkasan. */
export interface BulanRingkasan {
  /** "2026-12". */
  kunci: string;
  /** "Bulan Ini" · "Bulan Lalu" · "Oktober 26". */
  pil: string;
  /** Teks kecil di atas pil: "Desember 2026 · s/d 6" / "Oktober 2026". */
  judul: string;
  rentang: Rentang;
  /** Rentang sepadan bulan sebelumnya + labelnya; null = bulan sebelumnya tak berdata. */
  pembanding: { rentang: Rentang; label: string } | null;
}

function bulanSebelum(bulan: string): string {
  const [th, bl] = bulan.split("-").map(Number);
  return new Date(Date.UTC(th ?? 1970, (bl ?? 1) - 2, 1)).toISOString().slice(0, 7);
}

function hariAkhir(bulan: string): number {
  const [th, bl] = bulan.split("-").map(Number);
  return new Date(Date.UTC(th ?? 1970, bl ?? 1, 0)).getUTCDate();
}

const tgl = (bulan: string, hari: number) => `${bulan}-${String(hari).padStart(2, "0")}`;
const namaSaja = (bulan: string) => namaBulan(bulan).split(" ")[0] ?? bulan;

/**
 * PIL BULAN RINGKASAN (6 Des 2026, keputusan pemilik): selalu **Bulan Ini**; bulan sebelumnya
 * hanya yang punya data (`adaData`, dari `GET /ringkasan/bulan`), terbaru dulu — yang tepat
 * sebelum bulan ini bernama **Bulan Lalu**, sisanya "Oktober 26", "September 26", ….
 *
 * Pembanding: Bulan Ini dibanding bulan lalu tanggal SEPADAN (1–6 Des vs 1–6 Nov, dipangkas ke
 * akhir bulan); bulan yang sudah lewat dibanding bulan sebelumnya penuh. Bulan sebelumnya
 * tanpa data = tanpa pembanding. PURE.
 */
export function daftarBulanRingkasan(
  hariIni: string,
  adaData: readonly string[],
): BulanRingkasan[] {
  const ada = new Set(adaData);
  const sampai = Number(hariIni.slice(8, 10));
  const pembanding = (bulan: string, sepadan: number | null) => {
    const b = bulanSebelum(bulan);
    if (!ada.has(b)) return null;
    const akhir = sepadan === null ? hariAkhir(b) : Math.min(sepadan, hariAkhir(b));
    return {
      rentang: { mulai: tgl(b, 1), selesai: tgl(b, akhir) },
      label: sepadan === null ? namaSaja(b) : `${namaSaja(b)} 1–${akhir}`,
    };
  };
  return daftarBulanBerdata(hariIni, adaData).map((b) => ({
    kunci: b.kunci,
    pil: b.pil,
    judul: b.judul,
    rentang: { mulai: b.mulai, selesai: b.selesai },
    pembanding: pembanding(b.kunci, b.bulanIni ? sampai : null),
  }));
}
