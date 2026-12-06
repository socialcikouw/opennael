import { describe, expect, test } from "bun:test";
import { LEGENDA_TINGKAT, tingkatDari } from "../../../komponen/statistik/tingkat";
import { type BarisPerforma, bandingKinerja, ringkasUkuran, susunPerforma } from "./performa";

const T = "2026-11-04"; // Rabu

const baris = (
  tanggal: string,
  setoranMurni: number,
  patokan: number | null,
  persentase: number | null,
): BarisPerforma => ({ tanggal, setoranMurni, patokan, persentase });

// 1 Nov 2026 = Minggu (bukan hari tagih); 2–4 Nov hari tagih.
const DERET = [
  baris("2026-11-01", 0, 2_000_000, 0),
  baris("2026-11-02", 1_800_000, 2_000_000, 90),
  baris("2026-11-03", 2_000_000, 2_000_000, 100),
  baris("2026-11-04", 600_000, 2_000_000, 30),
];
const TAGIH = ["2026-11-02", "2026-11-03", "2026-11-04"];

describe("susunPerforma", () => {
  test("hari bukan hari tagih (Minggu) tak masuk titik walau server memberi 0%", () => {
    const r = susunPerforma(DERET, TAGIH, T);
    expect(r.titik.map((t) => t.tanggal)).toEqual(["2026-11-02", "2026-11-03", "2026-11-04"]);
  });

  test("hari ini ditandai dan angkanya dibawa", () => {
    const r = susunPerforma(DERET, TAGIH, T);
    expect(r.titik.map((t) => t.hariIni)).toEqual([false, false, true]);
    expect(r.hariIni).toEqual({
      setoranMurni: 600_000,
      patokan: 2_000_000,
      persentase: 30,
      wajib: null,
      tepat: null,
    });
  });

  test("rata-rata hanya hari yang sudah lewat — hari ini belum selesai", () => {
    expect(susunPerforma(DERET, TAGIH, T).rataRata).toBe(95); // (90 + 100) / 2, bukan ikut 30
  });

  test("persentase null (belum ada potret) tak ikut rata-rata, tapi tetap titik", () => {
    const deret = [
      baris("2026-11-02", 0, null, null),
      baris("2026-11-03", 1_500_000, 2_000_000, 75),
      baris("2026-11-04", 0, 2_000_000, 0),
    ];
    const r = susunPerforma(deret, TAGIH, T);
    expect(r.titik[0]).toEqual({
      tanggal: "2026-11-02",
      setoranMurni: 0,
      patokan: null,
      persentase: null,
      wajib: null,
      tepat: null,
      hariIni: false,
    });
    expect(r.rataRata).toBe(75);
  });

  test("rata-rata dibulatkan dari nilai mentah", () => {
    const deret = [
      baris("2026-11-02", 0, 3, 33.3),
      baris("2026-11-03", 0, 3, 66.6),
      baris("2026-11-04", 0, 3, 10),
    ];
    expect(susunPerforma(deret, TAGIH, T).rataRata).toBe(50); // (33.3 + 66.6) / 2 = 49.95
  });

  test("hari ini bukan hari tagih: tak ada angka hari ini, hari-hari lalu tetap", () => {
    const r = susunPerforma(DERET, ["2026-11-02", "2026-11-03"], T);
    expect(r.hariIni).toBeNull();
    expect(r.titik.map((t) => t.tanggal)).toEqual(["2026-11-02", "2026-11-03"]);
    expect(r.rataRata).toBe(95);
  });

  test("tanggal sesudah hari ini diabaikan", () => {
    const deret = [...DERET, baris("2026-11-05", 0, 2_000_000, 0)];
    const r = susunPerforma(deret, [...TAGIH, "2026-11-05"], T);
    expect(r.titik.at(-1)?.tanggal).toBe("2026-11-04");
  });

  test("kalender belum dimuat: kosong, bukan semua hari dianggap hari tagih", () => {
    expect(susunPerforma(DERET, undefined, T)).toEqual({
      hariIni: null,
      ukuran: "rupiah",
      jumlahOrang: null,
      titik: [],
      rataRata: null,
      rataMurni: null,
      hariDinilai: 0,
      sorotan: { terbaik: null, terendah: null, hariTarget: 0 },
    });
  });

  test("hari tanpa patokan (0) tak jadi batang, tetapi hari ini tetap membawa angkanya", () => {
    const deret = [
      baris("2026-11-02", 0, 0, null), // mingguan: tak ada yang jatuh tagih
      baris("2026-11-03", 300_000, 400_000, 75),
      baris("2026-11-04", 0, 0, null),
    ];
    const r = susunPerforma(deret, TAGIH, T);
    expect(r.titik.map((t) => t.tanggal)).toEqual(["2026-11-03"]);
    expect(r.hariIni).toEqual({
      setoranMurni: 0,
      patokan: 0,
      persentase: null,
      wajib: null,
      tepat: null,
    });
    expect(r.rataRata).toBe(75);
  });

  test("awal bulan tanpa hari lalu: rata-rata null", () => {
    const r = susunPerforma([baris("2026-11-02", 100, 200, 50)], ["2026-11-02"], "2026-11-02");
    expect(r.rataRata).toBeNull();
    expect(r.hariIni?.persentase).toBe(50);
  });
});

