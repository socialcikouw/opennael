import { describe, expect, test } from "bun:test";
import type { ArusJenis, Portofolio, PotretJenis } from "@opennael/contracts";
import {
  kartuAngsuran,
  kartuNasabah,
  kartuPenyelesaian,
  kartuTabunganKeluar,
  susunPortofolio,
} from "./kartu-portofolio";
import { pembandingUntuk, piutangAktif, portofolioUntuk } from "./portofolio";
import { keteranganSaldo, sorotSaldoLapangan, sorotTabungan } from "./sorot-portofolio";

const nol = { jumlah: 0, saldo: 0, angsuran: 0, tabungan: 0 };
const potretNol: PotretJenis = {
  jumlahBerjalan: 0,
  jumlahMacet: 0,
  saldoBerjalan: 0,
  saldoMacet: 0,
  angsuranBerjalan: 0,
  angsuranMacet: 0,
};
const arusNol: ArusJenis = {
  lunas: 0,
  pokokLunas: 0,
  macetBaru: 0,
  tabunganKeluar: 0,
  pokokBerkurang: 0,
};

const DATA: Portofolio = {
  harian: {
    berjalan: { jumlah: 40, saldo: 20_000_000, angsuran: 2_000_000, tabungan: 3_000_000 },
    macet: { jumlah: 3, saldo: 1_500_000, angsuran: 150_000, tabungan: 100_000 },
    diputihkan: { jumlah: 1, saldo: 800_000, angsuran: 50_000, tabungan: 0 },
    lunas: { jumlah: 120, pokok: 120_000_000 },
    penyelesaian: { pokokBerkurang: 500_000, tabunganKeluar: 900_000 },
  },
  mingguan: {
    berjalan: { jumlah: 10, saldo: 9_000_000, angsuran: 1_500_000, tabungan: 0 },
    macet: nol,
    diputihkan: nol,
    lunas: { jumlah: 8, pokok: 8_000_000 },
    penyelesaian: { pokokBerkurang: 0, tabunganKeluar: 0 },
  },
  tempoan: {
    berjalan: { jumlah: 2, saldo: 2_500_000, angsuran: 2_500_000, tabungan: 0 },
    macet: { jumlah: 1, saldo: 1_250_000, angsuran: 1_250_000, tabungan: 0 },
    diputihkan: { jumlah: 2, saldo: 2_000_000, angsuran: 2_000_000, tabungan: 0 },
    lunas: { jumlah: 4, pokok: 2_000_000 },
    penyelesaian: { pokokBerkurang: 0, tabunganKeluar: 100_000 },
  },
  pembanding: {
    tanggalPotret: "2026-10-31",
    potret: {
      harian: {
        jumlahBerjalan: 38,
        jumlahMacet: 1,
        saldoBerjalan: 18_000_000,
        saldoMacet: 1_000_000,
        angsuranBerjalan: 1_900_000,
        angsuranMacet: 50_000,
      },
      mingguan: { ...potretNol, jumlahBerjalan: 10, saldoBerjalan: 9_000_000 },
      tempoan: potretNol,
    },
    bulanIni: {
      mulai: "2026-11-01",
      selesai: "2026-11-28",
      arus: {
        harian: {
          lunas: 6,
          pokokLunas: 6_000_000,
          macetBaru: 2,
          tabunganKeluar: 300_000,
          pokokBerkurang: 0,
        },
        mingguan: arusNol,
        tempoan: arusNol,
      },
    },
    bulanLalu: {
      mulai: "2026-10-01",
      selesai: "2026-10-28",
      arus: {
        harian: {
          lunas: 4,
          pokokLunas: 4_000_000,
          macetBaru: 1,
          tabunganKeluar: 300_000,
          pokokBerkurang: 0,
        },
        mingguan: arusNol,
        tempoan: arusNol,
      },
    },
  },
};

describe("portofolio per jenis", () => {
  test("semua jenis: tiap status & lunas dijumlah", () => {
    expect(portofolioUntuk(DATA, null)).toMatchObject({
      berjalan: { jumlah: 52, saldo: 31_500_000 },
      macet: { jumlah: 4, saldo: 2_750_000 },
      lunas: { jumlah: 132, pokok: 130_000_000 },
    });
    expect(piutangAktif(DATA.harian)).toEqual({ jumlah: 43, saldo: 21_500_000, macet: 3 });
  });

  test("pembanding: potret & arus dijumlah lintas jenis, label bulan", () => {
    const pb = pembandingUntuk(DATA.pembanding, null);
    expect(pb.potret).toMatchObject({ jumlahBerjalan: 48, saldoBerjalan: 27_000_000 });
    expect(pb.labelPotret).toBe("akhir Oktober");
    expect(pb.labelArus).toBe("Oktober 1–28");
    expect(pb.ini.lunas).toBe(6);
  });
});

