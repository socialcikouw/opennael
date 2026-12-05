import { namaBulan } from "@opennael/format";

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
/** "Oktober 2026" → "Oktober 26". */
const pilBulan = (bulan: string) => namaBulan(bulan).replace(/(\d{2})(\d{2})$/, "$2");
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
  const ini = hariIni.slice(0, 7);
  const lalu = bulanSebelum(ini);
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

  const daftar: BulanRingkasan[] = [
    {
      kunci: ini,
      pil: "Bulan Ini",
      judul: sampai === 1 ? namaBulan(ini) : `${namaBulan(ini)} · s/d ${sampai}`,
      rentang: { mulai: tgl(ini, 1), selesai: hariIni },
      pembanding: pembanding(ini, sampai),
    },
  ];
  for (const b of [...ada]
    .filter((x) => x < ini)
    .sort()
    .reverse()) {
    daftar.push({
      kunci: b,
      pil: b === lalu ? "Bulan Lalu" : pilBulan(b),
      judul: namaBulan(b),
      rentang: { mulai: tgl(b, 1), selesai: tgl(b, hariAkhir(b)) },
      pembanding: pembanding(b, null),
    });
  }
  return daftar;
}
