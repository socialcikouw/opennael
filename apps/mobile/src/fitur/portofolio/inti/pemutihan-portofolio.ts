import type { Portofolio, PortofolioJenis } from "@opennael/contracts";
import type { JenisPinjaman } from "@opennael/domain";
import { LABEL_JENIS, namaBulan } from "@opennael/format";
import { selisih, susunSegmen } from "../../../komponen/statistik/komposisi";
import type { SorotVM } from "../../../komponen/statistik/tipe";
import {
  type Pembanding,
  pembandingUntuk,
  portofolioUntuk,
  URUTAN_JENIS,
  vsLalu,
} from "./portofolio";
import { IKON_JENIS, keteranganNaikTurun } from "./sorot-portofolio";

type AlasanPemutihan = keyof PortofolioJenis["alasanPemutihan"];

const URUTAN_ALASAN: readonly AlasanPemutihan[] = ["macet_lama", "meninggal", "lainnya"];
const LABEL_ALASAN: Record<AlasanPemutihan, string> = {
  macet_lama: "Macet lama",
  meninggal: "Meninggal",
  lainnya: "Lainnya",
};

/**
 * TAB PEMUTIHAN PORTOFOLIO (6 Des 2026, permintaan pemilik: piutang yang dihapus bos terpisah
 * dari yang lunas) — rupa sama dengan tab lain:
 *   angka  = saldo yang diputihkan SEPANJANG MASA (saldo tak disentuh pemutihan = nilai dihapus);
 *   kapsul = vs akhir bulan lalu (hitung mundur: sepanjang masa − bulan ini); NAIK = MERAH;
 *   bar    = porsi per alasan (Macet lama · Meninggal · Lainnya);
 *   keping = Bulan ini (saldo, banyak pinjaman, vs rentang sepadan bulan lalu) · Pinjaman
 *            (banyak sepanjang masa).
 * PURE.
 */
function susunPemutihan(
  p: PortofolioJenis,
  pb: Pembanding,
  akhirLalu: string,
  label: string,
  ikon: SorotVM["ikon"],
): SorotVM {
  const total = p.diputihkan.saldo;
  const dulu = total - pb.ini.saldoDiputihkan;
  const kosong = total === 0 && pb.lalu.saldoDiputihkan === 0;
  const keterangan = kosong
    ? [{ teks: "Belum pernah ada piutang yang diputihkan" }]
    : keteranganNaikTurun("Diputihkan", total, dulu, "", { naikBaik: false });
  return {
    label,
    ikon,
    nilai: total,
    lencana: null,
    rumus: keterangan.map((b) => b.teks).join(""),
    rumusBagian: keterangan,
    selisih: kosong ? null : selisih(total, dulu, akhirLalu, { naikBaik: false }),
    segmen:
      total > 0
        ? susunSegmen(
            URUTAN_ALASAN.map((a) => ({
              label: LABEL_ALASAN[a],
              nilai: p.alasanPemutihan[a].saldo,
            })),
          )
        : null,
    keping: [
      {
        label: "Bulan ini",
        nilai: pb.ini.saldoDiputihkan,
        keterangan: `${pb.ini.diputihkan} pinjaman`,
        selisih: vsLalu(pb.ini.saldoDiputihkan, pb.lalu.saldoDiputihkan, pb, { naikBaik: false }),
      },
      {
        label: "Pinjaman",
        nilai: p.diputihkan.jumlah,
        satuan: "pinjaman",
        keterangan: "sepanjang masa",
      },
    ],
    kepingBawah: null,
    baris: null,
    teksKosong: "Belum ada piutang yang diputihkan",
  };
}

const akhirBulanLalu = (data: Portofolio) =>
  `akhir ${namaBulan(data.pembanding.bulanLalu.mulai).split(" ")[0] ?? ""}`;

/** Kartu pekat Piutang Diputihkan — semua jenis. */
export function sorotPemutihan(data: Portofolio): SorotVM {
  return susunPemutihan(
    portofolioUntuk(data, null),
    pembandingUntuk(data.pembanding, null),
    akhirBulanLalu(data),
    "Piutang Diputihkan",
    "eraser",
  );
}

/** Kartu terang pemutihan satu jenis. */
export function pemutihanJenis(data: Portofolio, j: JenisPinjaman): SorotVM {
  return susunPemutihan(
    data[j],
    pembandingUntuk(data.pembanding, j),
    akhirBulanLalu(data),
    `Diputihkan ${LABEL_JENIS[j]}`,
    IKON_JENIS[j],
  );
}

/** Apakah kolektor ini pernah punya piutang diputihkan (untuk menampilkan bagian per jenis). */
export const pernahDiputihkan = (data: Portofolio) =>
  URUTAN_JENIS.some((j) => data[j].diputihkan.jumlah > 0);
