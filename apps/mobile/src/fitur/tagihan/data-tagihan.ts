import type { JenisPinjaman } from "@opennael/domain";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import {
  useHariIni,
  useKalenderBulan,
  usePeristiwaBulan,
  useRiwayatPinjaman,
  useTagihan,
} from "@/fitur/lapangan";
import { kueri } from "@/lib/api";
import { useZonaKantor } from "@/lib/kantor";
import { pilah, ringkasDroping, type SegmenTagihan, susunBaris } from "./inti/daftar";
import { susunBahanGrid } from "./inti/grid";
import { kartuVM } from "./inti/kartu";
import { ringkasJatuhTempo } from "./inti/khusus";

/**
 * Bacaan lapangan layar Tagihan: hari ini (tanggal & gerbang), kartu pinjaman,
 * kalender bulan, peristiwa bulan, dan riwayat pinjaman mingguan.
 */
export function useDataTagihan(jenis: JenisPinjaman) {
  const hariIni = useHariIni();
  const tanggal = hariIni.data?.kalender.tanggal;
  const tagihan = useTagihan();
  const kalender = useKalenderBulan(tanggal?.slice(0, 7));
  const peristiwa = usePeristiwaBulan(tanggal);
  const idMingguan = useMemo(
    () =>
      jenis === "mingguan"
        ? (tagihan.data ?? []).filter((p) => p.jenis === "mingguan").map((p) => p.id)
        : [],
    [tagihan.data, jenis],
  );
  const riwayat = useRiwayatPinjaman(idMingguan);
  return { hariIni, tanggal, tagihan, kalender, peristiwa, riwayat };
}

/** Turunan bacaan itu: bahan grid → kartu → segmen → baris, beserta ringkasannya. */
export function useDaftarTagihan({
  jenis,
  segmen,
  kunciCari,
  tanggal,
  tagihan,
  kalender,
  peristiwa,
  riwayat,
}: {
  jenis: JenisPinjaman;
  segmen: SegmenTagihan;
  kunciCari: string;
  tanggal: string | undefined;
  tagihan: ReturnType<typeof useTagihan>;
  kalender: ReturnType<typeof useKalenderBulan>;
  peristiwa: ReturnType<typeof usePeristiwaBulan>;
  riwayat: ReturnType<typeof useRiwayatPinjaman>;
}) {
  // ---- data → kartu → segmen → baris -------------------------------------
  const zona = useZonaKantor();
  const bahan = useMemo(
    () => (tanggal ? susunBahanGrid(tanggal, peristiwa.data, kalender.data, riwayat) : null),
    [tanggal, peristiwa.data, kalender.data, riwayat],
  );
  const semua = useMemo(() => {
    if (!tagihan.data || !tanggal || !bahan) return [];
    return tagihan.data
      .filter((p) => p.jenis === jenis)
      .map((p) => kartuVM(p, tanggal, bahan, zona));
  }, [tagihan.data, tanggal, bahan, jenis, zona]);
  const partisi = useMemo(() => pilah(semua, kunciCari), [semua, kunciCari]);
  const baris = useMemo(
    () => susunBaris(partisi[segmen], segmen === "droping" ? [] : partisi.sudah[segmen]),
    [partisi, segmen],
  );
  const jatuhTempo = useMemo(
    () =>
      jenis === "tempoan"
        ? ringkasJatuhTempo(semua.flatMap((vm) => (vm.tempo ? [vm.tempo] : [])))
        : null,
    [jenis, semua],
  );
  const droping = useMemo(
    () => ringkasDroping(semua.filter((vm) => vm.ember === "droping")),
    [semua],
  );
  return { bahan, semua, partisi, baris, jatuhTempo, droping };
}

/**
 * Performa tagihan murni HARI INI (aturan-usaha N1, hanya pinjaman harian) untuk baris di bawah
 * segmen Tagihan Harian — satu baris deret `GET /ringkasan/performa` hari ini. Berawalan kunci
 * `lapangan`, jadi tiap transaksi lapangan menyegarkannya. Tab lain: tak membaca (null).
 */
export function usePerformaHariIni(jenis: JenisPinjaman, tanggal: string | undefined) {
  const t = jenis === "harian" ? tanggal : undefined;
  const q = useQuery(kueri.lapangan.performa(t, t, "harian"));
  return q.data?.find((b) => b.tanggal === t) ?? null;
}
