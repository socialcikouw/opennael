/**
 * TINGKAT PERFORMA (persentase tagihan murni ÷ patokan, aturan-usaha N) — EMPAT tingkat
 * (rombak 29 Nov 2026, keputusan pemilik; menggantikan lima tingkat aplikasi lama 2 Sep 2026).
 * Patokan 100% = semua angsuran yang jatuh hari itu tertagih; ambang kelipatan 10 yang mudah
 * diingat. Lebih dari 100% (nasabah membayar tunggakan / dobel) tetap PENUH — angkanya tercetak
 * apa adanya, tingkatnya tidak "lebih hebat". "Kena target" = Baik ke atas (≥ 90%). Dibaca pada
 * angka yang DIBULATKAN, sama dengan yang tercetak (89,6% tampil "90%" → Baik). PURE.
 *
 *   ≥ 100   Penuh   — hijau PEKAT + ✓
 *   90–99   Baik    — hijau lembut
 *   70–89   Kurang  — amber
 *   < 70    Buruk   — merah
 *   null    Belum Ada — belum ada patokan / bukan hari tagih
 */

export type KunciTingkat = "penuh" | "baik" | "kurang" | "buruk" | "kosong";

export interface Tingkat {
  kunci: KunciTingkat;
  label: string;
}

/** Ambang "kena target" (hari ≥ ini dihitung di sorotan Performa) — sama dengan tingkat Baik. */
export const AMBANG_TARGET = 90;

const AMBANG: readonly { min: number; kunci: KunciTingkat; label: string }[] = [
  { min: 100, kunci: "penuh", label: "Penuh" },
  { min: AMBANG_TARGET, kunci: "baik", label: "Baik" },
  { min: 70, kunci: "kurang", label: "Kurang" },
  { min: Number.NEGATIVE_INFINITY, kunci: "buruk", label: "Buruk" },
];

export function tingkatDari(persentase: number | null): Tingkat {
  if (persentase === null) return { kunci: "kosong", label: "Belum Ada" };
  const bulat = Math.round(persentase);
  const t = AMBANG.find((a) => bulat >= a.min) ?? AMBANG[AMBANG.length - 1];
  return { kunci: t?.kunci ?? "buruk", label: t?.label ?? "Buruk" };
}

/** Empat tingkat untuk legenda, dari tertinggi: label + rentang ("90–99%"). */
export const LEGENDA_TINGKAT: readonly (Tingkat & { rentang: string })[] = AMBANG.map((a, i) => {
  const atas = AMBANG[i - 1];
  return {
    kunci: a.kunci,
    label: a.label,
    rentang:
      i === 0
        ? `≥${a.min}%`
        : !Number.isFinite(a.min)
          ? `<${atas?.min ?? 0}%`
          : `${a.min}–${(atas?.min ?? 1) - 1}%`,
  };
});
