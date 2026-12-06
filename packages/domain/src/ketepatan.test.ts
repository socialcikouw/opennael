import { describe, expect, test } from "bun:test";
import {
  type BahanMingguan,
  type BahanTempoan,
  ketepatanMingguan,
  lunasTepatTempoan,
  persenOrang,
} from "./ketepatan";

/** 2026-12-02 = Rabu. Akad Rabu-Rabu sebelumnya. */
const RABU = "2026-12-02";
const mingguan = (isi: Partial<BahanMingguan> = {}): BahanMingguan => ({
  tanggalAkad: "2026-11-04",
  status: "berjalan",
  tanggalSelesai: null,
  setoran: [],
  libur: new Set(),
  ...isi,
});

describe("N3a ketepatan hari tagih mingguan (contoh aturan-usaha)", () => {
  test("Rabu: wajib 5, satu diliburkan; tepat 3 → 60%", () => {
    const daftar = [
      mingguan({ setoran: ["2026-11-30"] }), // A: Senin pekan ini → tepat
      mingguan({ setoran: [RABU] }), // B
      mingguan({ setoran: [RABU] }), // C
      mingguan({ status: "macet" }), // D: macet tak bayar
      mingguan({ setoran: ["2026-11-25"] }), // E: Rabu pekan lalu (D−7) → tidak tepat
      mingguan({ libur: new Set([RABU]) }), // diliburkan → tak dihitung
    ];
    const h = ketepatanMingguan(daftar, RABU);
    expect(h).toEqual({ wajib: 5, tepat: 3, libur: 1 });
    expect(persenOrang(h)).toBe(60);
  });

  test("bukan hari-pekan akad, akad hari ini, sudah selesai, batal, diputihkan: tak wajib", () => {
    const daftar = [
      mingguan({ tanggalAkad: "2026-11-05" }), // Kamis
      mingguan({ tanggalAkad: RABU }), // akad hari ini
      mingguan({ status: "lunas", tanggalSelesai: "2026-11-25" }),
      mingguan({ status: "batal" }),
      mingguan({ status: "diputihkan", tanggalSelesai: RABU }),
      // Lunas HARI INI (setoran pelunasan hari ini) tetap wajib & tepat.
      mingguan({ status: "lunas", tanggalSelesai: RABU, setoran: [RABU] }),
    ];
    expect(ketepatanMingguan(daftar, RABU)).toEqual({ wajib: 1, tepat: 1, libur: 0 });
  });

  test("tanpa wajib → persen kosong", () => {
    expect(persenOrang(ketepatanMingguan([], RABU))).toBeNull();
  });
});

const tempoan = (isi: Partial<BahanTempoan> = {}): BahanTempoan => ({
  jatuhTempo: "2026-11-20",
  status: "berjalan",
  tanggalSelesai: null,
  ...isi,
});

describe("N3b lunas tepat jatuh tempo tempoan", () => {
  test("4 tepat, 1 telat, 1 belum → 67%", () => {
    const daftar = [
      tempoan({ status: "lunas", tanggalSelesai: "2026-11-20" }),
      tempoan({ status: "lunas", tanggalSelesai: "2026-11-19" }),
      tempoan({ status: "digulung", tanggalSelesai: "2026-11-20" }),
      tempoan({ status: "lunas", tanggalSelesai: "2026-11-18" }),
      tempoan({ status: "lunas", tanggalSelesai: "2026-11-22" }), // telat
      tempoan(), // belum
      tempoan({ jatuhTempo: "2026-11-21", status: "lunas", tanggalSelesai: "2026-11-21" }), // hari lain
    ];
    const h = lunasTepatTempoan(daftar, "2026-11-20", "2026-12-06");
    expect(h).toEqual({ wajib: 6, tepat: 4, telat: 1, belum: 1 });
    expect(Math.round(persenOrang(h) ?? 0)).toBe(67);
  });

  test("jatuh tempo hari ini & masih terbuka belum dinilai; diputihkan = gagal; batal tak dihitung", () => {
    const hariIni = "2026-12-06";
    const daftar = [
      tempoan({ jatuhTempo: hariIni }),
      tempoan({ jatuhTempo: hariIni, status: "lunas", tanggalSelesai: hariIni }),
      tempoan({ jatuhTempo: hariIni, status: "diputihkan", tanggalSelesai: hariIni }),
      tempoan({ jatuhTempo: hariIni, status: "batal" }),
    ];
    expect(lunasTepatTempoan(daftar, hariIni, hariIni)).toEqual({
      wajib: 2,
      tepat: 1,
      telat: 0,
      belum: 1,
    });
  });
});
