import { rupiah } from "@opennael/format";
import { StyleSheet, Text, View } from "react-native";
import { Ikon } from "@/komponen/ui/ikon";
import { Tekan } from "@/komponen/ui/tekan";
import { HURUF, RUANG, SUDUT, TEBAL, WARNA } from "@/tema";
import type { KelompokRincian } from "./tipe";

/**
 * KARTU RINCIAN PER KELOMPOK (6 Des 2026; Rincian Ringkasan per bulan & Rincian Hari Ini
 * Mutasi Kas) — kartu terang: tiap kelompok judul kecil (+ keterangan, mis. "12 setoran") lalu
 * baris label kiri · nominal rata kanan, dipisah garis; baris `kurang` dicetak "−Rp …". Kelompok
 * ber-`onBuka` bisa diketuk (chevron di judul) → mis. daftar per nasabah. Nominal menyusut
 * sendiri bila puluhan miliar.
 */
export function KartuRincianKelompok({
  kelompok,
  onBuka,
}: {
  kelompok: readonly KelompokRincian[];
  /** Kelompok yang bisa diketuk (menurut `kelompok.kunci`); tanpa = tak bisa diketuk. */
  onBuka?: (kunci: string) => void;
}) {
  return (
    <View style={gaya.kartu}>
      {kelompok.map((k, i) => (
        <Tekan
          key={k.judul}
          disabled={!k.bisaDibuka || !onBuka}
          onPress={() => onBuka?.(k.kunci ?? k.judul)}
          accessibilityRole={k.bisaDibuka ? "button" : undefined}
          style={({ pressed }) => [
            gaya.kelompok,
            i > 0 ? gaya.garis : null,
            pressed && k.bisaDibuka ? gaya.ditekan : null,
          ]}
        >
          <View style={gaya.kepala}>
            <Text style={gaya.judul}>{k.judul.toUpperCase()}</Text>
            {k.keterangan ? <Text style={gaya.keterangan}>{k.keterangan}</Text> : null}
            {k.bisaDibuka && onBuka ? (
              <Ikon nama="chevron-right" ukuran={14} warna={WARNA.redup} />
            ) : null}
          </View>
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
        </Tekan>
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
  kepala: { flexDirection: "row", alignItems: "center", gap: RUANG[1.5], marginBottom: RUANG[0.5] },
  judul: { ...HURUF["2xs"], fontWeight: TEBAL.ekstra, letterSpacing: 0.8, color: WARNA.redup },
  keterangan: { ...HURUF["2xs"], flex: 1, color: WARNA.redup },
  ditekan: { opacity: 0.6 },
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
