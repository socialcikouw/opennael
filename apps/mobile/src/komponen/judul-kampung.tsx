import { rupiah, tampilKampung } from "@opennael/format";
import { memo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { LEBAR_REL, TEBAL_REL, TENGAH_REL } from "@/komponen/rel-kartu";
import { HURUF, RUANG, SUDUT, TEBAL, WARNA } from "@/tema";

/** Tinggi kotak jumlah; rel turun dari bawahnya. */
const TINGGI_JUMLAH = 24;
const ATAS_JUDUL = RUANG[3];

/**
 * Judul kampung (tab Foto, tab Pemutihan Portofolio) — rupa judul kelompok tab Harian: kotak
 * jumlah nasabah, nama kampung huruf besar, total kecil di kanan, dan rel yang turun ke
 * kartu-kartu di bawahnya.
 *   [2] PULE                         Rp 200.000   ← total, kecil
 *    |
 */
export const JudulKampung = memo(function JudulKampung(props: {
  kampung: string;
  jumlah: number;
  /** Total kampung ini (Foto: Σ angsuran; Pemutihan: Σ saldo diputihkan). */
  total: number;
  /** Bacaan pembaca layar untuk total; bawaan "total angsuran Rp …". */
  arti?: string;
}) {
  return (
    <View
      style={gaya.judul}
      accessibilityRole="header"
      accessibilityLabel={`${tampilKampung(props.kampung)}, ${props.jumlah} nasabah, ${props.arti ?? `total angsuran ${rupiah(props.total)}`}`}
    >
      <View style={gaya.jumlah}>
        <Text style={gaya.jumlahTeks}>{props.jumlah}</Text>
      </View>
      <Text style={gaya.nama} numberOfLines={1}>
        {tampilKampung(props.kampung)}
      </Text>
      <Text style={gaya.total}>{rupiah(props.total)}</Text>
      <View pointerEvents="none" style={gaya.rel} />
    </View>
  );
});

const gaya = StyleSheet.create({
  judul: {
    flexDirection: "row",
    alignItems: "center",
    gap: RUANG[2],
    paddingTop: ATAS_JUDUL,
    paddingBottom: RUANG[2],
  },
  // Lebar 30 (garis tengah di 15) = garis tengah rel kartu di bawahnya.
  jumlah: {
    width: LEBAR_REL - RUANG[2],
    height: TINGGI_JUMLAH,
    borderRadius: SUDUT.kecil,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: WARNA.garisTegas,
    backgroundColor: WARNA.isiNetral,
  },
  jumlahTeks: {
    ...HURUF.xs,
    fontWeight: TEBAL.tebal,
    color: WARNA.teksKedua,
    fontVariant: ["tabular-nums"],
  },
  nama: {
    ...HURUF.sm,
    flex: 1,
    fontWeight: TEBAL.tebal,
    letterSpacing: 0.5,
    color: WARNA.teks,
  },
  // Total angsuran kampung: kecil & redup di kanan (seperti total di judul kelompok Harian).
  total: {
    ...HURUF["2xs"],
    fontWeight: TEBAL.semi,
    color: WARNA.redup,
    fontVariant: ["tabular-nums"],
  },
  rel: {
    position: "absolute",
    top: ATAS_JUDUL + TINGGI_JUMLAH,
    bottom: 0,
    left: TENGAH_REL - TEBAL_REL / 2,
    width: TEBAL_REL,
    backgroundColor: WARNA.garisTegas,
  },
});
