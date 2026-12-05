import type { PemutihanLapangan } from "@opennael/contracts";
import { kunciWilayah } from "@opennael/domain";
import { rupiah } from "@opennael/format";

type Alasan = PemutihanLapangan["alasan"];

/**
 * LENCANA ALASAN PEMUTIHAN (6 Des 2026, permintaan pemilik — tiga macam): enum alasan di
 * database tetap `macet_lama` · `meninggal` · `lainnya`; HP menamainya MACET TOTAL · MENINGGAL ·
 * PINDAH/KABUR (`lainnya` = pindah/kabur).
 */
export const LENCANA_PEMUTIHAN: Record<Alasan, { teks: string; nada: "merah" | "kuning" | "abu" }> =
  {
    macet_lama: { teks: "MACET TOTAL", nada: "merah" },
    lainnya: { teks: "PINDAH/KABUR", nada: "kuning" },
    meninggal: { teks: "MENINGGAL", nada: "abu" },
  };

export interface KelompokPemutihan {
  /** Kunci kampung (dinormalkan) — kunci render. */
  kunci: string;
  kampung: string;
  daftar: PemutihanLapangan[];
  /** Σ saldo diputihkan kampung ini — di judul kampung. */
  total: number;
}

/**
 * TAB PEMUTIHAN PORTOFOLIO (6 Des 2026): ringkasan "Saldo Diputihkan Rp … · N nasabah" dan
 * daftar pinjaman diputihkan per kampung (urutan server = rute kolektor, kampung, nama —
 * dipertahankan). `cari` (nama atau kampung, tanpa peduli huruf besar & spasi ganda)
 * menyaring kartu; kampung tanpa kartu cocok hilang; kampung yang namanya cocok tampil utuh.
 * PURE.
 */
export function kelompokPemutihan(
  daftar: readonly PemutihanLapangan[],
  cari = "",
): KelompokPemutihan[] {
  const kunciCari = kunciWilayah(cari);
  const kelompok = new Map<string, KelompokPemutihan>();
  for (const p of daftar) {
    const kunci = kunciWilayah(p.nasabah.kampung);
    if (
      kunciCari &&
      !kunciWilayah(p.nasabah.nama).includes(kunciCari) &&
      !kunci.includes(kunciCari)
    ) {
      continue;
    }
    const k = kelompok.get(kunci) ?? { kunci, kampung: p.nasabah.kampung, daftar: [], total: 0 };
    k.daftar.push(p);
    k.total += p.saldo;
    kelompok.set(kunci, k);
  }
  return [...kelompok.values()];
}

/**
 * Kartu HUTANG DIPUTIHKAN (6 Des 2026, permintaan pemilik): hutang bersih = saldo diputihkan −
 * tabungan nasabahnya (tabungan tak disentuh pemutihan, aturan-usaha K — masih milik nasabah,
 * menutup sebagian hutangnya). Satu nasabah bisa diputihkan > 1 kali: tabungannya dihitung
 * sekali. Banyaknya per alasan = banyak pinjaman diputihkan.
 */
export function ringkasPemutihan(daftar: readonly PemutihanLapangan[]): {
  saldo: number;
  tabungan: number;
  hutang: number;
  perAlasan: Record<Alasan, number>;
} {
  const tabunganNasabah = new Map(daftar.map((p) => [p.nasabah.id, p.tabungan]));
  const saldo = daftar.reduce((n, p) => n + p.saldo, 0);
  const tabungan = [...tabunganNasabah.values()].reduce((n, t) => n + t, 0);
  const perAlasan: Record<Alasan, number> = { macet_lama: 0, meninggal: 0, lainnya: 0 };
  for (const p of daftar) perAlasan[p.alasan] += 1;
  return { saldo, tabungan, hutang: saldo - tabungan, perAlasan };
}

/** "Saldo Rp … dikurangi Tabungan Rp …" lalu "N kabur, N macet, N meninggal". */
export function keteranganHutang(r: ReturnType<typeof ringkasPemutihan>): string {
  const { lainnya, macet_lama, meninggal } = r.perAlasan;
  return [
    `Saldo ${rupiah(r.saldo)} dikurangi Tabungan ${rupiah(r.tabungan)}`,
    `${lainnya} kabur, ${macet_lama} macet, ${meninggal} meninggal`,
  ].join("\n");
}
