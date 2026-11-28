import { memo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { AKSEN, HURUF, RUANG, SUDUT, TEBAL, WARNA } from "@/tema";
import { type BarisRiwayat, type KategoriSel, LABEL_HARI, type Sel } from "../inti/berkas";

const WARNA_SEL: Record<KategoriSel, string> = {
  bayar: WARNA.teks,
  libur: WARNA.bahaya,
  gulung: AKSEN.teks,
  lunas: AKSEN.teks,
  liburKantor: WARNA.samar,
  bolos: WARNA.samar,
  hampa: "transparent",
};

/**
 * Grid setoran SEUMUR pinjaman — rupa grid kartu tagih (nampan abu, judul hari, sel teks),
 * ditambah label bulan di atas pekan pertama tiap bulan. Nomor kiri = pekan ke- sejak akad.
 */
export const GridRiwayat = memo(function GridRiwayat(props: { baris: readonly BarisRiwayat[] }) {
  return (
    <View style={gaya.nampan}>
      <View style={gaya.baris}>
        <Text style={[gaya.nomor, gaya.judul]}>P</Text>
        {LABEL_HARI.map((hari) => (
          <Text key={hari} style={[gaya.judul, gaya.kolom]}>
            {hari}
          </Text>
        ))}
      </View>
      {props.baris.map((b) => (
        <View key={b.nomor}>
          {b.judul ? <Text style={gaya.bulan}>{b.judul}</Text> : null}
          <View style={[gaya.baris, b.berjalan ? gaya.barisBerjalan : null]}>
            <Text style={[gaya.nomor, b.berjalan ? gaya.nomorBerjalan : null]}>{b.nomor}</Text>
            {b.sel.map((sel, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: kolom tetap Senin–Sabtu
              <SelRiwayat key={i} sel={sel} />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
});

function SelRiwayat({ sel }: { sel: Sel }) {
  if (sel.teks === "" && !sel.hariIni) return <View style={gaya.kolom} />;
  return (
    <View style={gaya.kolom}>
      <Text
        numberOfLines={1}
        style={[
          gaya.nilai,
          { color: WARNA_SEL[sel.kategori] },
          sel.hariIni ? [gaya.pil, { backgroundColor: AKSEN.lembut }] : null,
        ]}
      >
        {sel.teks}
      </Text>
    </View>
  );
}

const gaya = StyleSheet.create({
  nampan: { padding: RUANG[1], borderRadius: SUDUT.sedang, backgroundColor: WARNA.isiNetral },
  baris: {
    flexDirection: "row",
    alignItems: "center",
    height: 18,
    paddingHorizontal: RUANG[1],
    borderRadius: SUDUT.kecil,
  },
  barisBerjalan: { backgroundColor: WARNA.permukaan },
  bulan: {
    ...HURUF["4xs"],
    paddingTop: RUANG[1.5],
    paddingBottom: RUANG[0.5],
    paddingHorizontal: RUANG[1],
    fontWeight: TEBAL.ekstra,
    letterSpacing: 0.6,
    textTransform: "uppercase",
    color: AKSEN.teks,
  },
  judul: {
    ...HURUF["4xs"],
    fontWeight: TEBAL.tebal,
    letterSpacing: 0.4,
    textTransform: "uppercase",
    textAlign: "center",
    color: WARNA.samar,
  },
  nomor: {
    ...HURUF["3xs"],
    width: 18,
    fontWeight: TEBAL.semi,
    textAlign: "center",
    color: WARNA.samar,
    fontVariant: ["tabular-nums"],
  },
  nomorBerjalan: { color: WARNA.teksKedua },
  kolom: { flex: 1, alignItems: "center" },
  nilai: {
    ...HURUF["3xs"],
    fontWeight: TEBAL.semi,
    textAlign: "center",
    fontVariant: ["tabular-nums"],
  },
  pil: {
    minWidth: 30,
    paddingHorizontal: RUANG[1.5],
    paddingVertical: 1,
    borderRadius: SUDUT.bulat,
    overflow: "hidden",
  },
});
