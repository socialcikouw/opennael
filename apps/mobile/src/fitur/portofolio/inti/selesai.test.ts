import { describe, expect, test } from "bun:test";
import type { LunasLapangan } from "@opennael/contracts";
import { kelompokPerKampung, selangHari } from "./per-kampung";
import { LENCANA_LUNAS, ringkasLunas } from "./selesai";

let n = 0;
const lunas = (
  nama: string,
  kampung: string,
  pokok: number,
  tabunganKeluar: number,
  setelah: LunasLapangan["setelah"],
): LunasLapangan => ({
  id: `p-${++n}`,
  nasabah: { id: `n-${nama}`, nama, kampung },
  ruteKe: null,
  pinjamanKe: 2,
  jenis: "harian",
  pokok,
  tanggalAkad: "2026-11-02",
  tanggalLunas: "2026-12-04",
  tabunganKeluar,
  setelah,
});

const DAFTAR = [
  lunas("budi", "pule", 1_000_000, 50_000, "pinjam_lagi"),
  lunas("ani", "pule", 2_000_000, 100_000, "belum"),
  lunas("citra", "kebon kopi", 500_000, 0, "diblokir"),
];

describe("selesai (tab Selesai Portofolio)", () => {
  test("ringkas: Σ pokok, banyak & tabungan keluar bulan ini, sepanjang masa bila ada", () => {
    expect(ringkasLunas(DAFTAR, { jumlah: 132, pokok: 130_000_000 })).toEqual({
      pokok: 3_500_000,
      keterangan:
        "3 pinjaman lunas · tabungan keluar Rp 150.000\nSepanjang masa 132 pinjaman · Rp 130.000.000",
    });
    expect(ringkasLunas([], null)).toEqual({
      pokok: 0,
      keterangan: "0 pinjaman lunas · tabungan keluar Rp 0",
    });
  });

  test("per kampung dengan total pokok; cari nama atau kampung", () => {
    const k = kelompokPerKampung(DAFTAR, (l) => l.pokok);
    expect(k.map((x) => [x.kampung, x.daftar.length, x.total])).toEqual([
      ["pule", 2, 3_000_000],
      ["kebon kopi", 1, 500_000],
    ]);
    expect(kelompokPerKampung(DAFTAR, (l) => l.pokok, "KOPI").map((x) => x.kampung)).toEqual([
      "kebon kopi",
    ]);
    expect(
      kelompokPerKampung(DAFTAR, (l) => l.pokok, "ani").flatMap((x) =>
        x.daftar.map((l) => l.nasabah.nama),
      ),
    ).toEqual(["ani"]);
  });

  test("lama pinjaman (hari) & lencana sesudah lunas", () => {
    expect(selangHari("2026-11-02", "2026-12-04")).toBe(32);
    expect(selangHari("2026-12-04", "2026-12-04")).toBe(0);
    expect(LENCANA_LUNAS.pinjam_lagi).toEqual({ teks: "SUDAH PINJAM LAGI", nada: "hijau" });
    expect(LENCANA_LUNAS.belum.teks).toBe("BELUM PINJAM LAGI");
    expect(LENCANA_LUNAS.diblokir.teks).toBe("DIBLOKIR");
  });
});
