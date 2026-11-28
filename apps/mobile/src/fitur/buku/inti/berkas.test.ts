import { describe, expect, test } from "bun:test";
import type { KartuPinjaman, Peristiwa } from "@opennael/contracts";
import { bulanBerkas, type KalenderBerkas, susunBerkas, susunGridRiwayat } from "./berkas";

function pinjaman(isi: Partial<KartuPinjaman>): KartuPinjaman {
  return {
    id: "p1",
    pinjamanKe: 1,
    jenis: "harian",
    tenor: 25,
    asal: "baru",
    status: "lunas",
    nasabah: { id: "n1", nama: "Budi", kampung: "kebon kopi" },
    waktuAkad: null,
    tanggalAkad: "2026-10-05",
    tanggalSelesai: "2026-10-10",
    jatuhTempo: null,
    pokok: 1_000_000,
    angsuran: 50_000,
    totalKembali: 1_250_000,
    saldo: 0,
    angsuranKe: 25,
    ...isi,
  } as KartuPinjaman;
}

function setor(tanggal: string, kategori: Peristiwa["kategori"] = "angsuran"): Peristiwa {
  return { pinjamanId: "p1", tanggal, kategori, storting: 50_000 } as Peristiwa;
}

const KOSONG: KalenderBerkas = { hariTagih: new Map(), liburKantor: new Set() };
const teks = (b: { sel: { teks: string }[] }) => b.sel.map((s) => s.teks || "_").join(" ");

describe("grid setoran seumur pinjaman", () => {
  test("harian: akad kosong, setoran 50k, terlewat •, libur kantor -, berlabel bulan", () => {
    // Senin 5 Okt akad; Selasa bayar; Rabu terlewat; Kamis libur kantor; Jumat bayar; Sabtu lunas.
    const g = susunGridRiwayat(
      pinjaman({}),
      [setor("2026-10-06"), setor("2026-10-09"), setor("2026-10-10", "pelunasan")],
      { hariTagih: new Map(), liburKantor: new Set(["2026-10-08"]) },
      "2026-11-29",
    );
    expect(g).toHaveLength(1);
    expect(g[0]?.judul).toBe("Oktober 2026");
    expect(teks(g[0] as never)).toBe("_ 50k • - 50k 50k");
    expect(g[0]?.sel[5]?.kategori).toBe("lunas");
  });

  test("pinjaman hidup sampai pekan ini; hari ini belum bolos; label bulan berganti", () => {
    const g = susunGridRiwayat(
      pinjaman({ status: "berjalan", tanggalSelesai: null, tanggalAkad: "2026-10-26" }),
      [],
      KOSONG,
      "2026-11-03",
    );
    expect(g.map((b) => b.judul)).toEqual(["Oktober 2026", "November 2026"]);
    expect(g[1]?.berjalan).toBe(true);
    expect(g[1]?.sel[1]).toMatchObject({ teks: "", hariIni: true });
    expect(teks(g[1] as never)).toBe("• _ _ _ _ _");
  });

  test("mingguan hanya ditagih akad + 7k; salinan kosong sebelum setoran pertamanya", () => {
    const m = susunGridRiwayat(
      pinjaman({ jenis: "mingguan", tanggalAkad: "2026-10-07", tanggalSelesai: "2026-10-21" }),
      [setor("2026-10-21", "pelunasan")],
      KOSONG,
      "2026-11-29",
    );
    expect(m.map(teks)).toEqual(["_ _ _ _ _ _", "_ _ • _ _ _", "_ _ 50k _ _ _"]);
    const s = susunGridRiwayat(
      pinjaman({ asal: "migrasi", tanggalAkad: "2026-10-05", tanggalSelesai: "2026-10-10" }),
      [setor("2026-10-08"), setor("2026-10-10", "pelunasan")],
      KOSONG,
      "2026-11-29",
    );
    expect(teks(s[0] as never)).toBe("_ _ _ 50k • 50k");
  });
});

describe("susun berkas", () => {
  test("terbaru dulu, batal disisihkan", () => {
    const b = susunBerkas(
      [
        pinjaman({ id: "a", pinjamanKe: 1, tanggalAkad: "2026-09-02" }),
        pinjaman({ id: "x", pinjamanKe: 2, status: "batal" }),
        pinjaman({
          id: "b",
          pinjamanKe: 3,
          status: "berjalan",
          tanggalSelesai: null,
          saldo: 400_000,
          angsuranKe: 17,
          waktuAkad: "2026-10-05T06:10:00Z",
        }),
      ],
      new Map(),
      () => "14.10",
    );
    expect(b.kartu.map((k) => k.id)).toEqual(["b", "a"]);
    expect(b.kartu[0]).toMatchObject({
      angsuranKe: 17,
      nama: "budi",
      kampung: "KEBON KOPI",
      akadTeks: "5 Okt 26 • 14.10",
      jenisTeks: "HARIAN 25×",
      saldo: 400_000,
      labelAngsuran: "Angsuran",
    });
    expect(b.kartu[1]?.akadTeks).toBe("2 Sep 26");
  });

  test("lunas / digulung: kapan & di angsuran ke berapa, bukan Sisa Saldo Rp 0", () => {
    const tutup = (kategori: Peristiwa["kategori"], murni: number, pelunasan: number) =>
      ({
        pinjamanId: "p1",
        tanggal: "2026-10-16",
        kategori,
        setoranMurni: murni,
        setoranPelunasan: pelunasan,
        dibuatAt: "2026-10-16T03:40:00Z",
      }) as Peristiwa;
    // Digulung saat sisa 315.000 dari 875.000, angsuran 35.000 → sudah 16 kali.
    const g = susunBerkas(
      [
        pinjaman({
          status: "digulung",
          totalKembali: 875_000,
          angsuran: 35_000,
          tanggalSelesai: "2026-10-16",
        }),
      ],
      new Map([["p1", [tutup("gulung", 0, 315_000)]]]),
      () => "10.40",
    ).kartu[0];
    expect(g?.penutup).toEqual({
      judul: "Digulung pada",
      waktu: "Jumat, 16 Okt 26 • 10.40",
      angsuranKe: 16,
    });
    // Lunas: angsuran terakhir sebelum dilunasi. Sisa 2 angsuran → sudah 23 kali.
    const l = susunBerkas(
      [pinjaman({})],
      new Map([["p1", [tutup("pelunasan", 50_000, 50_000)]]]),
      () => "10.40",
    ).kartu[0];
    expect(l?.penutup).toMatchObject({ judul: "Lunas pada", angsuranKe: 23 });
    // Angsuran ke-6 lalu dilunasi sekaligus (sisa 19 angsuran) → ke-6, bukan ke-25.
    const cepat = susunBerkas(
      [pinjaman({})],
      new Map([["p1", [tutup("pelunasan", 900_000, 50_000)]]]),
      () => "10.40",
    ).kartu[0];
    expect(cepat?.penutup?.angsuranKe).toBe(6);
    // Masih berjalan: tetap Sisa Saldo.
    expect(
      susunBerkas([pinjaman({ status: "berjalan" })], new Map(), () => "").kartu[0]?.penutup,
    ).toBeNull();
  });

  test("bulan kalender yang dilalui", () => {
    expect(
      bulanBerkas(
        [pinjaman({ tanggalAkad: "2026-09-20", tanggalSelesai: "2026-10-25" })],
        "2026-11-29",
      ),
    ).toEqual(["2026-09", "2026-10"]);
  });
});
