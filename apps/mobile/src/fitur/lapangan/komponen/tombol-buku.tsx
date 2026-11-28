import { StyleSheet, Text, View } from "react-native";
import { Ikon } from "@/komponen/ui/ikon";
import { Tekan } from "@/komponen/ui/tekan";
import { AKSEN, HURUF, RUANG, SUDUT, TEBAL, WARNA } from "@/tema";

/**
 * Pintu ke BUKU nasabah (29 Nov 2026, pengganti daftar kartu pinjaman di Detail Nasabah):
 * satu baris ketuk — ikon, "Buku Pinjaman", banyaknya pinjaman — membuka berkas nasabah
 * (karusel kartu semua pinjaman + grid setoran seumur pinjaman).
 */
export function TombolBuku(props: { jumlah: number | null; onPress: () => void }) {
  const isi =
    props.jumlah === null
      ? "Riwayat semua pinjaman & setoran"
      : props.jumlah === 0
        ? "Belum ada pinjaman"
        : `${props.jumlah} pinjaman · riwayat setoran seumur pinjaman`;
  return (
    <Tekan
      onPress={props.onPress}
      accessibilityRole="button"
      accessibilityLabel={`Buka buku pinjaman. ${isi}`}
      style={({ pressed }) => [gaya.baris, pressed ? gaya.ditekan : null]}
    >
      <View style={gaya.lingkar}>
        <Ikon nama="file-text" ukuran={20} warna={AKSEN.teks} />
      </View>
      <View style={gaya.teks}>
        <Text style={gaya.judul}>Buku Pinjaman</Text>
        <Text style={gaya.isi} numberOfLines={1}>
          {isi}
        </Text>
      </View>
      <Ikon nama="chevron-right" ukuran={18} warna={WARNA.samar} />
    </Tekan>
  );
}

const gaya = StyleSheet.create({
  baris: {
    flexDirection: "row",
    alignItems: "center",
    gap: RUANG[3],
    padding: RUANG[3],
    borderRadius: SUDUT.besar,
    borderWidth: 1,
    borderColor: WARNA.garis,
    backgroundColor: WARNA.permukaan,
  },
  ditekan: { opacity: 0.8 },
  lingkar: {
    width: 40,
    height: 40,
    borderRadius: SUDUT.bulat,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: AKSEN.lembut,
  },
  teks: { flex: 1, minWidth: 0, gap: 1 },
  judul: { ...HURUF.base, fontWeight: TEBAL.tebal, color: WARNA.teks },
  isi: { ...HURUF.xs, color: WARNA.redup },
});
