import type { KartuPinjaman, Peristiwa } from "@opennael/contracts";
import { geserTanggal, hariPekanDari, selisihHari } from "@opennael/domain";
import {
  LABEL_JENIS,
  namaBulan,
  tampilKampung,
  tampilNama,
  tanggal,
  tanggalBertahun,
} from "@opennael/format";

/**
 * BERKAS NASABAH (Buku › nasabah, 29 Nov 2026; rupa Buku v2 aplikasi lama) — riwayat semua
 * pinjaman satu nasabah sebagai KARUSEL kartu, terbaru di kiri. Tiap kartu bersusunan kartu
 * Kerja (29 Nov 2026): angsuran ke- · nama · status, KAMPUNG + akad, jenis, GRID SETORAN
 * SEUMUR PINJAMAN (Senin–Sabtu × pekan, berlabel bulan), Sisa Saldo besar di tengah, lalu
 * Pokok (kiri) · Angsuran (kanan). Data satu bacaan `GET /nasabah/:id/buku` + kalender kantor per bulan. PURE.
 */

export type StatusPinjaman = KartuPinjaman["status"];

export type KategoriSel =
  | "bayar"
  | "libur"
  | "gulung"
  | "lunas"
  | "liburKantor"
  | "bolos"
  | "hampa";

export interface Sel {
  teks: string;
  kategori: KategoriSel;
  hariIni: boolean;
}

export interface BarisRiwayat {
  /** Pekan ke- sejak akad (1..). */
  nomor: number;
  /** Pekan berjalan (hanya pinjaman yang masih hidup). */
  berjalan: boolean;
  /** Label bulan di atas baris pertama tiap bulan ("Oktober 2026"). */
  judul: string | null;
  /** Selalu 6 sel, Senin → Sabtu. */
  sel: Sel[];
}

export const LABEL_HARI = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab"] as const;

/** 50000 → "50k" (sama dengan grid kartu tagih). */
export const nominalK = (n: number) => `${Math.round(n / 1000).toLocaleString("id-ID")}k`;

const HAMPA: Sel = { teks: "", kategori: "hampa", hariIni: false };

function selPeristiwa(p: Peristiwa, hariIni: boolean): Sel {
  switch (p.kategori) {
    case "libur":
      return { teks: "X", kategori: "libur", hariIni };
    case "gulung":
      return { teks: nominalK(p.storting), kategori: "gulung", hariIni };
    case "pelunasan":
      return { teks: nominalK(p.storting), kategori: "lunas", hariIni };
    default:
      return { teks: nominalK(p.storting), kategori: "bayar", hariIni };
  }
}

/** Kalender kantor yang sudah termuat (bulan yang belum termuat: Senin–Sabtu dianggap kerja). */
export interface KalenderBerkas {
  hariTagih: ReadonlyMap<string, ReadonlySet<string>>;
  liburKantor: ReadonlySet<string>;
}

const hidup = (s: StatusPinjaman) => s === "berjalan" || s === "macet";

/** Senin pekan `t` (Minggu ikut pekan sesudahnya — bukan hari tagih). */
function seninDari(t: string): string {
  const h = hariPekanDari(t);
  return h === 0 ? geserTanggal(t, 1) : geserTanggal(t, 1 - h);
}

/**
 * Grid setoran SEUMUR satu pinjaman — dari pekan akad sampai pekan selesai (atau pekan ini
 * bila masih hidup). Isi sel sama dengan grid kartu tagih: setoran tercatat menang, libur
 * kantor "—", hari akad (bukan salinan) kosong, hari tagih yang terlewat "·". Hari tagih:
 * harian = hari kerja kantor; mingguan = akad + 7k; tempoan = jatuh tempo. Salinan buku lama:
 * setoran sebelum disalin tak tercatat — sebelum setoran pertamanya dibiarkan kosong.
 */