describe("kartu portofolio ber-delta", () => {
  const pbHarian = pembandingUntuk(DATA.pembanding, "harian");

  test("saldo lapangan (semua jenis) naik = hijau; saldo macet naik = merah", () => {
    const s = sorotSaldoLapangan(DATA);
    expect(s.nilai).toBe(34_250_000);
    expect(s.selisih).toEqual({
      arah: "naik",
      nada: "baik",
      teks: "+Rp 6.250.000 (22%) vs akhir Oktober",
      persen: "22%",
      besaran: "+Rp 6.250.000",
    });
    expect(s.keping[1]?.selisih).toMatchObject({ arah: "naik", nada: "buruk" });
    expect(s.rumus).toBe("Saldo naik Rp 6.250.000 dibanding bulan lalu");
    expect(s.rumusBagian?.[1]).toEqual({ teks: "Rp 6.250.000", nada: "baik" });
  });

  test("keterangan saldo: naik / turun / sama / tanpa potret", () => {
    expect(keteranganSaldo(9_000_000, 10_000_000, 5)).toEqual([
      { teks: "Saldo turun " },
      { teks: "Rp 1.000.000", nada: "buruk" },
      { teks: " dibanding bulan lalu" },
    ]);
    expect(keteranganSaldo(10_000_000, 10_000_000, 5)).toEqual([
      { teks: "Saldo " },
      { teks: "tetap", nada: "netral" },
      { teks: " dibanding bulan lalu" },
    ]);
    expect(keteranganSaldo(10_000_000, undefined, 5)).toEqual([
      { teks: "Piutang yang masih di lapangan · 5 pinjaman" },
    ]);
  });

  test("nasabah aktif: delta hitungan; macet baru & lunas bulan ini vs bulan lalu", () => {
    const k = kartuNasabah(DATA.harian, pbHarian);
    expect(k.selisih?.teks).toBe("+4 nasabah (10%) vs akhir Oktober");
    const baris = Object.fromEntries(k.rincian.map((r) => [r.label, r]));
    expect(baris["Macet baru bulan ini"]).toMatchObject({
      nilai: 2,
      selisih: { nada: "buruk", teks: "+1 orang (100%) vs Oktober 1–28" },
    });
    expect(baris["Lunas bulan ini"]?.selisih).toMatchObject({ nada: "baik" });
  });

  test("target per jenis (tak dijumlah); penyelesaian bulan ini", () => {
    expect(kartuAngsuran(DATA, "harian")).toMatchObject({
      judul: "Target Harian",
      nilai: 2_150_000,
      meta: "43 nasabah aktif",
    });
    expect(kartuAngsuran(DATA, "tempoan").rumus).toContain("sekali bayar");
    const p = kartuPenyelesaian(DATA.harian, pbHarian);
    expect(p).toMatchObject({ nilai: 6_000_000 });
    expect(p.selisih?.teks).toBe("+Rp 2.000.000 (50%) vs Oktober 1–28");
    expect(p.rincian[0]?.selisih?.arah).toBe("tetap");
  });

  test("saldo lapangan: baris per jenis (saldo aktif + nasabah), jumlahnya = angka besar", () => {
    const s = sorotSaldoLapangan(DATA);
    const baris = s.baris ?? [];
    expect(baris.map((b) => b.label)).toEqual(["Harian", "Mingguan", "Tempoan"]);
    expect(baris[0]).toEqual({ label: "Harian", nilai: 21_500_000, keterangan: "43 nasabah" });
    expect(baris.reduce((n, b) => n + b.nilai, 0)).toBe(s.nilai);
  });

  test("tabungan: sorot tanpa delta, baris hanya jenis bertabungan; keluar bulan ini ber-delta", () => {
    const t = sorotTabungan(DATA);
    expect(t).toMatchObject({ nilai: 3_100_000, selisih: null });
    // Hanya harian yang bertabungan → satu baris = angka besar → tak dicetak.
    expect(t.baris).toBeNull();
    const k = kartuTabunganKeluar(DATA);
    expect(k.nilai).toBe(300_000);
    expect(k.selisih?.arah).toBe("tetap");
    expect(k.rincian.map((r) => r.label)).toEqual(["Harian", "Mingguan", "Tempoan"]);
  });

  test("susunan per topik; tanpa potret = tanpa delta posisi", () => {
    const kunci = (t: Parameters<typeof susunPortofolio>[1]) =>
      susunPortofolio(DATA, t).kartu.map((k) => k.kunci);
    expect(susunPortofolio(DATA, "saldo").sorot?.label).toBe("Saldo Lapangan");
    expect(kunci("saldo")).toEqual(["nasabah"]);
    expect(susunPortofolio(DATA, "tabungan").sorot?.label).toBe("Tabungan Nasabah");
    expect(kunci("tabungan")).toEqual(["tabungan-keluar"]);
    expect(susunPortofolio(DATA, "target").sorot).toBeNull();
    expect(kunci("target")).toEqual(["angsuran-harian", "angsuran-mingguan", "angsuran-tempoan"]);
    expect(kunci("selesai")).toEqual(["penyelesaian", "diputihkan"]);
    const tanpaPotret = { ...DATA, pembanding: { ...DATA.pembanding, potret: null } };
    expect(susunPortofolio(tanpaPotret, "saldo").sorot?.selisih).toBeNull();
  });
});
