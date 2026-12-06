import { describe, expect, test } from "bun:test";
import { selAwal, susunKalenderPerforma } from "./kalender-performa";
import type { TitikPerforma } from "./performa";

const titik = (tanggal: string, persentase: number | null, hariIni = false): TitikPerforma => ({
  tanggal,
  setoranMurni: 1_000_000,
  patokan: persentase === null ? null : 1_100_000,
  persentase,
  wajib: null,
  tepat: null,
  hariIni,
});

describe("kalender kinerja", () => {
  // Desember 2026 mulai Selasa → satu sel kosong (Senin) di depan.
  const pekan = susunKalenderPerforma("2026-12", "2026-12-04", [
    titik("2026-12-01", 100),
    titik("2026-12-02", 72),
    titik("2026-12-03", null),
    titik("2026-12-04", 91, true),
  ]);

  test("Senin–Minggu, sel kosong di luar bulan, 31 tanggal", () => {
    expect(pekan[0]?.[0]).toBeNull();
    expect(pekan[0]?.[1]).toMatchObject({ tanggal: "2026-12-01", angka: 1 });
    expect(pekan.flat().filter(Boolean)).toHaveLength(31);
    expect(pekan.every((p) => p.length === 7)).toBe(true);
  });

  test("hari tagih berwarna tingkat; hari lain kosong; mendatang & hari ini ditandai", () => {
    const sel = (t: string) => pekan.flat().find((s) => s?.tanggal === t);
    expect(sel("2026-12-01")).toMatchObject({ tagih: true, tingkat: "sempurna" });
    expect(sel("2026-12-02")).toMatchObject({ tingkat: "lumayan", patokan: 1_100_000 });
    expect(sel("2026-12-03")).toMatchObject({ tagih: true, persentase: null, tingkat: "kosong" });
    expect(sel("2026-12-04")).toMatchObject({ hariIni: true, tingkat: "istimewa" });
    expect(sel("2026-12-06")).toMatchObject({ tagih: false, mendatang: true });
  });

  test("terpilih bawaan = hari tagih terakhir", () => {
    expect(selAwal(pekan)).toBe("2026-12-04");
    expect(selAwal(susunKalenderPerforma("2026-12", "2026-12-04", []))).toBeNull();
  });
});
