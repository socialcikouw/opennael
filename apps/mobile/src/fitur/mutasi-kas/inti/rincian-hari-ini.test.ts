import { describe, expect, test } from "bun:test";
import type { Ringkasan } from "@opennael/contracts";
import { susunRincianHariIni } from "./rincian-hari-ini";

const r = {
  penagihan: {
    jumlahSetoran: 12,
    setoranMurni: 2_400_000,
    setoranPelunasan: 100_000,
    tabunganKeluar: 50_000,
    storting: 2_450_000,
    transfer: 0,
  },
  akad: {
    jumlahAkad: 3,
    droping: 1_500_000,
    dropBaru: 1_000_000,
    dropGulung: 500_000,
    pokokBerkurang: 0,
    potonganAdmin: 75_000,
    tabunganMasuk: 50_000,
    pencairan: 1_350_000,
  },
  kasLapangan: { uangJalan: 50_000, biayaTakTerduga: 30_000 },
} as unknown as Ringkasan;

describe("Rincian Hari Ini (Mutasi Kas)", () => {
  test("empat kelompok; Storting & Droping bisa diketuk dengan keterangan banyaknya", () => {
    const k = susunRincianHariIni(r);
    expect(k.map((x) => [x.judul, x.keterangan, x.bisaDibuka])).toEqual([
      ["Storting", "12 setoran", true],
      ["Droping", "3 akad", true],
      ["Potongan Akad", undefined, undefined],
      ["Operasional", undefined, undefined],
    ]);
    expect(k[0]?.baris.at(-1)).toEqual({ label: "Tabungan Keluar", nilai: 50_000, kurang: true });
    expect(k[2]?.baris[0]).toEqual({ label: "Potongan Akad", nilai: 125_000, utama: true });
  });

  test("biaya tak terduga satu per satu bila ada, selain itu jumlahnya", () => {
    const op = (b?: { keterangan: string; nominal: number }[]) =>
      susunRincianHariIni(r, b)[3]?.baris.map((x) => [x.label, x.nilai]);
    expect(op()).toEqual([
      ["Operasional", 80_000],
      ["Uang Jalan", 50_000],
      ["Biaya Tak Terduga", 30_000],
    ]);
    expect(op([{ keterangan: "ban bocor", nominal: 30_000 }])?.at(-1)).toEqual([
      "ban bocor",
      30_000,
    ]);
  });
});
