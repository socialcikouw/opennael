import { AMBANG_TARGET } from "../../../komponen/statistik/tingkat";
/**
 * PERFORMA TAGIHAN MURNI di layar Performa (Mode Rekap) — deret harian dari `GET /ringkasan/performa`
 * (aturan-usaha N: setoran murni harian ÷ patokan; hanya pinjaman harian)
 * disaring ke HARI YANG DINILAI (N5): hari tagih kantor yang bukan hari kolektor tidak kerja.
 * Server memberi satu baris untuk setiap tanggal, termasuk Minggu, libur kantor, dan hari cuti
 * — di sana setoran memang nol, dan menampilkannya sebagai 0% akan menyesatkan.
 *
 * Mingguan & tempoan PER ORANG (N3a/N3b, 6 Des 2026): baris membawa `wajib` & `tepat`;
 * rata-rata bulan TERTIMBANG Σ tepat ÷ Σ wajib, hari tanpa wajib tak jadi titik.
 */

export interface BarisPerforma {
  tanggal: string;
  setoranMurni: number;
  /** null = belum ada potret kemarin. */
  patokan: number | null;
  /** null = belum ada potret kemarin, atau patokan ≤ 0. */
  persentase: number | null;
  /** Mingguan & tempoan per orang (N3): banyak wajib & tepat hari itu; harian null. */
  wajib?: number | null;
  tepat?: number | null;
}

export interface TitikPerforma {
  tanggal: string;
  setoranMurni: number;
  /** Patokan hari itu (null = belum ada potret kemarin) — rincian kalender kinerja. */
  patokan: number | null;
  persentase: number | null;
  /** Per orang (mingguan & tempoan): wajib & tepat; harian null. */
  wajib: number | null;
  tepat: number | null;
  /** Hari ini belum selesai — digambar beda dari hari-hari yang sudah lewat. */
  hariIni: boolean;
}

export interface RingkasPerforma {
  /** Hari ini; null bila bukan hari tagih (atau kalender belum dimuat). */
  hariIni:
    | (Pick<BarisPerforma, "setoranMurni" | "patokan" | "persentase"> & {
        wajib: number | null;
        tepat: number | null;
      })
    | null;
  /** "rupiah" (harian, N1) atau "orang" (mingguan & tempoan, N3). */
  ukuran: "rupiah" | "orang";
  /** Per orang: Σ tepat & Σ wajib hari yang dinilai; rupiah: null. */
  jumlahOrang: { tepat: number; wajib: number } | null;
  /** Satu titik per hari tagih sejak awal rentang s/d hari ini, urut tanggal. */
  titik: TitikPerforma[];
  /** Rata-rata persentase hari tagih yang SUDAH lewat (tanpa hari ini); null = belum ada. */
  rataRata: number | null;
  /** Rata-rata setoran murni per hari yang ikut rata-rata (rupiah bulat); null = belum ada. */
  rataMurni: number | null;
  /** Banyaknya hari yang ikut rata-rata (hari tagih lewat yang bernilai). */
  hariDinilai: number;
  /** Hari terbaik & terendah, dan banyaknya hari ≥ 90% (Istimewa & Sempurna = kena target) — hari lewat. */
  sorotan: { terbaik: TitikPerforma | null; terendah: TitikPerforma | null; hariTarget: number };
}

