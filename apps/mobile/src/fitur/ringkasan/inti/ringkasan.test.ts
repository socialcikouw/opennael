import { describe, expect, test } from "bun:test";
import type { Ringkasan } from "@opennael/contracts";
import { daftarBulanRingkasan } from "./bulan-ringkasan";
import { kartuDroping, sorotStorting } from "./kartu-ringkasan";
import { susunRincian } from "./rincian-ringkasan";

describe("pil bulan Ringkasan", () => {
  test("tanpa data bulan lalu: hanya Bulan Ini, tanpa pembanding", () => {
    const d = daftarBulanRingkasan("2026-12-06", ["2026-12"]);
    expect(d).toHaveLength(1);
    expect(d[0]).toMatchObject({
      kunci: "2026-12",
      pil: "Bulan Ini",
      judul: "Desember 2026 · s/d 6",
      rentang: { mulai: "2026-12-01", selesai: "2026-12-06" },
      pembanding: null,
    });
  });

  test("bulan berdata saja, terbaru dulu: Bulan Ini · Bulan Lalu · Oktober 26 · September 26", () => {
    const d = daftarBulanRingkasan("2026-12-06", ["2026-11", "2026-09", "2026-10", "2026-12"]);
    expect(d.map((b) => b.pil)).toEqual(["Bulan Ini", "Bulan Lalu", "Oktober 26", "September 26"]);
    // Bulan ini vs bulan lalu tanggal sepadan; bulan lewat vs bulan sebelumnya penuh.
    expect(d[0]?.pembanding).toEqual({
      rentang: { mulai: "2026-11-01", selesai: "2026-11-06" },
      label: "November 1–6",
    });
    expect(d[1]).toMatchObject({
      judul: "November 2026",
      rentang: { mulai: "2026-11-01", selesai: "2026-11-30" },
      pembanding: { rentang: { mulai: "2026-10-01", selesai: "2026-10-31" }, label: "Oktober" },
    });
    // September: Agustus tak berdata → tanpa pembanding.
    expect(d[3]?.pembanding).toBeNull();
  });

  test("tanggal sepadan dipangkas ke akhir bulan lalu (31 Mar → 28 Feb)", () => {
    const d = daftarBulanRingkasan("2027-03-31", ["2027-02"]);
    expect(d[0]?.pembanding?.rentang.selesai).toBe("2027-02-28");
  });
});

const angka = (storting: number, droping: number): Ringkasan =>
  ({
    mulai: "2026-12-01",
    selesai: "2026-12-06",
    penagihan: {
      jumlahSetoran: 125,
      setoranMurni: storting - 1_000_000,
      setoranPelunasan: 1_100_000,
      tabunganKeluar: 100_000,
      storting,
      transfer: 0,
    },
    akad: {
      jumlahAkad: 9,
      droping,
      dropBaru: droping - 2_000_000,
      dropGulung: 2_000_000,
      pokokBerkurang: 0,
      potonganAdmin: 0,
      tabunganMasuk: 0,
      pencairan: 0,
    },
    kasLapangan: {
      hariKerja: 5,
      kasLapangan: 0,
      uangJalan: 0,
      transfer: 0,
      biayaTakTerduga: 0,
      tunaiDiterima: 0,
      tekor: 0,
      lebihSetor: 0,
    },
    perJenis: [
      {
        jenis: "harian",
        jumlahSetoran: 100,
        storting: storting * 0.75,
        setoranMurni: storting * 0.75 - 50_000,
        setoranPelunasan: 100_000,
        tabunganKeluar: 50_000,
        jumlahAkad: 7,
        droping,
        dropBaru: droping,
        dropGulung: 0,
      },
      {
        jenis: "mingguan",
        jumlahSetoran: 25,
        storting: storting * 0.25,
        setoranMurni: storting * 0.25,
        setoranPelunasan: 0,
        tabunganKeluar: 0,
        jumlahAkad: 2,
        droping: 0,
        dropBaru: 0,
        dropGulung: 0,
      },
      {
        jenis: "tempoan",
        jumlahSetoran: 0,
        storting: 0,
        setoranMurni: 0,
        setoranPelunasan: 0,
        tabunganKeluar: 0,
        jumlahAkad: 0,
        droping: 0,
        dropBaru: 0,
        dropGulung: 0,
      },
    ],
  }) as Ringkasan;

describe("kartu Ringkasan per bulan", () => {
  test("storting: kapsul & kalimat vs pembanding, banyak setoran, bar per jenis, keping", () => {
    const s = sorotStorting(angka(12_500_000, 9_000_000), {
      data: angka(10_000_000, 9_500_000),
      label: "November 1–6",
    });
    expect(s).toMatchObject({ label: "Storting", nilai: 12_500_000 });
    expect(s.selisih).toMatchObject({ arah: "naik", persen: "25%", nada: "baik" });
    expect(s.rumus).toBe("Storting naik Rp 2.500.000 dibanding bulan lalu\n125 setoran");
    expect(s.segmen?.map((g) => g.label)).toEqual(["Harian", "Mingguan", "Tempoan"]);
    expect(s.keping.map((k) => [k.label, k.nilai, k.keterangan])).toEqual([
      ["Murni", 11_500_000, "tagihan riil"],
      ["Pelunasan", 1_100_000, "sisa saldo digulung"],
      ["Tabungan Keluar", 100_000, "langsung mengurangi storting"],
    ]);
    expect(s.kepingBawah).toBeNull();
  });

  test("droping turun; tanpa pembanding = hanya banyak akad", () => {
    const d = kartuDroping(angka(12_500_000, 9_000_000), {
      data: angka(10_000_000, 9_500_000),
      label: "November 1–6",
    });
    expect(d.rumus).toBe("Droping turun Rp 500.000 dibanding bulan lalu\n9 akad");
    expect(d.selisih).toMatchObject({ arah: "turun" });
    expect(d.keping.map((k) => k.label)).toEqual(["Drop Baru", "Drop Gulung"]);
    const tanpa = kartuDroping(angka(0, 0), null);
    expect(tanpa).toMatchObject({ rumus: "9 akad", selisih: null, segmen: null });
  });
});

describe("rincian Ringkasan per bulan", () => {
  test("per jenis: Storting · Murni · Pelunasan · Tabungan Keluar, lalu Droping per jenis", () => {
    const r = susunRincian(angka(12_000_000, 9_000_000));
    expect(r.map((k) => k.judul)).toEqual(["Harian", "Mingguan", "Tempoan", "Droping"]);
    expect(r[0]?.baris).toEqual([
      { label: "Storting Harian", nilai: 9_000_000, utama: true },
      { label: "Murni Harian", nilai: 8_950_000 },
      { label: "Pelunasan Harian", nilai: 100_000 },
      { label: "Tabungan Keluar Harian", nilai: 50_000, kurang: true },
    ]);
    expect(r[3]?.baris.map((b) => [b.label, b.nilai])).toEqual([
      ["Droping Harian", 9_000_000],
      ["Droping Mingguan", 0],
      ["Droping Tempoan", 0],
    ]);
  });
});
