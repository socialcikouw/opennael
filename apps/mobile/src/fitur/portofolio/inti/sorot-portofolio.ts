import type { Portofolio } from "@opennael/contracts";
import { LABEL_JENIS, rupiah } from "@opennael/format";
import { susunSegmen } from "../../../komponen/statistik/komposisi";
import type { BagianTeksVM, SorotVM } from "../../../komponen/statistik/tipe";
import {
  pembandingUntuk,
  piutangAktif,
  portofolioUntuk,
  URUTAN_JENIS,
  vsPotret,
} from "./portofolio";

/**
 * KARTU SOROT PORTOFOLIO — angka utama tab Saldo (Saldo Lapangan) dan tab Tabungan (Tabungan
 * Nasabah), selalu semua jenis dijumlah dengan pecahan per jenis di bawah angkanya (6 Des 2026).
 * PURE.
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

/**
 * Kartu sorot Saldo Lapangan (tab Saldo): semua jenis dijumlah; di bawah angka Harian / Mingguan
 * / Tempoan — saldo aktif + banyak nasabah; keping Berjalan · Macet ber-delta.
 */
export function sorotSaldoLapangan(data: Portofolio): SorotVM {
  const p = portofolioUntuk(data, null);
  const pb = pembandingUntuk(data.pembanding, null);
  const aktif = piutangAktif(p);
  const t = pb.potret;
  const persenMacet = aktif.saldo > 0 ? Math.round((p.macet.saldo / aktif.saldo) * 100) : 0;
  const dulu = t ? t.saldoBerjalan + t.saldoMacet : undefined;
  const keterangan = keteranganSaldo(aktif.saldo, dulu, aktif.jumlah);
  return {
    label: "Saldo Lapangan",
    ikon: "chart-pie",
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
        selisih: vsPotret(p.berjalan.saldo, t?.saldoBerjalan, pb),
      },
      {
        label: "Macet",
        titik: 1,
        nilai: p.macet.saldo,
        selisih: vsPotret(p.macet.saldo, t?.saldoMacet, pb, { naikBaik: false }),
      },
    ],
    kepingBawah: null,
    baris: URUTAN_JENIS.map((j) => {
      const a = piutangAktif(data[j]);
      return { label: LABEL_JENIS[j], nilai: a.saldo, keterangan: `${a.jumlah} nasabah` };
    }),
  };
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
