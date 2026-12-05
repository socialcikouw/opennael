import { StyleSheet, Text, View } from "react-native";
import { Ikon } from "@/komponen/ui/ikon";
import { HURUF, RUANG, SUDUT, TEBAL, WARNA } from "@/tema";
import type { SelisihVM } from "./komposisi";

/**
 * Naik/turun terhadap pembanding: panah arah + "+Rp 250.000 (12%) vs akhir Oktober". Warna =
 * ARTI (`nada`), bukan arah: baik hijau, buruk merah, sama redup — macet yang naik merah.
 * `sorot` = di atas kartu pekat (warna terang); `kecil` = di bawah nilai baris rincian.
 */
export function TandaSelisih({
  vm,
  sorot = false,
  kecil = false,
}: {
  vm: SelisihVM;
  sorot?: boolean;
  kecil?: boolean;
}) {
  const warna = sorot
    ? vm.nada === "baik"
      ? WARNA.suksesDiAtasFoto
      : vm.nada === "buruk"
        ? WARNA.bahayaDiAtasFoto
        : WARNA.teksSorotRedup
    : vm.nada === "baik"
      ? WARNA.sukses
      : vm.nada === "buruk"
        ? WARNA.bahaya
        : WARNA.redup;
  return (
    <View style={gaya.baris}>
      {vm.arah === "tetap" ? null : (
        <Ikon
          nama={vm.arah === "naik" ? "trending-up" : "trending-down"}
          ukuran={kecil ? 11 : 14}
          warna={warna}
        />
      )}
      <Text style={[gaya.teks, kecil ? gaya.teksKecil : null, { color: warna }]} numberOfLines={1}>
        {vm.teks}
      </Text>
    </View>
  );
}

/**
 * KAPSUL PERSEN di samping angka besar kartu sorot (6 Des 2026, permintaan pemilik:
 * "Rp 500.000.000 [↗ 11%]"): kapsul BERISI warna arti (hijau membaik / merah memburuk / putih
 * tetap "→ 0%") di atas kartu pekat, ikon tren naik/turun/datar + persen, tulisan gelap 11 pt
 * (diperkecil dari 14 pt atas permintaan pemilik, 6 Des 2026); `kecil` = 10 pt (keping).
 * Null bila tak ada persen.
 */
export function KapsulPersen({
  vm,
  kecil = false,
  mini = false,
}: {
  vm: SelisihVM;
  kecil?: boolean;
  /** 9 pt (keping Ringkasan per bulan). */
  mini?: boolean;
}) {
  if (!vm.persen) return null;
  const latar =
    vm.nada === "buruk"
      ? WARNA.bahayaDiAtasFoto
      : vm.nada === "baik"
        ? WARNA.suksesDiAtasFoto
        : WARNA.teksSorot;
  return (
    <View
      style={[gaya.kapsul, kecil || mini ? gaya.kapsulKecil : null, { backgroundColor: latar }]}
    >
      <Ikon
        nama={
          vm.arah === "naik" ? "trending-up" : vm.arah === "turun" ? "trending-down" : "move-right"
        }
        ukuran={mini ? 9 : kecil ? 10 : 11}
        warna={WARNA.latarSorot}
      />
      <Text
        style={[
          gaya.kapsulTeks,
          kecil ? gaya.kapsulTeksKecil : null,
          mini ? gaya.kapsulTeksMini : null,
        ]}
        numberOfLines={1}
      >
        {vm.persen}
      </Text>
    </View>
  );
}

const gaya = StyleSheet.create({
  baris: { flexDirection: "row", alignItems: "center", gap: RUANG[1] },
  teks: { ...HURUF.xs, fontWeight: TEBAL.semi, flexShrink: 1 },
  teksKecil: { ...HURUF["2xs"] },
  kapsul: {
    flexDirection: "row",
    alignItems: "center",
    gap: RUANG[0.5],
    paddingHorizontal: RUANG[1.5],
    paddingVertical: 1,
    borderRadius: SUDUT.bulat,
  },
  kapsulKecil: { paddingHorizontal: RUANG[1], gap: 2 },
  kapsulTeksKecil: { ...HURUF["3xs"] },
  kapsulTeksMini: { ...HURUF["4xs"] },
  kapsulTeks: {
    ...HURUF["2xs"],
    fontWeight: TEBAL.tebal,
    color: WARNA.latarSorot,
    fontVariant: ["tabular-nums"],
  },
});
