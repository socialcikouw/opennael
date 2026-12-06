import { rupiah } from "@opennael/format";
import { StyleSheet, Text, View } from "react-native";
import { HURUF, RUANG, SUDUT, TEBAL, WARNA } from "@/tema";
import type { KelompokRincian } from "../inti/rincian-ringkasan";

/**
 * KARTU RINCIAN RINGKASAN (6 Des 2026) — kartu terang di bawah Droping: tiap jenis satu
 * kelompok (judul kecil + baris label kiri, nominal rata kanan), dipisah garis; Tabungan
 * Keluar dicetak "−Rp …". Nominal menyusut sendiri bila puluhan miliar.
 */
export function KartuRincianBulan({ kelompok }: { kelompok: readonly KelompokRincian[] }) {
  return (
    <View style={gaya.kartu}>
      {kelompok.map((k, i) => (
        <View key={k.judul} style={[gaya.kelompok, i > 0 ? gaya.garis : null]}>
          <Text style={gaya.judul}>{k.judul.toUpperCase()}</Text>
          {k.baris.map((b) => (
            <View key={b.label} style={gaya.baris}>
              <Text style={[gaya.label, b.utama ? gaya.labelUtama : null]} numberOfLines={1}>
                {b.label}
              </Text>
              <Text
                style={[gaya.nilai, b.utama ? gaya.nilaiUtama : null]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
              >
                {b.kurang && b.nilai > 0 ? `−${rupiah(b.nilai)}` : rupiah(b.nilai)}
              </Text>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

const gaya = StyleSheet.create({
  kartu: {
    paddingHorizontal: RUANG[4],
    paddingVertical: RUANG[1],
    borderRadius: SUDUT.besar + 2,
    borderWidth: 1,
    borderColor: WARNA.garis,
    backgroundColor: WARNA.permukaan,
  },
  kelompok: { gap: RUANG[1], paddingVertical: RUANG[3] },
  garis: { borderTopWidth: 1, borderTopColor: WARNA.garis },
  judul: {
    ...HURUF["2xs"],
    fontWeight: TEBAL.ekstra,
    letterSpacing: 0.8,
    color: WARNA.redup,
    marginBottom: RUANG[0.5],
  },
  baris: { flexDirection: "row", alignItems: "center", gap: RUANG[3] },
  label: { ...HURUF.xs, flexShrink: 0, maxWidth: "60%", color: WARNA.teksKedua },
  labelUtama: { fontWeight: TEBAL.semi, color: WARNA.teks },
  nilai: {
    ...HURUF.xs,
    flex: 1,
    textAlign: "right",
    color: WARNA.teksKedua,
    fontVariant: ["tabular-nums"],
  },
  nilaiUtama: { fontWeight: TEBAL.tebal, color: WARNA.teks },
});
