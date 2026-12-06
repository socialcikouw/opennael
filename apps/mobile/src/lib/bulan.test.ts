import { describe, expect, test } from "bun:test";
import { bulanSebelumnya, daftarBulan, daftarBulanBerdata } from "./bulan";

describe("daftarBulan", () => {
  test("Bulan Ini s/d hari ini, lalu lima bulan penuh (lintas tahun)", () => {
    const d = daftarBulan("2026-02-10");
    expect(d.map((b) => b.pil)).toEqual([
      "Bulan Ini",
      "Januari 2026",
      "Desember 2025",
      "November 2025",
      "Oktober 2025",
      "September 2025",
    ]);
    expect(d[0]).toMatchObject({ mulai: "2026-02-01", selesai: "2026-02-10", bulanIni: true });
    expect(d[1]).toMatchObject({ mulai: "2026-01-01", selesai: "2026-01-31", bulanIni: false });
  });
});

describe("bulan berdata", () => {
  test("Bulan Ini selalu; sebelumnya hanya yang berdata: Bulan Lalu · Oktober 26 …", () => {
    const d = daftarBulanBerdata("2026-12-06", ["2026-09", "2026-11", "2026-12", "2026-10"]);
    expect(d.map((b) => b.pil)).toEqual(["Bulan Ini", "Bulan Lalu", "Oktober 26", "September 26"]);
    expect(d[1]).toMatchObject({
      judul: "November 2026",
      mulai: "2026-11-01",
      selesai: "2026-11-30",
    });
    expect(daftarBulanBerdata("2026-12-06", []).map((b) => b.pil)).toEqual(["Bulan Ini"]);
    // Bulan lalu tak berdata: bulan sebelumnya tak bernama "Bulan Lalu".
    expect(daftarBulanBerdata("2026-12-06", ["2026-10"]).map((b) => b.pil)).toEqual([
      "Bulan Ini",
      "Oktober 26",
    ]);
  });

  test("bulan penuh sebelumnya (lintas tahun)", () => {
    const [jan] = daftarBulan("2027-01-15", 0);
    expect(jan && bulanSebelumnya(jan)).toMatchObject({
      kunci: "2026-12",
      mulai: "2026-12-01",
      selesai: "2026-12-31",
    });
  });
});
