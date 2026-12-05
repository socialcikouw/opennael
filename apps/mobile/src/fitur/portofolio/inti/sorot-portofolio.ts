import type { Portofolio, PortofolioJenis } from "@opennael/contracts";
import type { JenisPinjaman } from "@opennael/domain";
import { LABEL_JENIS, rupiah } from "@opennael/format";
import { susunSegmen } from "../../../komponen/statistik/komposisi";
import type { BagianTeksVM, SorotVM } from "../../../komponen/statistik/tipe";
import type { NamaIkon } from "../../../komponen/ui/daftar-ikon";
import {
  type Pembanding,
  pembandingUntuk,
  piutangAktif,
  portofolioUntuk,
  vsPotret,
} from "./portofolio";

/**
 * KARTU SALDO & TABUNGAN PORTOFOLIO (6 Des 2026) — rupa kartu sorot (`SorotVM`): tab Saldo =
 * Saldo Lapangan semua jenis (kartu pekat) + Saldo Harian · Mingguan · Tempoan (kartu terang,
 * isi sama lengkapnya). Tab Tabungan: `tabungan-portofolio.ts`. PURE.
 */

/**
 * Kalimat naik/turun di bawah angka kartu (6 Des 2026, permintaan pemilik): "<Subjek> naik/turun
 * Rp … dibanding bulan lalu" — nominal naik hijau / turun merah, "tetap" putih (netral). Tanpa
 * pembanding = kalimat `cadangan`. `naikBaik: false` (pemutihan): naik merah, turun hijau.
 */
export function keteranganNaikTurun(
  subjek: string,
  sekarang: number,
  dulu: number | undefined,
  cadangan: string,
  opsi: { naikBaik?: boolean } = {},
): BagianTeksVM[] {
  if (dulu === undefined) return [{ teks: cadangan }];
  if (sekarang === dulu) {
    return [
      { teks: `${subjek} ` },
      { teks: "tetap", nada: "netral" },
      { teks: " dibanding bulan lalu" },
    ];
  }
  const naik = sekarang > dulu;
  const baik = naik === (opsi.naikBaik ?? true);
  return [
    { teks: `${subjek} ${naik ? "naik" : "turun"} ` },
    { teks: rupiah(Math.abs(sekarang - dulu)), nada: baik ? "baik" : "buruk" },
    { teks: " dibanding bulan lalu" },
  ];
}

/** Keterangan Saldo Lapangan / Saldo per jenis — pembanding potret akhir bulan lalu. */
export const keteranganSaldo = (sekarang: number, dulu: number | undefined, jumlah: number) =>
  keteranganNaikTurun(
    "Saldo",
    sekarang,
    dulu,
    `Piutang yang masih di lapangan · ${jumlah} pinjaman`,
  );

export const IKON_JENIS: Record<JenisPinjaman, NamaIkon> = {
  harian: "calendar-days",
  mingguan: "calendar-range",
  tempoan: "calendar-clock",
};

/**
 * Saldo satu cakupan (semua jenis atau satu jenis) dalam rupa kartu sorot: angka aktif + persen
 * delta, keterangan "Saldo naik Rp … dibanding bulan lalu", bar Berjalan · Macet, keping
 * Berjalan · Macet (nilai, banyak nasabah, delta). Lencana "N% macet" bila ada macet.
 */
function susunSaldo(p: PortofolioJenis, pb: Pembanding, label: string, ikon: NamaIkon): SorotVM {
  const aktif = piutangAktif(p);
  const t = pb.potret;
  const persenMacet = aktif.saldo > 0 ? Math.round((p.macet.saldo / aktif.saldo) * 100) : 0;
  const dulu = t ? t.saldoBerjalan + t.saldoMacet : undefined;
  const keterangan = keteranganSaldo(aktif.saldo, dulu, aktif.jumlah);
  return {
    label,
    ikon,
    nilai: aktif.saldo,
    lencana: p.macet.saldo > 0 ? `${persenMacet < 1 ? "<1" : persenMacet}% macet` : null,
    rumus: keterangan.map((b) => b.teks).join(""),
    rumusBagian: keterangan,
    selisih: vsPotret(aktif.saldo, dulu, pb),
    segmen: susunSegmen([
      { label: "Berjalan", nilai: p.berjalan.saldo },
      { label: "Macet", nilai: p.macet.saldo },
    ]),
    keping: [
      {
        label: "Berjalan",
        titik: 0,
        nilai: p.berjalan.saldo,
        keterangan: `${p.berjalan.jumlah} nasabah`,
        selisih: vsPotret(p.berjalan.saldo, t?.saldoBerjalan, pb),
      },
      {
        label: "Macet",
        titik: 1,
        nilai: p.macet.saldo,
        keterangan: `${p.macet.jumlah} nasabah`,
        selisih: vsPotret(p.macet.saldo, t?.saldoMacet, pb, { naikBaik: false }),
      },
    ],
    kepingBawah: null,
    baris: null,
  };
}

/** Kartu sorot Saldo Lapangan (tab Saldo): semua jenis dijumlah. */
export function sorotSaldoLapangan(data: Portofolio): SorotVM {
  return susunSaldo(
    portofolioUntuk(data, null),
    pembandingUntuk(data.pembanding, null),
    "Saldo Lapangan",
    "chart-pie",
  );
}

/**
 * Saldo SATU jenis (tab Saldo, kartu terang di bawah Saldo Lapangan — 6 Des 2026 permintaan
 * pemilik: saldo lapangan, berjalan & macet tiap jenis tampil lengkap). Pembandingnya potret
 * jenis itu sendiri.
 */
export function saldoJenis(data: Portofolio, j: JenisPinjaman): SorotVM {
  return susunSaldo(
    data[j],
    pembandingUntuk(data.pembanding, j),
    `Saldo ${LABEL_JENIS[j]}`,
    IKON_JENIS[j],
  );
}
