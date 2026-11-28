import { rupiah } from "@opennael/format";
import { StyleSheet, Text, View } from "react-native";
import { tingkatDari } from "@/komponen/statistik/tingkat";
import { WARNA_TINGKAT } from "@/komponen/statistik/warna-tingkat";
import { HURUF, RUANG, SUDUT, TEBAL, WARNA } from "@/tema";

/**
 * PERFORMA HARI INI di layar Tagihan Harian, tepat di bawah segmen Berjalan · Macet · Droping
 * (permintaan pemilik 29 Nov 2026), menempel bersama segmen:
 *
 *   Tagihan Murni Rp 1.000.000 [100%] dari Patokan Rp 1.000.000
 *
 * Rumus aturan-usaha N1 (sama dengan layar Performa). Nominal murni & kapsul persen berwarna
 * tingkatnya (Sempurna terakota, Baik hijau, Buruk amber, Rusak merah, Luar Biasa tinta);
 * patokan netral. Tulisan tidak tebal tetapi jelas (12 pt, sedang). Patokan belum ada
 * (potret kemarin belum ditulis) → persen "—" & patokan "—".
 */
export function PerformaHariIni(props: {
  murni: number;
  patokan: number | null;
  persentase: number | null;
}) {
  const w = WARNA_TINGKAT[tingkatDari(props.persentase).kunci];
  const persen = props.persentase === null ? "—" : `${Math.round(props.persentase)}%`;
  return (
    <View
      style={gaya.baris}
      accessible
      accessibilityLabel={`Tagihan murni hari ini ${rupiah(props.murni)}, ${persen} dari patokan ${
        props.patokan === null ? "belum ada" : rupiah(props.patokan)
      }`}
    >
      <Text style={gaya.teks} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
        Tagihan Murni <Text style={[gaya.nilai, { color: w.teks }]}>
          {rupiah(props.murni)}
        </Text>{" "}
      </Text>
      <View style={[gaya.kapsul, { backgroundColor: w.lembut }]}>
        <Text style={[gaya.persen, { color: w.teks }]}>{persen}</Text>
      </View>
      <Text
        style={[gaya.teks, gaya.kanan]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.8}
      >
        {" "}
        dari Patokan{" "}
        <Text style={gaya.patokan}>{props.patokan === null ? "—" : rupiah(props.patokan)}</Text>
      </Text>
    </View>
  );
}

const gaya = StyleSheet.create({
  baris: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: RUANG[4],
    paddingTop: RUANG[1],
  },
  teks: {
    ...HURUF.xs,
    flexShrink: 1,
    fontWeight: TEBAL.sedang,
    color: WARNA.redup,
    fontVariant: ["tabular-nums"],
  },
  kanan: { flexShrink: 1 },
  nilai: { fontWeight: TEBAL.semi },
  patokan: { fontWeight: TEBAL.semi, color: WARNA.teksKedua },
  kapsul: { paddingHorizontal: RUANG[1.5], paddingVertical: 1, borderRadius: SUDUT.bulat },
  persen: { ...HURUF.xs, fontWeight: TEBAL.semi, fontVariant: ["tabular-nums"] },
});