export function susunGridRiwayat(
  p: KartuPinjaman,
  peristiwa: readonly Peristiwa[],
  kalender: KalenderBerkas,
  hariIni: string,
): BarisRiwayat[] {
  const perTanggal = new Map(peristiwa.map((x) => [x.tanggal, x]));
  const tanggalPeristiwa = peristiwa.map((x) => x.tanggal).sort();
  const akhir = hidup(p.status)
    ? hariIni
    : (p.tanggalSelesai ?? tanggalPeristiwa[tanggalPeristiwa.length - 1] ?? p.tanggalAkad);
  const awalTercatat = p.asal === "migrasi" ? (tanggalPeristiwa[0] ?? "9999-12-31") : p.tanggalAkad;
  const seninBerjalan = hidup(p.status) ? seninDari(hariIni) : null;

  const hariTagih = (t: string): boolean => {
    if (p.jenis === "mingguan") {
      const d = selisihHari(p.tanggalAkad, t);
      return d > 0 && d % 7 === 0;
    }
    if (p.jenis === "tempoan") return t === p.jatuhTempo;
    const bulan = kalender.hariTagih.get(t.slice(0, 7));
    return bulan ? bulan.has(t) : true;
  };

  const baris: BarisRiwayat[] = [];
  let bulanLalu = "";
  for (let senin = seninDari(p.tanggalAkad); senin <= akhir; senin = geserTanggal(senin, 7)) {
    // biome-ignore lint/complexity/useMathMinMax: tanggal teks YYYY-MM-DD, bukan angka
    const acuan = senin < p.tanggalAkad ? p.tanggalAkad : senin;
    const bulan = acuan.slice(0, 7);
    const sel: Sel[] = [];
    for (let i = 0; i < 6; i++) {
      const t = geserTanggal(senin, i);
      const iniHariIni = hidup(p.status) && t === hariIni;
      if (t < p.tanggalAkad || t > akhir) {
        sel.push(HAMPA);
        continue;
      }
      const ada = perTanggal.get(t);
      if (ada) sel.push(selPeristiwa(ada, iniHariIni));
      else if (kalender.liburKantor.has(t))
        sel.push({ teks: "—", kategori: "liburKantor", hariIni: iniHariIni });
      else if (
        t < awalTercatat ||
        (t === p.tanggalAkad && p.asal !== "migrasi") ||
        iniHariIni ||
        !hariTagih(t)
      )
        sel.push({ ...HAMPA, hariIni: iniHariIni });
      else sel.push({ teks: "·", kategori: "bolos", hariIni: false });
    }
    baris.push({
      nomor: baris.length + 1,
      berjalan: senin === seninBerjalan,
      judul: bulan !== bulanLalu ? namaBulan(bulan) : null,
      sel,
    });
    bulanLalu = bulan;
  }
  return baris;
}

/**
 * Satu kartu karusel — susunan kartu Kerja (29 Nov 2026, permintaan pemilik):
 *   (12) budi                              Berjalan
 *        KEBON KOPI 1 Okt 26 • 14.10
 *   HARIAN
 *   grid setoran seumur pinjaman
 *            Sisa Saldo  Rp …
 *   Pokok Rp …                    Angsuran Rp …
 */
export interface KartuBerkasVM {
  id: string;
  pinjamanKe: number;
  status: StatusPinjaman;
  /** Angsuran yang sudah lunas — isi lingkaran (seperti kartu Kerja). */
  angsuranKe: number;
  nama: string;
  kampung: string;
  /** "1 Okt 26 • 14.10" (jam bila tercatat; salinan buku lama tanpa jam). */
  akadTeks: string;
  /** "HARIAN" / "MINGGUAN" / "TEMPOAN". */
  jenisTeks: string;
  saldo: number;
  /**
   * Pinjaman yang ditutup (lunas / digulung): ganti Sisa Saldo Rp 0 dengan kapan & di angsuran
   * ke berapa ia ditutup. null = masih hidup (atau diputihkan — saldonya tetap berarti).
   */
  penutup: { judul: string; waktu: string; angsuranKe: number | null } | null;
  pokok: number;
  angsuran: number;
  /** Label angsuran: tempoan dibayar sekali. */
  labelAngsuran: string;
  pinjaman: KartuPinjaman;
}

export interface BerkasVM {
  /** Terbaru dulu (kiri karusel); yang batal tak ikut. */
  kartu: KartuBerkasVM[];
  jumlah: number;
  /** "Sep 26" — akad pertama. */
  sejak: string | null;
  /** Saldo pinjaman yang masih hidup; null = semua selesai. */
  saldoAktif: number | null;
  macet: boolean;
}

/** "Jumat, 20 Okt 26". */
function hariTanggal(t: string): string {
  return `${tanggal(t, "panjang").split(",")[0]}, ${tanggalBertahun(t)}`;
}

/**
 * Penutup pinjaman lunas / digulung dari transaksi penutupnya (pelunasan / gulung): waktu
 * dicatat & angsuran ke- saat itu. Digulung = angsuran yang sudah lunas sebelum digulung
 * (sama dengan lingkaran kartu Kerja); lunas = termasuk setoran murni pelunasan (tanpa bagian
 * tabungan); tempoan tanpa angsuran ke-. Tanpa transaksi penutup (salinan): tanggal saja.
 */
