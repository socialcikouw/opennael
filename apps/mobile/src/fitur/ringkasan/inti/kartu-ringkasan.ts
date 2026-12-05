import type { Ringkasan } from "@opennael/contracts";
import { LABEL_JENIS } from "@opennael/format";
import { keteranganNaikTurun } from "../../../komponen/statistik/keterangan";
import { selisih, susunSegmen } from "../../../komponen/statistik/komposisi";
import type { BagianTeksVM, SorotVM } from "../../../komponen/statistik/tipe";

/** Angka bulan pembanding + labelnya; null = tanpa pembanding. */
export type PembandingBulan = { data: Ringkasan; label: string } | null;

const URUTAN = ["harian", "mingguan", "tempoan"] as const;

const bandingkan = (pb: PembandingBulan, sekarang: number, pilih: (r: Ringkasan) => number) =>
  pb ? selisih(sekarang, pilih(pb.data), pb.label) : null;

/** Kalimat naik/turun + baris jumlah ("125 setoran"). */
function keterangan(
  subjek: string,
  sekarang: number,
  pb: PembandingBulan,
  pilih: (r: Ringkasan) => number,
  jumlah: string,
): BagianTeksVM[] {
  if (!pb) return [{ teks: jumlah }];
  return [
    ...keteranganNaikTurun(subjek, sekarang, pilih(pb.data), jumlah),
    { teks: `\n${jumlah}` },
  ];
}

/**
 * RINGKASAN PER BULAN (6 Des 2026, keputusan pemilik): hanya **total storting** dan **total
 * droping** sebulan, rupa Portofolio — angka + kapsul % vs pembanding, kalimat naik/turun,
 * bar per jenis, dua keping ber-delta. PURE.
 *
 *   Storting (kartu pekat): Murni · Pelunasan, lalu Tabungan Keluar (selebar kartu).
 *   Droping  (kartu terang): Drop Baru · Drop Gulung.
 */
export function sorotStorting(r: Ringkasan, pb: PembandingBulan): SorotVM {
  const p = r.penagihan;
  const ket = keterangan(
    "Storting",
    p.storting,
    pb,
    (x) => x.penagihan.storting,
    `${p.jumlahSetoran} setoran`,
  );
  return {
    label: "Storting",
    ikon: "banknote-arrow-down",
    nilai: p.storting,
    lencana: null,
    rumus: ket.map((b) => b.teks).join(""),
    rumusBagian: ket,
    selisih: bandingkan(pb, p.storting, (x) => x.penagihan.storting),
    segmen:
      p.storting > 0
        ? susunSegmen(
            URUTAN.map((j) => ({
              label: LABEL_JENIS[j],
              nilai: r.perJenis.find((x) => x.jenis === j)?.storting ?? 0,
            })),
          )
        : null,
    keping: [
      {
        label: "Murni",
        nilai: p.setoranMurni,
        keterangan: "angsuran dibayar nasabah",
        selisih: bandingkan(pb, p.setoranMurni, (x) => x.penagihan.setoranMurni),
      },
      {
        label: "Pelunasan",
        nilai: p.setoranPelunasan,
        keterangan: "dibayar saat melunasi",
        selisih: bandingkan(pb, p.setoranPelunasan, (x) => x.penagihan.setoranPelunasan),
      },
    ],
    // Storting = murni + pelunasan − tabungan keluar: tabungan keluar keping tersendiri di bawah.
    kepingBawah: {
      label: "Tabungan Keluar",
      nilai: p.tabunganKeluar,
      keterangan: "mengurangi storting",
      selisih: bandingkan(pb, p.tabunganKeluar, (x) => x.penagihan.tabunganKeluar),
    },
    baris: null,
  };
}

export function kartuDroping(r: Ringkasan, pb: PembandingBulan): SorotVM {
  const a = r.akad;
  const ket = keterangan("Droping", a.droping, pb, (x) => x.akad.droping, `${a.jumlahAkad} akad`);
  return {
    label: "Droping",
    ikon: "banknote-arrow-up",
    nilai: a.droping,
    lencana: null,
    rumus: ket.map((b) => b.teks).join(""),
    rumusBagian: ket,
    selisih: bandingkan(pb, a.droping, (x) => x.akad.droping),
    segmen:
      a.droping > 0
        ? susunSegmen(
            URUTAN.map((j) => ({
              label: LABEL_JENIS[j],
              nilai: r.perJenis.find((x) => x.jenis === j)?.droping ?? 0,
            })),
          )
        : null,
    keping: [
      {
        label: "Drop Baru",
        nilai: a.dropBaru,
        selisih: bandingkan(pb, a.dropBaru, (x) => x.akad.dropBaru),
      },
      {
        label: "Drop Gulung",
        nilai: a.dropGulung,
        selisih: bandingkan(pb, a.dropGulung, (x) => x.akad.dropGulung),
      },
    ],
    kepingBawah: null,
    baris: null,
    teksKosong: "Belum ada droping bulan ini",
  };
}
