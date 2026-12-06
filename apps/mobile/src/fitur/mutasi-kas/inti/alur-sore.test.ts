import { describe, expect, test } from "bun:test";
import type { HariKas } from "@opennael/contracts";
import { hasilSetor, kemajuanDari, langkahAlurSore } from "./alur-sore";

const jam = (iso: string) => iso.slice(11, 16);
const hari = (ubah: Partial<HariKas> = {}) =>
  ({
    absensi: "masuk_kerja",
    alasanTidakKerja: null,
    laporanDibukaAt: null,
    serahTerima: null,
    ...ubah,
  }) as HariKas;
const status = (l: ReturnType<typeof langkahAlurSore>) => l?.map((x) => x.status);
const K = { dicatat: 12, total: 30 };

describe("penanda alur sore", () => {
  test("memuat & tidak kerja: tanpa penanda", () => {
    expect(langkahAlurSore({ gerbang: "memuat", hari: undefined, kemajuan: K, jam })).toBeNull();
    expect(
      langkahAlurSore({
        gerbang: "tidak-kerja",
        hari: hari({ absensi: "tidak_kerja" }),
        kemajuan: K,
        jam,
      }),
    ).toBeNull();
  });

  test("belum absen: Absen aktif, tanpa angka tagih", () => {
    const l = langkahAlurSore({ gerbang: "belum-absen", hari: undefined, kemajuan: K, jam });
    expect(status(l)).toEqual(["aktif", "belum", "belum", "belum"]);
    expect(l?.[1]?.keterangan).toBeNull();
  });

  test("masih menagih: Menagih aktif dengan 12/30", () => {
    const l = langkahAlurSore({ gerbang: "masih-menagih", hari: hari(), kemajuan: K, jam });
    expect(status(l)).toEqual(["selesai", "aktif", "belum", "belum"]);
    expect(l?.[1]?.keterangan).toBe("12/30");
  });

  test("siap → laporan dibuka → kas diterima, dengan jamnya", () => {
    const siap = { gerbang: "siap" as const, kemajuan: { dicatat: 30, total: 30 }, jam };
    expect(status(langkahAlurSore({ ...siap, hari: hari() }))).toEqual([
      "selesai",
      "selesai",
      "aktif",
      "belum",
    ]);
    const lap = langkahAlurSore({
      ...siap,
      hari: hari({ laporanDibukaAt: "2026-12-04T16:05:00" }),
    });
    expect(status(lap)).toEqual(["selesai", "selesai", "selesai", "aktif"]);
    expect(lap?.[2]?.keterangan).toBe("16:05");
    const st = langkahAlurSore({
      ...siap,
      hari: hari({
        laporanDibukaAt: "2026-12-04T16:05:00",
        serahTerima: { dibuatAt: "2026-12-04T16:40:00" } as HariKas["serahTerima"],
      }),
    });
    expect(status(st)).toEqual(["selesai", "selesai", "selesai", "selesai"]);
    expect(st?.[3]?.keterangan).toBe("16:40");
  });

  test("kemajuan = bayar + libur dari semua yang wajib", () => {
    expect(kemajuanDari({ bayar: 10, libur: 2, sisa: 18 })).toEqual({ dicatat: 12, total: 30 });
  });
});

describe("hasil serah terima", () => {
  test("tekor, lebih setor, pas", () => {
    expect(hasilSetor(-25_000)).toEqual({ label: "Tekor", nada: "bahaya", nilai: 25_000 });
    expect(hasilSetor(10_000)).toEqual({ label: "Lebih Setor", nada: "sukses", nilai: 10_000 });
    expect(hasilSetor(0)).toEqual({ label: "Pas", nada: "netral", nilai: 0 });
  });
});
