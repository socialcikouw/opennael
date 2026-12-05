import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { kueri } from "@/lib/api";
import type { Rentang } from "./inti/bulan-ringkasan";

/**
 * Bacaan layar Ringkasan (rekap per bulan, 6 Des 2026). Berawalan kunci `lapangan`, jadi ikut
 * segar sesudah tiap transaksi lapangan. Ganti pil bulan TIDAK mengosongkan layar:
 * `keepPreviousData` menahan angka lama (diredupkan) sampai yang baru tiba.
 */

/** Bulan yang punya storting atau droping (`YYYY-MM`, terbaru dulu). */
export function useBulanRingkasan() {
  return useQuery(kueri.lapangan.bulanRingkasan());
}

/** Angka kolektor ini satu rentang; `rentang` null = tak dibaca (mis. tanpa pembanding). */
export function useRingkasanBulan(rentang: Rentang | null) {
  return useQuery({
    ...kueri.lapangan.ringkasan(rentang?.mulai ?? "", rentang?.selesai ?? ""),
    enabled: rentang !== null,
    placeholderData: keepPreviousData,
  });
}
