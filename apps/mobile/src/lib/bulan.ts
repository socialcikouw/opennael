import { namaBulan } from "@opennael/format";

/**
 * PIL BULAN layar Rekap (Performa, Riwayat Kas) — Bulan Ini lalu lima bulan lalu (seperti aplikasi lama). Bulan
 * berjalan dibaca sampai hari ini; bulan lalu penuh. PURE.
 */
export interface BulanPerforma {
  /** "2026-11". */
  kunci: string;
  /** "Bulan Ini" / "Oktober 2026". */
  pil: string;
  /** "November 2026 · s/d 27" / "Oktober 2026". */
  judul: string;
  mulai: string;
  selesai: string;
  bulanIni: boolean;
}

function bulanSebelum(bulan: string): string {
  const [th, bl] = bulan.split("-").map(Number);
  return new Date(Date.UTC(th ?? 1970, (bl ?? 1) - 2, 1)).toISOString().slice(0, 7);
}

function akhirBulan(bulan: string): string {
  const [th, bl] = bulan.split("-").map(Number);
  const hari = new Date(Date.UTC(th ?? 1970, bl ?? 1, 0)).getUTCDate();
  return `${bulan}-${String(hari).padStart(2, "0")}`;
}

export function daftarBulan(hariIni: string, lalu = 5): BulanPerforma[] {
  const ini = hariIni.slice(0, 7);
  const tgl = Number(hariIni.slice(8, 10));
  const daftar: BulanPerforma[] = [
    {
      kunci: ini,
      pil: "Bulan Ini",
      judul: tgl === 1 ? namaBulan(ini) : `${namaBulan(ini)} · s/d ${tgl}`,
      mulai: `${ini}-01`,
      selesai: hariIni,
      bulanIni: true,
    },
  ];
  let b = ini;
  for (let i = 0; i < lalu; i++) {
    b = bulanSebelum(b);
    daftar.push({
      kunci: b,
      pil: namaBulan(b),
      judul: namaBulan(b),
      mulai: `${b}-01`,
      selesai: akhirBulan(b),
      bulanIni: false,
    });
  }
  return daftar;
}

/** "Oktober 2026" → "Oktober 26". */
const pilPendek = (bulan: string) => namaBulan(bulan).replace(/(\d{2})(\d{2})$/, "$2");

/**
 * PIL BULAN BERDATA (Ringkasan & Performa, 6 Des 2026, keputusan pemilik): selalu **Bulan Ini**
 * (s/d hari ini); bulan sebelumnya hanya yang ada di `adaData` (`YYYY-MM`, dari
 * `GET /ringkasan/bulan`), terbaru dulu — yang tepat sebelum bulan ini bernama **Bulan Lalu**,
 * sisanya "Oktober 26", "September 26", …; bulan lewat penuh. PURE.
 */
export function daftarBulanBerdata(hariIni: string, adaData: readonly string[]): BulanPerforma[] {
  const [ini] = daftarBulan(hariIni, 0);
  if (!ini) return [];
  const lalu = bulanSebelum(ini.kunci);
  const sebelum = [...new Set(adaData)]
    .filter((b) => b < ini.kunci)
    .sort()
    .reverse();
  return [
    ini,
    ...sebelum.map((b) => ({
      kunci: b,
      pil: b === lalu ? "Bulan Lalu" : pilPendek(b),
      judul: namaBulan(b),
      mulai: `${b}-01`,
      selesai: akhirBulan(b),
      bulanIni: false,
    })),
  ];
}

/** Bulan penuh sebelum `bulan` (pembanding performa). */
export function bulanSebelumnya(bulan: BulanPerforma): BulanPerforma {
  const b = bulanSebelum(bulan.kunci);
  return {
    kunci: b,
    pil: pilPendek(b),
    judul: namaBulan(b),
    mulai: `${b}-01`,
    selesai: akhirBulan(b),
    bulanIni: false,
  };
}
