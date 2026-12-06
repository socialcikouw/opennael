import type { Ringkasan } from "@opennael/contracts";
import { LABEL_JENIS } from "@opennael/format";

export interface BarisRincian {
  label: string;
  nilai: number;
  /** Baris pokok kelompok (Storting X) — tebal. */
  utama?: boolean;
  /** Mengurangi (Tabungan Keluar) — dicetak "−Rp …". */
  kurang?: boolean;
}

export interface KelompokRincian {
  judul: string;
  baris: BarisRincian[];
}

const URUTAN = ["harian", "mingguan", "tempoan"] as const;

/**
 * RINCIAN RINGKASAN PER BULAN (6 Des 2026, permintaan pemilik) — di bawah kartu Droping:
 *
 *   Harian:   Storting Harian · Murni Harian · Pelunasan Harian · Tabungan Keluar Harian
 *   Mingguan: … · Tempoan: …
 *   Droping:  per jenis Droping · Drop Baru · Drop Gulung (tempoan tanpa Drop Gulung)
 *   Pokok Lunas: Pokok Lunas Harian · Mingguan · Tempoan
 *
 * Dari `perJenis` `GET /ringkasan` (storting = murni + pelunasan − tabungan keluar). PURE.
 */
export function susunRincian(r: Ringkasan): KelompokRincian[] {
  const per = (j: (typeof URUTAN)[number]) => r.perJenis.find((x) => x.jenis === j);
  const storting = URUTAN.map((j) => {
    const p = per(j);
    const nama = LABEL_JENIS[j];
    return {
      judul: nama,
      baris: [
        { label: `Storting ${nama}`, nilai: p?.storting ?? 0, utama: true },
        { label: `Murni ${nama}`, nilai: p?.setoranMurni ?? 0 },
        { label: `Pelunasan ${nama}`, nilai: p?.setoranPelunasan ?? 0 },
        { label: `Tabungan Keluar ${nama}`, nilai: p?.tabunganKeluar ?? 0, kurang: true },
      ],
    };
  });
  return [
    ...storting,
    {
      judul: "Droping",
      // Tempoan tak pernah digulung, jadi tanpa baris Drop Gulung.
      baris: URUTAN.flatMap((j) => {
        const p = per(j);
        const nama = LABEL_JENIS[j];
        const baris: BarisRincian[] = [
          { label: `Droping ${nama}`, nilai: p?.droping ?? 0, utama: true },
          { label: `Drop Baru ${nama}`, nilai: p?.dropBaru ?? 0 },
        ];
        if (j !== "tempoan")
          baris.push({ label: `Drop Gulung ${nama}`, nilai: p?.dropGulung ?? 0 });
        return baris;
      }),
    },
    {
      judul: "Pokok Lunas",
      baris: URUTAN.map((j) => ({
        label: `Pokok Lunas ${LABEL_JENIS[j]}`,
        nilai: per(j)?.pokokLunas ?? 0,
        utama: true,
      })),
    },
  ];
}
