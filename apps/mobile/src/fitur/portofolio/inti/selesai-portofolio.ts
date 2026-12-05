import type { Portofolio, PortofolioJenis } from "@opennael/contracts";
import type { JenisPinjaman } from "@opennael/domain";
import { LABEL_JENIS } from "@opennael/format";
import { susunSegmen } from "../../../komponen/statistik/komposisi";
import type { KartuVM, SorotVM } from "../../../komponen/statistik/tipe";
import { type Pembanding, pembandingUntuk, URUTAN_JENIS, vsLalu } from "./portofolio";
import { IKON_JENIS, keteranganNaikTurun } from "./sorot-portofolio";

/**
 * TAB SELESAI PORTOFOLIO (6 Des 2026, rupa sama dengan Saldo / Tabungan / Target) — pinjaman yang
 * selesai BULAN INI dibanding rentang sepadan bulan lalu: pokok terlunasi murni (lunas; digulung
 * tidak), banyak pinjaman lunas, pokok berkurang karena gulung turun. Tabungan keluar tidak di
 * sini — sudah di tab Tabungan (Arus › Keluar). PURE.
 */

/** Isi kartu lunas satu cakupan (semua jenis atau satu jenis). */
function susunLunas(pb: Pembanding, label: string, ikon: SorotVM["ikon"]): SorotVM {
  const { ini, lalu } = pb;
  const keterangan = keteranganNaikTurun("Pokok lunas", ini.pokokLunas, lalu.pokokLunas, "");
  return {
    label,
    ikon,
    nilai: ini.pokokLunas,
    lencana: null,
    rumus: keterangan.map((b) => b.teks).join(""),
    rumusBagian: keterangan,
    selisih: vsLalu(ini.pokokLunas, lalu.pokokLunas, pb),
    segmen: null,
    keping: [
      {
        label: "Pinjaman lunas",
        nilai: ini.lunas,
        satuan: "pinjaman",
        selisih: vsLalu(ini.lunas, lalu.lunas, pb, { satuan: "pinjaman" }),
      },
      {
        label: "Pokok berkurang (gulung)",
        nilai: ini.pokokBerkurang,
        selisih: vsLalu(ini.pokokBerkurang, lalu.pokokBerkurang, pb),
      },
    ],
    kepingBawah: null,
    baris: null,
    teksKosong: "Belum ada yang lunas bulan ini",
  };
}

/** Kartu pekat Lunas Bulan Ini — semua jenis; bar = porsi pokok lunas per jenis. */
export function sorotLunas(data: Portofolio): SorotVM {
  const vm = susunLunas(pembandingUntuk(data.pembanding, null), "Lunas Bulan Ini", "badge-check");
  const segmen = susunSegmen(
    URUTAN_JENIS.map((j) => ({
      label: LABEL_JENIS[j],
      nilai: pembandingUntuk(data.pembanding, j).ini.pokokLunas,
    })),
  );
  return { ...vm, segmen: vm.nilai > 0 ? segmen : null };
}

/** Kartu terang lunas bulan ini satu jenis. */
export function lunasJenis(data: Portofolio, j: JenisPinjaman): SorotVM {
  return susunLunas(pembandingUntuk(data.pembanding, j), `Lunas ${LABEL_JENIS[j]}`, IKON_JENIS[j]);
}

/** Lunas sepanjang masa (pokok, banyak pinjaman) + rincian penyelesaian sepanjang masa. */
export function kartuSepanjangMasa(p: PortofolioJenis): KartuVM {
  return {
    kunci: "sepanjang-masa",
    judul: "Lunas Sepanjang Masa",
    ikon: "check-check",
    nilai: p.lunas.pokok,
    rumus: "Pokok pinjaman yang sudah lunas",
    meta: `${p.lunas.jumlah} pinjaman lunas`,
    selisih: null,
    segmen: null,
    grid: false,
    rincian: [
      {
        ikon: "trending-down",
        label: "Pokok berkurang (gulung)",
        nilai: p.penyelesaian.pokokBerkurang,
      },
      { ikon: "piggy-bank", label: "Tabungan keluar", nilai: p.penyelesaian.tabunganKeluar },
    ],
    kaki: null,
    daftar: null,
  };
}