function penutupDari(
  p: KartuPinjaman,
  peristiwa: readonly Peristiwa[],
  jam: (iso: string) => string,
): KartuBerkasVM["penutup"] {
  if (p.status !== "lunas" && p.status !== "digulung") return null;
  const judul = p.status === "lunas" ? "Lunas pada" : "Digulung pada";
  const kategori = p.status === "lunas" ? "pelunasan" : "gulung";
  const t = [...peristiwa].reverse().find((x) => x.kategori === kategori);
  const tgl = t?.tanggal ?? p.tanggalSelesai;
  if (!tgl) return null;
  const waktu = t ? `${hariTanggal(tgl)} • ${jam(t.dibuatAt)}` : hariTanggal(tgl);
  if (!t || p.jenis === "tempoan" || p.angsuran <= 0) return { judul, waktu, angsuranKe: null };
  const saldoSebelum = t.setoranMurni + t.setoranPelunasan;
  const tertutup = p.totalKembali - saldoSebelum + (p.status === "lunas" ? t.setoranMurni : 0);
  return {
    judul,
    waktu,
    angsuranKe: Math.max(0, Math.min(p.tenor, Math.floor(tertutup / p.angsuran))),
  };
}

export function susunBerkas(
  pinjaman: readonly KartuPinjaman[],
  peristiwa: ReadonlyMap<string, readonly Peristiwa[]>,
  /** "14.10" dari waktu akad ISO (jam dinding kantor). */
  jam: (iso: string) => string,
): BerkasVM {
  const sah = pinjaman.filter((p) => p.status !== "batal");
  const kartu = [...sah]
    .sort((a, b) => b.pinjamanKe - a.pinjamanKe)
    .map(
      (p): KartuBerkasVM => ({
        id: p.id,
        pinjamanKe: p.pinjamanKe,
        status: p.status,
        angsuranKe: p.angsuranKe,
        nama: tampilNama(p.nasabah.nama),
        kampung: tampilKampung(p.nasabah.kampung),
        akadTeks: p.waktuAkad
          ? `${tanggalBertahun(p.tanggalAkad)} • ${jam(p.waktuAkad)}`
          : tanggalBertahun(p.tanggalAkad),
        jenisTeks: LABEL_JENIS[p.jenis].toUpperCase(),
        saldo: p.saldo,
        penutup: penutupDari(p, peristiwa.get(p.id) ?? [], jam),
        pokok: p.pokok,
        angsuran: p.angsuran,
        labelAngsuran: p.jenis === "tempoan" ? "Sekali Bayar" : "Angsuran",
        pinjaman: p,
      }),
    );
  const aktif = sah.filter((p) => hidup(p.status));
  const pertama = [...sah].sort((a, b) => a.tanggalAkad.localeCompare(b.tanggalAkad))[0];
  return {
    kartu,
    jumlah: sah.length,
    sejak: pertama ? tanggalBertahun(pertama.tanggalAkad).split(" ").slice(1).join(" ") : null,
    saldoAktif: aktif.length > 0 ? aktif.reduce((n, p) => n + p.saldo, 0) : null,
    macet: aktif.some((p) => p.status === "macet"),
  };
}

/** Bulan (`YYYY-MM`) yang dilalui pinjaman-pinjaman ini — bahan kalender kantor, paling banyak 12 terakhir. */
export function bulanBerkas(pinjaman: readonly KartuPinjaman[], hariIni: string): string[] {
  const bulan = new Set<string>();
  for (const p of pinjaman) {
    if (p.status === "batal") continue;
    const akhir = hidup(p.status) ? hariIni : (p.tanggalSelesai ?? p.tanggalAkad);
    for (let t = `${p.tanggalAkad.slice(0, 7)}-01`; t <= akhir; ) {
      bulan.add(t.slice(0, 7));
      t = geserTanggal(`${t.slice(0, 7)}-28`, 5).slice(0, 7) + "-01";
    }
  }
  return [...bulan].sort().slice(-12);
}

/** Peristiwa dikelompokkan per pinjaman. */
export function peristiwaPerPinjaman(
  peristiwa: readonly Peristiwa[],
): ReadonlyMap<string, Peristiwa[]> {
  const peta = new Map<string, Peristiwa[]>();
  for (const p of peristiwa) {
    const isi = peta.get(p.pinjamanId) ?? [];
    isi.push(p);
    peta.set(p.pinjamanId, isi);
  }
  return peta;
}
