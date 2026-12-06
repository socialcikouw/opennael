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
 *   Storting (kartu pekat): Murni · Pelunasan — keping berbaris ke bawah.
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
        keterangan: "tagihan riil",
        selisih: bandingkan(pb, p.setoranMurni, (x) => x.penagihan.setoranMurni),
      },
      {
        label: "Pelunasan",
        nilai: p.setoranPelunasan,
        keterangan: "sisa saldo digulung",
        selisih: bandingkan(pb, p.setoranPelunasan, (x) => x.penagihan.setoranPelunasan),
      },
    ],
    kepingBawah: null,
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

/**
 * Kartu POKOK LUNAS (kartu terang, 6 Des 2026): jumlah pokok pinjaman yang lunas bulan ini
 * (menurut setoran pelunasannya; digulung tidak) + kapsul % & kalimat, "N pinjaman lunas",
 * bar per jenis, keping Pinjaman Lunas (banyak) dan Tabungan Keluar (tabungan yang dikembalikan
 * saat pelunasan — langsung mengurangi storting).
 */
export function kartuPokokLunas(r: Ringkasan, pb: PembandingBulan): SorotVM {
  const l = r.lunas;
  const ket = keterangan(
    "Pokok lunas",
    l.pokok,
    pb,
    (x) => x.lunas.pokok,
    `${l.jumlah} pinjaman lunas`,
  );
  return {
    label: "Pokok Lunas",
    ikon: "badge-check",
    nilai: l.pokok,
    lencana: null,
    rumus: ket.map((b) => b.teks).join(""),
    rumusBagian: ket,
    selisih: bandingkan(pb, l.pokok, (x) => x.lunas.pokok),
    segmen:
      l.pokok > 0
        ? susunSegmen(
            URUTAN.map((j) => ({
              label: LABEL_JENIS[j],
              nilai: r.perJenis.find((x) => x.jenis === j)?.pokokLunas ?? 0,
            })),
          )
        : null,
    keping: [
      {
        label: "Pinjaman Lunas",
        nilai: l.jumlah,
        satuan: "pinjaman",
        selisih: pb
          ? selisih(l.jumlah, pb.data.lunas.jumlah, pb.label, { satuan: "pinjaman" })
          : null,
      },
      // Storting = murni + pelunasan − tabungan keluar.
      {
        label: "Tabungan Keluar",
        nilai: r.penagihan.tabunganKeluar,
        keterangan: "langsung mengurangi storting",
        selisih: bandingkan(pb, r.penagihan.tabunganKeluar, (x) => x.penagihan.tabunganKeluar),
      },
    ],
    kepingBawah: null,
    baris: null,
    teksKosong: "Belum ada yang lunas bulan ini",
  };
}
