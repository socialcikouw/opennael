import { StyleSheet, Text, View } from "react-native";
import type { NamaIkon } from "@/komponen/ui/daftar-ikon";
import { Ikon } from "@/komponen/ui/ikon";
import { Tekan } from "@/komponen/ui/tekan";
import { HURUF, RUANG, SUDUT, TEBAL, WARNA } from "@/tema";

/**
 * AKSI CEPAT — kotak ketuk berikon di satu deret (Telepon · WhatsApp · Peta · Buku): satu
 * ketukan membuka aplikasinya. Keempatnya selalu tampil (29 Nov 2026); yang datanya kosong
 * (belum ada nomor HP / titik rumah) `mati`: pudar abu dan tak bisa diketuk.
 */
export function AksiCepat(props: {
  ikon: NamaIkon;
  label: string;
  /** Bacaan pembaca layar bila lebih panjang dari label (mis. memuat nomornya). */
  petunjuk?: string;
  /** Datanya kosong — tampil pudar, tak bisa diketuk. */
  mati?: boolean;
  onPress: () => void;
}) {
  const mati = props.mati ?? false;
  return (
    <Tekan
      onPress={props.onPress}
      disabled={mati}
      accessibilityRole="button"
      accessibilityLabel={props.petunjuk ?? props.label}
      accessibilityState={{ disabled: mati }}
      style={({ pressed }) => [gaya.kotak, mati ? gaya.mati : pressed ? gaya.ditekan : null]}
    >
      <View style={[gaya.lingkar, mati ? gaya.lingkarMati : null]}>
        <Ikon nama={props.ikon} ukuran={20} warna={mati ? WARNA.samar : WARNA.utama} />
      </View>
      <Text style={[gaya.label, mati ? gaya.labelMati : null]}>{props.label}</Text>
    </Tekan>
  );
}

const gaya = StyleSheet.create({
  kotak: {
    flex: 1,
    alignItems: "center",
    gap: RUANG[2],
    paddingVertical: RUANG[3],
    borderRadius: SUDUT.besar,
    borderWidth: 1,
    borderColor: WARNA.garis,
    backgroundColor: WARNA.permukaan,
  },
  ditekan: { opacity: 0.7 },
  mati: { opacity: 0.6 },
  lingkarMati: { backgroundColor: WARNA.isiNetral },
  labelMati: { color: WARNA.samar },
  lingkar: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: SUDUT.bulat,
    backgroundColor: WARNA.utamaLembut,
  },
  label: { ...HURUF.sm, fontWeight: TEBAL.semi, color: WARNA.teksTombol },
});
