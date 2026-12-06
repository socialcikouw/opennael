import { StyleSheet, Text, View } from "react-native";
import { Ikon } from "@/komponen/ui/ikon";
import { HURUF, RUANG, TEBAL, WARNA } from "@/tema";
import type { LangkahAlur } from "../inti/alur-sore";

/**
 * PENANDA ALUR SORE (6 Des 2026) — empat langkah di atas kartu Mutasi Kas:
 *
 *   ✓ ────── ✓ ────── ◉ ────── ○
 *   Absen   Menagih  Laporan  Kas Diterima
 *            30/30
 *
 * Selesai = bulat hijau bercentang, aktif = cincin terakota, belum = cincin kelabu; garis
 * di belakang langkah yang selesai ikut hijau.
 */
export function PenandaAlur({ langkah }: { langkah: readonly LangkahAlur[] }) {
  const ringkas = langkah
    .map(
      (l) =>
        `${l.label} ${l.status === "selesai" ? "selesai" : l.status === "aktif" ? "sekarang" : "belum"}`,
    )
    .join(", ");
  return (
    <View style={gaya.wadah} accessible accessibilityLabel={`Langkah sore: ${ringkas}`}>
      {langkah.map((l, i) => {
        const sebelum = langkah[i - 1];
        return (
          <View key={l.kunci} style={gaya.kolom}>
            <View style={gaya.jalur}>
              <View
                style={[
                  gaya.garis,
                  i === 0 ? gaya.tanpaGaris : null,
                  sebelum?.status === "selesai" ? gaya.garisSelesai : null,
                ]}
              />
              {l.status === "selesai" ? (
                <View style={[gaya.titik, gaya.titikSelesai]}>
                  <Ikon nama="check" ukuran={12} warna={WARNA.permukaan} tebal />
                </View>
              ) : (
                <View
                  style={[gaya.titik, l.status === "aktif" ? gaya.titikAktif : gaya.titikBelum]}
                >
                  {l.status === "aktif" ? <View style={gaya.inti} /> : null}
                </View>
              )}
              <View
                style={[
                  gaya.garis,
                  i === langkah.length - 1 ? gaya.tanpaGaris : null,
                  l.status === "selesai" ? gaya.garisSelesai : null,
                ]}
              />
            </View>
            <Text
              style={[
                gaya.label,
                l.status === "aktif" ? gaya.labelAktif : null,
                l.status === "belum" ? gaya.labelBelum : null,
              ]}
              numberOfLines={1}
            >
              {l.label}
            </Text>
            <Text style={gaya.keterangan} numberOfLines={1}>
              {l.keterangan ?? " "}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const UKURAN = 22;

const gaya = StyleSheet.create({
  wadah: { flexDirection: "row" },
  kolom: { flex: 1, alignItems: "center", gap: RUANG[1] },
  jalur: { flexDirection: "row", alignItems: "center", alignSelf: "stretch" },
  garis: { flex: 1, height: 2, backgroundColor: WARNA.garis },
  garisSelesai: { backgroundColor: WARNA.sukses },
  tanpaGaris: { backgroundColor: "transparent" },
  titik: {
    width: UKURAN,
    height: UKURAN,
    borderRadius: UKURAN / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  titikSelesai: { backgroundColor: WARNA.sukses },
  titikAktif: { borderWidth: 2, borderColor: WARNA.utama, backgroundColor: WARNA.permukaan },
  titikBelum: { borderWidth: 2, borderColor: WARNA.garisTegas, backgroundColor: WARNA.permukaan },
  inti: { width: 8, height: 8, borderRadius: 4, backgroundColor: WARNA.utama },
  label: { ...HURUF["2xs"], fontWeight: TEBAL.semi, color: WARNA.teks },
  labelAktif: { fontWeight: TEBAL.ekstra, color: WARNA.utama },
  labelBelum: { color: WARNA.redup },
  keterangan: {
    ...HURUF["2xs"],
    marginTop: -RUANG[1],
    color: WARNA.teksKedua,
    fontVariant: ["tabular-nums"],
  },
});
