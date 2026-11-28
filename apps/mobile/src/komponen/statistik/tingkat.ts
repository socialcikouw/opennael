/**
 * TINGKAT PERFORMA (persentase tagihan murni ÷ patokan, aturan-usaha N) — LIMA tingkat
 * (keputusan pemilik 29 Nov 2026). Dibaca pada angka yang DIBULATKAN, sama dengan yang tercetak
 * (85,6% tampil "86%" → Istimewa). Lebih dari 100% tetap Sempurna (angkanya tercetak apa
 * adanya). "Kena target" = Istimewa ke atas (≥ 86%). PURE.
 *
 *   ≥ 100   Sempurna  — terakota (pekat)
 *   86–99   Istimewa  — hijau (pekat)
 *   75–85   Baik      — biru
 *   60–74   Lumayan   — ungu
 *   ≤ 59    Buruk     — merah
 *   null    Belum Ada — belum ada patokan / bukan hari tagih
 */

export type KunciTingkat = "sempurna" | "istimewa" | "baik" | "lumayan" | "buruk" | "kosong";

export interface Tingkat {
  kunci: KunciTingkat;
  label: string;
}

/** Ambang "kena target" (hari ≥ ini dihitung di sorotan Performa) — sama dengan Istimewa. */
export const AMBANG_TARGET = 86;

const AMBANG: readonly { min: number; kunci: KunciTingkat; label: string }[] = [
  { min: 100, kunci: "sempurna", label: "Sempurna" },
  { min: AMBANG_TARGET, kunci: "istimewa", label: "Istimewa" },
  { min: 75, kunci: "baik", label: "Baik" },
  { min: 60, kunci: "lumayan", label: "Lumayan" },
  { min: Number.NEGATIVE_INFINITY, kunci: "buruk", label: "Buruk" },
];

export function tingkatDari(persentase: number | null): Tingkat {
  if (persentase === null) return { kunci: "kosong", label: "Belum Ada" };
  const bulat = Math.round(persentase);
  const t = AMBANG.find((a) => bulat >= a.min) ?? AMBANG[AMBANG.length - 1];
  return { kunci: t?.kunci ?? "buruk", label: t?.label ?? "Buruk" };
}

/** Lima tingkat untuk legenda, dari tertinggi: label + rentang ("86–99%"). */
export const LEGENDA_TINGKAT: readonly (Tingkat & { rentang: string })[] = AMBANG.map((a, i) => {
  const atas = AMBANG[i - 1];
  return {
    kunci: a.kunci,
    label: a.label,
    rentang:
      i === 0
        ? `≥${a.min}%`
        : !Number.isFinite(a.min)
          ? `≤${(atas?.min ?? 1) - 1}%`
          : `${a.min}–${(atas?.min ?? 1) - 1}%`,
  };
});
