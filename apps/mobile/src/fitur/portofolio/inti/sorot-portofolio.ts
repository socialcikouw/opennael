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
  URUTAN_JENIS,
  vsPotret,
} from "./portofolio";

/**
 * KARTU SALDO & TABUNGAN PORTOFOLIO (6 Des 2026) — rupa kartu sorot (`SorotVM`): tab Saldo =
 * Saldo Lapangan semua jenis (kartu pekat) + Saldo Harian · Mingguan · Tempoan (kartu terang,
 * isi sama lengkapnya); tab Tabungan = Tabungan Nasabah. PURE.
 */

/**
 * Keterangan di bawah angka Saldo Lapangan (6 Des 2026, permintaan pemilik): "Saldo naik/turun
 * Rp … dibanding bulan lalu" — pembandingnya potret akhir bulan lalu; tanpa potret kembali ke
 * "Piutang yang masih di lapangan · N pinjaman". Berwarna: nominal naik hijau / turun merah,
 * "tetap" putih (netral) — "Saldo tetap dibanding bulan lalu".
 */
export function keteranganSaldo(
  sekarang: number,
  dulu: number | undefined,
  jumlah: number,
): BagianTeksVM[] {
  if (dulu === undefined) return [{ teks: `Piutang yang masih di lapangan · ${jumlah} pinjaman` }];
  if (sekarang === dulu) {
    return [
      { teks: "Saldo " },
      { teks: "tetap", nada: "netral" },
      { teks: " dibanding bulan lalu" },
    ];
  }
  const naik = sekarang > dulu;
  return [
    { teks: `Saldo ${naik ? "naik" : "turun"} ` },
    { teks: rupiah(Math.abs(sekarang - dulu)), nada: naik ? "baik" : "buruk" },
    { teks: " dibanding bulan lalu" },
  ];
}

const IKON_JENIS: Record<JenisPinjaman, NamaIkon> = {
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

/**
 * Kartu sorot Tabungan Nasabah (tab Tabungan): tabungan yang masih dipegang nasabah berjalan +
 * macet. Tanpa delta — tabungan tak dipotret harian. Baris per jenis hanya jenis yang
 * bertabungan (dan hanya bila lebih dari satu jenis — satu baris sama dengan angka besarnya).
 */
export function sorotTabungan(data: Portofolio): SorotVM {
  const p = portofolioUntuk(data, null);
  const total = p.berjalan.tabungan + p.macet.tabungan;
  const baris = URUTAN_JENIS.flatMap((j) => {
    const nilai = data[j].berjalan.tabungan + data[j].macet.tabungan;
    if (nilai === 0) return [];
    return [
      { label: LABEL_JENIS[j], nilai, keterangan: `${piutangAktif(data[j]).jumlah} nasabah` },
    ];
  });
  return {
    label: "Tabungan Nasabah",
    ikon: "piggy-bank",
    nilai: total,
    lencana: null,
    rumus: "Masih dipegang nasabah berjalan + macet · tanpa pembanding bulan lalu",
    selisih: null,
    segmen: susunSegmen([
      { label: "Berjalan", nilai: p.berjalan.tabungan },
      { label: "Macet", nilai: p.macet.tabungan },
    ]),
    keping: [
      { label: "Berjalan", titik: 0, nilai: p.berjalan.tabungan },
      { label: "Macet", titik: 1, nilai: p.macet.tabungan },
    ],
    kepingBawah: null,
    baris: baris.length > 1 ? baris : null,
  };
}
