import { StyleSheet, Text, View } from "react-native";
import type { SelisihVM } from "@/komponen/statistik/komposisi";
import { Ikon } from "@/komponen/ui/ikon";
import { HURUF, RUANG, SUDUT, TEBAL, WARNA } from "@/tema";

/**
 * KAPSUL PERSEN di permukaan terang (kartu Portofolio putih): hijau / merah muda bertulisan tua,
 * tetap abu "→ 0%"; ikon tren. `kecil` = 10 pt (keping & baris arus). Null bila tanpa persen.
 */
export function KapsulTerang({ s, kecil = false }: { s: SelisihVM; kecil?: boolean }) {
  if (!s.persen) return null;
  const [latar, teks] =
    s.nada === "baik"
      ? [WARNA.suksesMuda, WARNA.suksesTua]
      : s.nada === "buruk"
        ? [WARNA.bahayaMuda, WARNA.bahayaTua]
        : [WARNA.isiNetralTegas, WARNA.teksKedua];
  return (
    <View style={[gaya.kapsul, kecil ? gaya.kapsulKecil : null, { backgroundColor: latar }]}>
      <Ikon
        nama={
          s.arah === "naik" ? "trending-up" : s.arah === "turun" ? "trending-down" : "move-right"
        }
        ukuran={kecil ? 10 : 11}
        warna={teks}
      />
      <Text style={[gaya.teks, kecil ? gaya.teksKecil : null, { color: teks }]}>{s.persen}</Text>
    </View>
  );
}

const gaya = StyleSheet.create({
  kapsul: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: RUANG[0.5],
    paddingHorizontal: RUANG[1.5],
    paddingVertical: 1,
    borderRadius: SUDUT.bulat,
  },
  kapsulKecil: { paddingHorizontal: RUANG[1], gap: 2 },
  teks: { ...HURUF["2xs"], fontWeight: TEBAL.tebal, fontVariant: ["tabular-nums"] },
  teksKecil: { ...HURUF["3xs"] },
});