export function susunPerforma(
  deret: readonly BarisPerforma[],
  hariTagih: readonly string[] | undefined,
  hariIni: string,
  /** Hari kolektor tidak kerja (absen `tidak_kerja`) — tak dinilai (N5, seperti aplikasi lama). */
  tidakKerja: ReadonlySet<string> = new Set(),
): RingkasPerforma {
  const orang = deret.some((b) => b.wajib !== null && b.wajib !== undefined);
  if (!hariTagih) {
    return {
      hariIni: null,
      ukuran: orang ? "orang" : "rupiah",
      jumlahOrang: null,
      titik: [],
      rataRata: null,
      rataMurni: null,
      hariDinilai: 0,
      sorotan: { terbaik: null, terendah: null, hariTarget: 0 },
    };
  }
  const tagih = new Set(hariTagih);
  // N5: hari tagih kantor, bukan hari kolektor tidak kerja (cuti tak dihitung 0%).
  const baris = deret.filter(
    (b) => b.tanggal <= hariIni && tagih.has(b.tanggal) && !tidakKerja.has(b.tanggal),
  );
  // Hari tanpa patokan (0: tak ada angsuran jatuh tagih, lazim untuk mingguan dan tempoan)
  // tak jadi batang; patokan null (harian belum berpotret) tetap tampil sebagai tonggak kosong.
  // Per orang: hari tanpa wajib (tak ada yang jatuh tagih) tak jadi titik.
  const titik = baris
    .filter((b) => (orang ? (b.wajib ?? 0) > 0 : b.patokan !== 0))
    .map((b) => ({
      tanggal: b.tanggal,
      setoranMurni: b.setoranMurni,
      patokan: b.patokan,
      persentase: b.persentase,
      wajib: b.wajib ?? null,
      tepat: b.tepat ?? null,
      hariIni: b.tanggal === hariIni,
    }))
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal));

  const dinilai = titik.filter((t) => !t.hariIni && t.persentase !== null);
  const lalu = dinilai.map((t) => t.persentase ?? 0);
  let terbaik: TitikPerforma | null = null;
  let terendah: TitikPerforma | null = null;
  for (const t of dinilai) {
    if (!terbaik || (t.persentase ?? 0) > (terbaik.persentase ?? 0)) terbaik = t;
    if (!terendah || (t.persentase ?? 0) < (terendah.persentase ?? 0)) terendah = t;
  }
  const sekarang = baris.find((b) => b.tanggal === hariIni);
  const jumlahOrang = orang
    ? {
        tepat: dinilai.reduce((a, t) => a + (t.tepat ?? 0), 0),
        wajib: dinilai.reduce((a, t) => a + (t.wajib ?? 0), 0),
      }
    : null;
  return {
    hariIni: sekarang
      ? {
          setoranMurni: sekarang.setoranMurni,
          patokan: sekarang.patokan,
          persentase: sekarang.persentase,
          wajib: sekarang.wajib ?? null,
          tepat: sekarang.tepat ?? null,
        }
      : null,
    ukuran: orang ? "orang" : "rupiah",
    jumlahOrang,
    titik,
    // Rupiah: rata-rata persen harian (N5). Orang: tertimbang Σ tepat ÷ Σ wajib (N3).
    rataRata: jumlahOrang
      ? jumlahOrang.wajib > 0
        ? Math.round((jumlahOrang.tepat / jumlahOrang.wajib) * 100)
        : null
      : lalu.length > 0
        ? Math.round(lalu.reduce((a, b) => a + b, 0) / lalu.length)
        : null,
    rataMurni:
      !orang && dinilai.length > 0
        ? Math.round(dinilai.reduce((a, t) => a + t.setoranMurni, 0) / dinilai.length)
        : null,
    hariDinilai: dinilai.length,
    sorotan: {
      terbaik,
      terendah,
      hariTarget: dinilai.filter((t) => Math.round(t.persentase ?? 0) >= AMBANG_TARGET).length,
    },
  };
}

/**
 * Pembanding rata-rata kinerja dengan bulan sebelumnya (6 Des 2026, permintaan pemilik) —
 * dalam POIN persen ("↗ 4 poin"), bukan persen dari persen; naik hijau, turun merah. Null bila
 * salah satu bulan tak punya hari dinilai. PURE.
 */
export function bandingKinerja(
  ini: number | null,
  lalu: number | null,
): { arah: "naik" | "turun" | "tetap"; nada: "baik" | "buruk" | "netral"; poin: number } | null {
  if (ini === null || lalu === null) return null;
  const poin = Math.round(ini) - Math.round(lalu);
  if (poin === 0) return { arah: "tetap", nada: "netral", poin: 0 };
  return poin > 0
    ? { arah: "naik", nada: "baik", poin }
    : { arah: "turun", nada: "buruk", poin: -poin };
}

/**
 * Angka pendamping persen di kartu utama & kartu Semua (6 Des 2026): rupiah = rata-rata tagihan
 * murni per hari tagih; orang = "tepat dari wajib" dengan nama ukurannya (N3a / N3b). PURE.
 */
export function ringkasUkuran(
  p: RingkasPerforma,
  jenis: "harian" | "mingguan" | "tempoan",
): { nama: string; angka: string; satuan: string } {
  if (p.ukuran === "rupiah") {
    return {
      nama: "Persen tagihan murni",
      angka: p.rataMurni === null ? "—" : `Rp ${p.rataMurni.toLocaleString("id-ID")}`,
      satuan: "rata-rata tagihan murni per hari tagih",
    };
  }
  const j = p.jumlahOrang;
  return jenis === "tempoan"
    ? {
        nama: "Lunas tepat jatuh tempo",
        angka: j ? `${j.tepat} dari ${j.wajib}` : "—",
        satuan: "nasabah lunas paling lambat di hari jatuh temponya",
      }
    : {
        nama: "Tepat hari tagih",
        angka: j ? `${j.tepat} dari ${j.wajib}` : "—",
        satuan: "nasabah bayar dalam 7 hari sampai hari tagihnya",
      };
}
