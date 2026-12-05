import { describe, expect, test } from "bun:test";
import type { PemutihanLapangan } from "@opennael/contracts";
import {
  kelompokPemutihan,
  keteranganHutang,
  LENCANA_PEMUTIHAN,
  ringkasPemutihan,
} from "./pemutihan";

let n = 0;
const putih = (
  nama: string,
  kampung: string,
  saldo: number,
  alasan: PemutihanLapangan["alasan"],
  nasabahId = `n-${nama}`,
): PemutihanLapangan => ({
  id: `p-${++n}`,
  nasabah: { id: nasabahId, nama, kampung },
  ruteKe: null,
  pinjamanKe: 1,
  jenis: "harian",
  pokok: 1_000_000,
  angsuran: 50_000,
  saldo,
  tabungan: nama === "ani" ? 40_000 : nama === "budi" ? 25_000 : 0,
  tanggalAkad: "2026-10-01",
  tanggalDiputihkan: "2026-12-04",
  alasan,
  keterangan: "",
});

// Urutan server (rute kolektor, kampung, nama) dipertahankan.
const DAFTAR = [
  putih("budi", "pule barat", 500_000, "meninggal"),
  putih("ani", "pule barat", 300_000, "macet_lama"),
  putih("citra", "kebon kopi", 1_200_000, "lainnya"),
  putih("ani", "pule barat", 200_000, "macet_lama", "n-ani"),
];

describe("pemutihan (tab Pemutihan Portofolio)", () => {
  test("hutang = saldo − tabungan (nasabah sama dihitung sekali); keterangan per alasan", () => {
    // Ani dua kali diputihkan: tabungannya (40 rb) dihitung sekali; Budi 25 rb.
    const r = ringkasPemutihan(DAFTAR);
    expect(r).toEqual({
      saldo: 2_200_000,
      tabungan: 65_000,
      hutang: 2_135_000,
      perAlasan: { macet_lama: 2, meninggal: 1, lainnya: 1 },
    });
    expect(keteranganHutang(r)).toBe(
      "Saldo Rp 2.200.000 dikurangi Tabungan Rp 65.000\n1 kabur, 2 macet, 1 meninggal",
    );
    expect(ringkasPemutihan([])).toMatchObject({ saldo: 0, tabungan: 0, hutang: 0 });
  });

  test("dikelompokkan per kampung dengan total saldo, urutan server dipertahankan", () => {
    const k = kelompokPemutihan(DAFTAR);
    expect(k.map((x) => [x.kampung, x.daftar.length, x.total])).toEqual([
      ["pule barat", 3, 1_000_000],
      ["kebon kopi", 1, 1_200_000],
    ]);
    expect(k[0]?.daftar.map((p) => p.nasabah.nama)).toEqual(["budi", "ani", "ani"]);
  });

  test("cari nama atau kampung, tanpa peduli huruf besar & spasi", () => {
    expect(
      kelompokPemutihan(DAFTAR, "  BUDI ").flatMap((k) => k.daftar.map((p) => p.nasabah.nama)),
    ).toEqual(["budi"]);
    expect(kelompokPemutihan(DAFTAR, "kebon").map((k) => k.kampung)).toEqual(["kebon kopi"]);
    expect(kelompokPemutihan(DAFTAR, "zzz")).toEqual([]);
  });

  test("lencana tiga macam: macet total, pindah/kabur, meninggal", () => {
    expect(LENCANA_PEMUTIHAN.macet_lama.teks).toBe("MACET TOTAL");
    expect(LENCANA_PEMUTIHAN.lainnya.teks).toBe("PINDAH/KABUR");
    expect(LENCANA_PEMUTIHAN.meninggal.teks).toBe("MENINGGAL");
  });
});