describe("rata-rata murni & sorotan bulan", () => {
  test("hanya hari lewat yang bernilai: rata murni, terbaik, terendah, hari ≥ 90% (kena target)", () => {
    const r = susunPerforma(DERET, TAGIH, T);
    expect(r.hariDinilai).toBe(2);
    expect(r.rataMurni).toBe(1_900_000); // (1.800.000 + 2.000.000) / 2; hari ini tak ikut
    expect(r.sorotan.terbaik?.tanggal).toBe("2026-11-03");
    expect(r.sorotan.terendah?.tanggal).toBe("2026-11-02");
    expect(r.sorotan.hariTarget).toBe(2);
  });

  test("belum ada hari lewat: kosong, bukan nol", () => {
    const r = susunPerforma([baris("2026-11-02", 500, 1_000, 50)], ["2026-11-02"], "2026-11-02");
    expect(r).toMatchObject({ rataMurni: null, hariDinilai: 0, sorotan: { terbaik: null } });
  });
});

describe("tingkat performa (lima tingkat, 29 Nov 2026)", () => {
  test("ambang dibaca pada angka yang dibulatkan (kelipatan 10)", () => {
    expect(tingkatDari(69.4).label).toBe("Buruk");
    expect(tingkatDari(69.5).label).toBe("Lumayan"); // tampil 70%
    expect(tingkatDari(79.4).label).toBe("Lumayan");
    expect(tingkatDari(79.5).label).toBe("Baik"); // tampil 80%
    expect(tingkatDari(89.4).label).toBe("Baik");
    expect(tingkatDari(89.6).label).toBe("Istimewa"); // tampil 90% = kena target
    expect(tingkatDari(99.4).label).toBe("Istimewa");
    expect(tingkatDari(99.5).label).toBe("Sempurna"); // tampil 100%
    expect(tingkatDari(135).label).toBe("Sempurna"); // > 100% tetap Sempurna
    expect(tingkatDari(null)).toEqual({ kunci: "kosong", label: "Belum Ada" });
  });

  test("legenda lima tingkat, tertinggi dulu", () => {
    expect(LEGENDA_TINGKAT.map((t) => `${t.label} ${t.rentang}`)).toEqual([
      "Sempurna ≥100%",
      "Istimewa 90–99%",
      "Baik 80–89%",
      "Lumayan 70–79%",
      "Buruk ≤69%",
    ]);
  });
});

describe("N5: hari kolektor tidak kerja tak dinilai", () => {
  test("cuti tak jadi 0% — tak ikut grafik, rata-rata, maupun jumlah hari", () => {
    const deret = [
      baris("2026-11-02", 900, 1_000, 90),
      baris("2026-11-03", 0, 1_000, 0),
      baris("2026-11-04", 1_000, 1_000, 100),
    ];
    const tagih = ["2026-11-02", "2026-11-03", "2026-11-04"];
    const hari = "2026-11-05";
    expect(susunPerforma(deret, tagih, hari).rataRata).toBe(63); // (90 + 0 + 100) / 3
    const r = susunPerforma(deret, tagih, hari, new Set(["2026-11-03"]));
    expect(r.rataRata).toBe(95);
    expect(r.hariDinilai).toBe(2);
    expect(r.titik.map((t) => t.tanggal)).toEqual(["2026-11-02", "2026-11-04"]);
    expect(r.sorotan.terendah?.tanggal).toBe("2026-11-02");
  });
});

describe("banding kinerja (poin)", () => {
  test("naik / turun / tetap dalam poin; tanpa data = null", () => {
    expect(bandingKinerja(91, 87)).toEqual({ arah: "naik", nada: "baik", poin: 4 });
    expect(bandingKinerja(80.4, 85.6)).toEqual({ arah: "turun", nada: "buruk", poin: 6 });
    expect(bandingKinerja(90, 90)).toEqual({ arah: "tetap", nada: "netral", poin: 0 });
    expect(bandingKinerja(null, 90)).toBeNull();
    expect(bandingKinerja(90, null)).toBeNull();
  });
});

describe("per orang (mingguan & tempoan, N3)", () => {
  // Rabu 4 Nov hari ini; 2–3 Nov lewat. Baris membawa wajib & tepat, patokan null.
  const orang = (tanggal: string, wajib: number, tepat: number): BarisPerforma => ({
    tanggal,
    setoranMurni: 0,
    patokan: null,
    persentase: wajib > 0 ? (tepat / wajib) * 100 : null,
    wajib,
    tepat,
  });

  test("rata-rata TERTIMBANG Σ tepat ÷ Σ wajib (bukan rata-rata persen); hari tanpa wajib bukan titik", () => {
    const deret = [
      orang("2026-11-02", 2, 2), // 100%
      orang("2026-11-03", 8, 4), // 50%
      orang("2026-11-04", 3, 1), // hari ini: tak ikut
    ];
    const r = susunPerforma(deret, TAGIH, T);
    expect(r.ukuran).toBe("orang");
    expect(r.jumlahOrang).toEqual({ tepat: 6, wajib: 10 });
    expect(r.rataRata).toBe(60); // bukan (100 + 50) / 2 = 75
    expect(r.rataMurni).toBeNull();
    expect(r.hariIni).toMatchObject({ wajib: 3, tepat: 1 });
    expect(
      susunPerforma([orang("2026-11-02", 0, 0), ...deret.slice(1)], TAGIH, T).titik,
    ).toHaveLength(2);
  });

  test("angka pendamping: rupiah vs tepat dari wajib (mingguan / tempoan)", () => {
    const rupiah = susunPerforma(DERET, TAGIH, T);
    expect(ringkasUkuran(rupiah, "harian")).toMatchObject({ nama: "Persen tagihan murni" });
    const r = susunPerforma([orang("2026-11-02", 5, 4), orang("2026-11-03", 5, 3)], TAGIH, T);
    expect(ringkasUkuran(r, "mingguan")).toMatchObject({
      nama: "Tepat hari tagih",
      angka: "7 dari 10",
    });
    expect(ringkasUkuran(r, "tempoan").nama).toBe("Lunas tepat jatuh tempo");
  });
});
