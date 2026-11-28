import { StyleSheet, Text, View } from "react-native";
import { HURUF, RUANG, SUDUT, TEBAL } from "@/tema";
import type { KunciTingkat } from "./tingkat";
import { WARNA_TINGKAT } from "./warna-tingkat";

/**
 * KAPSUL TINGKAT — satu rupa untuk label tingkat ("Sempurna") atau persen ("100%") di semua layar
 * (Performa & baris Tagihan Murni). Sempurna, Istimewa & Buruk PEKAT; Baik lembut; Lumayan kuning. Tanpa ikon
 * (keputusan pemilik 29 Nov 2026) — label/persen selalu tercetak di dalamnya.
 */
export function KapsulTingkat(props: {
  kunci: KunciTingkat;
  teks: string;
  /** `kecil` = 11 pt (baris Tagihan Murni, riwayat); bawaan 12 pt. */
  kecil?: boolean;
}) {
  const w = WARNA_TINGKAT[props.kunci].kapsul;
  return (
    <View style={[gaya.kapsul, { backgroundColor: w.latar }]}>
      <Text style={[gaya.teks, props.kecil ? gaya.teksKecil : null, { color: w.teks }]}>
        {props.teks}
      </Text>
    </View>
  );
}

const gaya = StyleSheet.create({
  kapsul: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingHorizontal: RUANG[2],
    paddingVertical: 1,
    borderRadius: SUDUT.bulat,
  },
  teks: { ...HURUF.xs, fontWeight: TEBAL.tebal, fontVariant: ["tabular-nums"] },
  teksKecil: { ...HURUF["2xs"] },
});
