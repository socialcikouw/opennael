import { describe, expect, test } from "bun:test";
import type { ArusJenis, Portofolio, PotretJenis } from "@opennael/contracts";
import { susunPortofolio } from "./kartu-portofolio";
import { pemutihanJenis, sorotPemutihan } from "./pemutihan-portofolio";
import { pembandingUntuk, piutangAktif, portofolioUntuk } from "./portofolio";
import { kartuSepanjangMasa, lunasJenis, sorotLunas } from "./selesai-portofolio";
import { keteranganSaldo, saldoJenis, sorotSaldoLapangan } from "./sorot-portofolio";
import { arusTabunganVM, bersihTabungan, sorotTabungan } from "./tabungan-portofolio";
import { targetJenis } from "./target-portofolio";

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
  diputihkan: 0,
  saldoDiputihkan: 0,
};
const nolAlasan = { jumlah: 0, saldo: 0 };
const tanpaPutih = { macet_lama: nolAlasan, meninggal: nolAlasan, lainnya: nolAlasan };

const DATA: Portofolio = {
  harian: {
    berjalan: { jumlah: 40, saldo: 20_000_000, angsuran: 2_000_000, tabungan: 3_000_000 },
    macet: { jumlah: 3, saldo: 1_500_000, angsuran: 150_000, tabungan: 100_000 },
    diputihkan: { jumlah: 1, saldo: 800_000, angsuran: 50_000, tabungan: 0 },
    alasanPemutihan: { ...tanpaPutih, macet_lama: { jumlah: 1, saldo: 800_000 } },
    lunas: { jumlah: 120, pokok: 120_000_000 },
    penyelesaian: { pokokBerkurang: 500_000, tabunganKeluar: 900_000 },
  },
  mingguan: {
    berjalan: { jumlah: 10, saldo: 9_000_000, angsuran: 1_500_000, tabungan: 0 },
    macet: nol,
    diputihkan: nol,
    alasanPemutihan: tanpaPutih,
    lunas: { jumlah: 8, pokok: 8_000_000 },
    penyelesaian: { pokokBerkurang: 0, tabunganKeluar: 0 },
  },
  tempoan: {
    berjalan: { jumlah: 2, saldo: 2_500_000, angsuran: 2_500_000, tabungan: 0 },
    macet: { jumlah: 1, saldo: 1_250_000, angsuran: 1_250_000, tabungan: 0 },
    diputihkan: { jumlah: 2, saldo: 2_000_000, angsuran: 2_000_000, tabungan: 0 },
    alasanPemutihan: { ...tanpaPutih, meninggal: { jumlah: 2, saldo: 2_000_000 } },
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
          diputihkan: 1,
          saldoDiputihkan: 800_000,
        },
        mingguan: arusNol,
        tempoan: arusNol,
      },
    },
    tabungan: {
      ini: { masuk: 500_000, pembuka: 0, keluar: 300_000, ditarik: 100_000, koreksi: 0 },
      lalu: { masuk: 400_000, pembuka: 0, keluar: 300_000, ditarik: 0, koreksi: -20_000 },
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
          diputihkan: 0,
          saldoDiputihkan: 0,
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

  test("target per jenis: irama, delta vs potret jenis itu, berjalan & macet", () => {
    const h = targetJenis(DATA, "harian");
    expect(h).toMatchObject({
      label: "Target Harian",
      nilai: 2_150_000,
      akhiran: "/hari",
      lencana: "7% macet",
      rumus: "Target naik Rp 200.000 dibanding bulan lalu",
    });
    expect(h.selisih).toMatchObject({ persen: "10%", nada: "baik" });
    expect(h.keping).toMatchObject([
      { label: "Berjalan", nilai: 2_000_000, keterangan: "40 nasabah", selisih: { persen: "5%" } },
      { label: "Macet", nilai: 150_000, keterangan: "3 nasabah", selisih: { nada: "buruk" } },
    ]);
    expect(targetJenis(DATA, "mingguan")).toMatchObject({ akhiran: "/minggu", nilai: 1_500_000 });
    expect(targetJenis(DATA, "tempoan")).toMatchObject({
      akhiran: "sekali bayar",
      nilai: 3_750_000,
    });
  });

  test("saldo per jenis: lengkap (berjalan, macet, nasabah, delta jenis itu); jumlahnya = semua", () => {
    const h = saldoJenis(DATA, "harian");
    expect(h).toMatchObject({ label: "Saldo Harian", nilai: 21_500_000, lencana: "7% macet" });
    expect(h.selisih).toMatchObject({ persen: "13%", besaran: "+Rp 2.500.000", nada: "baik" });
    expect(h.keping).toMatchObject([
      {
        label: "Berjalan",
        nilai: 20_000_000,
        keterangan: "40 nasabah",
        selisih: { persen: "11%" },
      },
      { label: "Macet", nilai: 1_500_000, keterangan: "3 nasabah", selisih: { nada: "buruk" } },
    ]);
    // Mingguan sama dengan potretnya; tempoan potretnya nol → tanpa persen.
    expect(saldoJenis(DATA, "mingguan").selisih).toMatchObject({ arah: "tetap", persen: "0%" });
    expect(saldoJenis(DATA, "tempoan").selisih?.persen).toBeNull();
    const semua = sorotSaldoLapangan(DATA);
    expect(semua.baris).toBeNull();
    expect(semua.keping[0]?.keterangan).toBe("52 nasabah");
    const per = susunPortofolio(DATA, "saldo").perJenis;
    expect(per?.judul).toBe("PER JENIS");
    const jenis = per?.kartu ?? [];
    expect(jenis.map((j) => j.label)).toEqual(["Saldo Harian", "Saldo Mingguan", "Saldo Tempoan"]);
    expect(jenis.reduce((n, j) => n + j.nilai, 0)).toBe(semua.nilai);
    expect(susunPortofolio(DATA, "tabungan").perJenis).toBeNull();
  });

  test("tabungan: delta hitung mundur dari arus bulan ini; arus & bersih vs bulan lalu", () => {
    expect(bersihTabungan(DATA.pembanding.tabungan.ini)).toBe(100_000);
    const t = sorotTabungan(DATA);
    // 3.100.000 sekarang, bersih bulan ini +100.000 → akhir Oktober 3.000.000.
    expect(t).toMatchObject({ nilai: 3_100_000, baris: null });
    expect(t.selisih).toMatchObject({ arah: "naik", persen: "3%", besaran: "+Rp 100.000" });
    expect(t.rumus).toBe("Tabungan naik Rp 100.000 dibanding bulan lalu");
    expect(t.keping.map((k) => k.keterangan)).toEqual(["52 nasabah", "4 nasabah"]);

    const a = arusTabunganVM(DATA);
    expect(a.pembanding).toBe("dibanding Oktober 1–28");
    // Pembuka tak pernah ada → tak tampil; koreksi ada bulan lalu → tampil.
    expect(a.baris.map((b) => [b.kunci, b.nilai])).toEqual([
      ["masuk", 500_000],
      ["keluar", -300_000],
      ["ditarik", -100_000],
      ["koreksi", 0],
    ]);
    expect(a.baris[0]?.selisih).toMatchObject({ nada: "baik", persen: "25%" });
    expect(a.baris[2]?.selisih).toMatchObject({ arah: "naik", nada: "buruk", persen: null });
    expect(a.bersih).toMatchObject({ nilai: 100_000, selisih: { arah: "naik", persen: "25%" } });
  });

  test("selesai: lunas bulan ini vs bulan lalu, per jenis, sepanjang masa", () => {
    const l = sorotLunas(DATA);
    expect(l).toMatchObject({
      label: "Lunas Bulan Ini",
      nilai: 6_000_000,
      rumus: "Pokok lunas naik Rp 2.000.000 dibanding bulan lalu",
    });
    expect(l.selisih).toMatchObject({ persen: "50%", nada: "baik" });
    expect(l.keping).toMatchObject([
      {
        label: "Pinjaman lunas",
        nilai: 6,
        satuan: "pinjaman",
        selisih: { besaran: "+2 pinjaman" },
      },
      { label: "Pokok berkurang (gulung)", nilai: 0, selisih: null },
    ]);
    expect(l.segmen?.map((g) => g.label)).toEqual(["Harian", "Mingguan", "Tempoan"]);
    // Mingguan tanpa lunas kedua bulan → kartu ringkas.
    const m = lunasJenis(DATA, "mingguan");
    expect(m).toMatchObject({
      nilai: 0,
      selisih: null,
      teksKosong: "Belum ada yang lunas bulan ini",
    });
    const s = kartuSepanjangMasa(portofolioUntuk(DATA, null));
    expect(s).toMatchObject({ nilai: 130_000_000, meta: "132 pinjaman lunas" });
    expect(s.rincian.map((r) => r.nilai)).toEqual([500_000, 1_000_000]);
  });

  test("pemutihan: sepanjang masa, naik = merah, bar per alasan, bulan ini vs bulan lalu", () => {
    const t = sorotPemutihan(DATA);
    // 800 rb harian + 2 jt tempoan; bulan ini 800 rb → akhir Oktober 2 jt.
    expect(t).toMatchObject({
      label: "Piutang Diputihkan",
      nilai: 2_800_000,
      rumus: "Diputihkan naik Rp 800.000 dibanding bulan lalu",
    });
    expect(t.rumusBagian?.[1]).toEqual({ teks: "Rp 800.000", nada: "buruk" });
    expect(t.selisih).toMatchObject({ arah: "naik", nada: "buruk", persen: "40%" });
    expect(t.segmen?.map((g) => [g.label, g.persenTeks])).toEqual([
      ["Macet lama", "29%"],
      ["Meninggal", "71%"],
      ["Lainnya", "0%"],
    ]);
    expect(t.keping).toMatchObject([
      { label: "Bulan ini", nilai: 800_000, keterangan: "1 pinjaman", selisih: { nada: "buruk" } },
      { label: "Pinjaman", nilai: 3, satuan: "pinjaman" },
    ]);
    // Mingguan tak pernah diputihkan → kartu ringkas.
    expect(pemutihanJenis(DATA, "mingguan")).toMatchObject({
      nilai: 0,
      selisih: null,
      rumus: "Belum pernah ada piutang yang diputihkan",
    });
  });

  test("susunan per topik; tanpa potret = tanpa delta posisi", () => {
    const kunci = (t: Parameters<typeof susunPortofolio>[1]) =>
      susunPortofolio(DATA, t).kartu.map((k) => k.kunci);
    expect(susunPortofolio(DATA, "saldo").sorot?.label).toBe("Saldo Lapangan");
    expect(kunci("saldo")).toEqual([]);
    expect(susunPortofolio(DATA, "tabungan").sorot?.label).toBe("Tabungan Nasabah");
    expect(kunci("tabungan")).toEqual([]);
    expect(susunPortofolio(DATA, "tabungan").arusTabungan?.baris[0]?.kunci).toBe("masuk");
    expect(susunPortofolio(DATA, "saldo").arusTabungan).toBeNull();
    const target = susunPortofolio(DATA, "target");
    expect(target.sorot?.label).toBe("Target Harian");
    expect(target.perJenis?.judul).toBe("JENIS LAIN");
    expect(target.perJenis?.kartu.map((k) => k.label)).toEqual([
      "Target Mingguan",
      "Target Tempoan",
    ]);
    expect(kunci("target")).toEqual([]);
    const selesai = susunPortofolio(DATA, "selesai");
    expect(selesai.sorot?.label).toBe("Lunas Bulan Ini");
    expect(selesai.perJenis?.kartu).toHaveLength(3);
    expect(selesai.judulKartu).toBe("SEPANJANG MASA");
    expect(kunci("selesai")).toEqual(["sepanjang-masa"]);
    const pemutihan = susunPortofolio(DATA, "pemutihan");
    expect(pemutihan.sorot?.label).toBe("Piutang Diputihkan");
    expect(pemutihan.perJenis?.kartu.map((k) => k.label)).toEqual([
      "Diputihkan Harian",
      "Diputihkan Mingguan",
      "Diputihkan Tempoan",
    ]);
    const tanpaPotret = { ...DATA, pembanding: { ...DATA.pembanding, potret: null } };
    expect(susunPortofolio(tanpaPotret, "saldo").sorot?.selisih).toBeNull();
  });
});
