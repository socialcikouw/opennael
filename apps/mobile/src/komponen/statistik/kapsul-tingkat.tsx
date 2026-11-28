import { StyleSheet, Text, View } from "react-native";
import { Ikon } from "@/komponen/ui/ikon";
import { HURUF, RUANG, SUDUT, TEBAL } from "@/tema";
import type { KunciTingkat } from "./tingkat";
import { WARNA_TINGKAT } from "./warna-tingkat";

/**
 * KAPSUL TINGKAT — satu rupa untuk label tingkat ("Penuh") atau persen ("100%") di semua layar
 * (Performa & baris Tagihan Murni). Penuh = hijau PEKAT bertulisan putih + ✓ (penanda yang tetap
 * terbaca di bawah matahari walau warnanya pudar); tingkat lain lembut, tanpa ikon.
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
      {props.kunci === "penuh" ? (
        <Ikon nama="check" ukuran={props.kecil ? 11 : 12} warna={w.teks} />
      ) : null}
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
