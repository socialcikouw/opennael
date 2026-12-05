import type { Portofolio } from "@opennael/contracts";
import type { JenisPinjaman } from "@opennael/domain";
import { LABEL_JENIS } from "@opennael/format";
import { susunSegmen } from "../../../komponen/statistik/komposisi";
import type { SorotVM } from "../../../komponen/statistik/tipe";
import { pembandingUntuk, vsPotret } from "./portofolio";
import { IKON_JENIS, keteranganNaikTurun } from "./sorot-portofolio";

/** Irama angsuran tiap jenis — dicetak kecil di samping angka target. */
export const IRAMA: Record<JenisPinjaman, string> = {
  harian: "/hari",
  mingguan: "/minggu",
  tempoan: "sekali bayar",
};

/**
 * TAB TARGET PORTOFOLIO (6 Des 2026, rancangan disetujui pemilik) — target angsuran pinjaman aktif
 * satu jenis, rupa sama dengan Saldo: angka + irama ("/hari") + kapsul % vs potret akhir bulan
 * lalu jenis itu, kalimat "Target naik/turun Rp … dibanding bulan lalu", lencana "N% macet"
 * (porsi angsuran macet), bar & keping Berjalan · Macet (angsuran, banyak nasabah, delta).
 * Harian = kartu pekat (target kolektor sehari-hari); mingguan & tempoan = kartu terang. Tiga
 * jenis tak pernah dijumlah — iramanya beda. PURE.
 */
export function targetJenis(data: Portofolio, j: JenisPinjaman): SorotVM {
  const p = data[j];
  const pb = pembandingUntuk(data.pembanding, j);
  const t = pb.potret;
  const total = p.berjalan.angsuran + p.macet.angsuran;
  const dulu = t ? t.angsuranBerjalan + t.angsuranMacet : undefined;
  const persenMacet = total > 0 ? Math.round((p.macet.angsuran / total) * 100) : 0;
  const keterangan = keteranganNaikTurun(
    "Target",
    total,
    dulu,
    `Angsuran berjalan + macet · ${p.berjalan.jumlah + p.macet.jumlah} nasabah aktif`,
  );
  return {
    label: `Target ${LABEL_JENIS[j]}`,
    ikon: IKON_JENIS[j],
    nilai: total,
    akhiran: IRAMA[j],
    lencana: p.macet.angsuran > 0 ? `${persenMacet < 1 ? "<1" : persenMacet}% macet` : null,
    rumus: keterangan.map((b) => b.teks).join(""),
    rumusBagian: keterangan,
    selisih: vsPotret(total, dulu, pb),
    segmen: susunSegmen([
      { label: "Berjalan", nilai: p.berjalan.angsuran },
      { label: "Macet", nilai: p.macet.angsuran },
    ]),
    keping: [
      {
        label: "Berjalan",
        titik: 0,
        nilai: p.berjalan.angsuran,
        keterangan: `${p.berjalan.jumlah} nasabah`,
        selisih: vsPotret(p.berjalan.angsuran, t?.angsuranBerjalan, pb),
      },
      {
        label: "Macet",
        titik: 1,
        nilai: p.macet.angsuran,
        keterangan: `${p.macet.jumlah} nasabah`,
        selisih: vsPotret(p.macet.angsuran, t?.angsuranMacet, pb, { naikBaik: false }),
      },
    ],
    kepingBawah: null,
    baris: null,
  };
}
