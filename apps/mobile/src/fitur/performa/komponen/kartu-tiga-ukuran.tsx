import type { JenisPinjaman } from "@opennael/domain";
import { LABEL_JENIS } from "@opennael/format";
import { StyleSheet, Text, View } from "react-native";
import { KapsulTingkat } from "@/komponen/statistik/kapsul-tingkat";
import { tingkatDari } from "@/komponen/statistik/tingkat";
import { WARNA_TINGKAT } from "@/komponen/statistik/warna-tingkat";
import { Ikon } from "@/komponen/ui/ikon";
import { Tekan } from "@/komponen/ui/tekan";
import { HURUF, RUANG, SUDUT, TEBAL, WARNA } from "@/tema";
import { type RingkasPerforma, ringkasUkuran } from "../inti/performa";

/**
 * PIL SEMUA = TIGA UKURAN BERDAMPINGAN (6 Des 2026, pilihan pemilik; aturan-usaha N4): Harian
 * (persen tagihan murni, rupiah), Mingguan (tepat hari tagih, orang), Tempoan (lunas tepat
 * jatuh tempo, orang) — satuannya beda, jadi tak dijumlah. Latar semburat tingkat; ketuk kartu =
 * pil jenis itu (kalender & grafik ada di sana).
 */
export function KartuTigaUkuran(props: {
  ukuran: readonly { jenis: JenisPinjaman; p: RingkasPerforma | null }[];
  onPilih: (jenis: JenisPinjaman) => void;
}) {
  return (
    <View style={gaya.tumpuk}>
      {props.ukuran.map(({ jenis, p }) => {
        const t = tingkatDari(p?.rataRata ?? null);
        const w = WARNA_TINGKAT[t.kunci];
        const r = p ? ringkasUkuran(p, jenis) : null;
        return (
          <Tekan
            key={jenis}
            onPress={() => props.onPilih(jenis)}
            accessibilityRole="button"
            accessibilityLabel={`${LABEL_JENIS[jenis]}, ${r?.nama ?? ""}, ${p?.rataRata ?? "belum ada"} persen. Ketuk untuk rincian.`}
            style={({ pressed }) => [
              gaya.kartu,
              { backgroundColor: w.lembut },
              pressed ? gaya.ditekan : null,
            ]}
          >
            <View style={gaya.kepala}>
              <Text style={gaya.jenis}>{LABEL_JENIS[jenis].toUpperCase()}</Text>
              <Text style={gaya.nama} numberOfLines={1}>
                · {r?.nama ?? "Memuat…"}
              </Text>
              <Ikon nama="chevron-right" ukuran={16} warna={WARNA.redup} />
            </View>
            <View style={gaya.baris}>
              <Text style={[gaya.persen, { color: w.teks }]}>
                {p?.rataRata == null ? "—" : `${p.rataRata}%`}
              </Text>
              <KapsulTingkat kunci={t.kunci} teks={t.label} kecil />
              <View style={gaya.kanan}>
                <Text style={gaya.angka} numberOfLines={1} adjustsFontSizeToFit>
                  {r?.angka ?? "—"}
                </Text>
                <Text style={gaya.satuan} numberOfLines={2}>
                  {r?.satuan ?? ""}
                </Text>
              </View>
            </View>
          </Tekan>
        );
      })}
    </View>
  );
}

const gaya = StyleSheet.create({
  tumpuk: { gap: RUANG[3] },
  kartu: { gap: RUANG[2], padding: RUANG[4], borderRadius: SUDUT.besar + 2 },
  ditekan: { opacity: 0.85 },
  kepala: { flexDirection: "row", alignItems: "center", gap: RUANG[1] },
  jenis: { ...HURUF["2xs"], fontWeight: TEBAL.ekstra, letterSpacing: 0.8, color: WARNA.teks },
  nama: { ...HURUF["2xs"], flex: 1, fontWeight: TEBAL.semi, color: WARNA.teksKedua },
  baris: { flexDirection: "row", alignItems: "center", gap: RUANG[2.5] },
  persen: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: TEBAL.ekstra,
    letterSpacing: -0.6,
    fontVariant: ["tabular-nums"],
  },
  kanan: { flex: 1, minWidth: 0, alignItems: "flex-end" },
  angka: { ...HURUF.sm, fontWeight: TEBAL.tebal, color: WARNA.teks, fontVariant: ["tabular-nums"] },
  satuan: { ...HURUF["3xs"], textAlign: "right", color: WARNA.teksKedua },
});
