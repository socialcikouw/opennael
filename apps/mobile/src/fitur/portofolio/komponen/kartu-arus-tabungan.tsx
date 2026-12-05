import { rupiah } from "@opennael/format";
import { StyleSheet, Text, View } from "react-native";
import { KapsulTerang } from "@/komponen/statistik/kapsul-terang";
import { Ikon } from "@/komponen/ui/ikon";
import { AKSEN, HURUF, RUANG, SUDUT, TEBAL, WARNA } from "@/tema";
import type { ArusTabunganVM, BarisArusVM } from "../inti/tabungan-portofolio";

/** "+Rp 1.500.000" / "−Rp 900.000" / "Rp 0". */
const bertanda = (n: number) => (n > 0 ? `+${rupiah(n)}` : n < 0 ? `−${rupiah(-n)}` : rupiah(0));
const warnaNilai = (n: number) => (n > 0 ? WARNA.sukses : n < 0 ? WARNA.bahaya : WARNA.redup);

/**
 * KARTU ARUS TABUNGAN BULAN INI (tab Tabungan Portofolio, 6 Des 2026):
 *
 *   [⇄] Arus Bulan Ini
 *       dibanding November 1–6
 *   Masuk                                   +Rp 1.500.000
 *   Potongan tabungan akad harian                 [↗ 20%]
 *   ───────────────────────────────────────────────────────
 *   Keluar · Ditarik · (Pembuka · Koreksi bila ada)
 *   ═══════════════════════════════════════════════════════
 *   Bersih bulan ini                          +Rp 700.000
 *
 * Nominal kanan bertanda & berwarna arah uang (masuk hijau, keluar merah); menyusut sendiri bila
 * puluhan miliar. Kapsul = bulan ini vs rentang sepadan bulan lalu.
 */
export function KartuArusTabungan({ vm }: { vm: ArusTabunganVM }) {
  return (
    <View style={gaya.kartu}>
      <View style={gaya.kepala}>
        <View style={[gaya.ikon, { backgroundColor: AKSEN.lembut }]}>
          <Ikon nama="arrow-left-right" ukuran={16} warna={AKSEN.teks} />
        </View>
        <View style={gaya.judulKolom}>
          <Text style={gaya.judul}>Arus Bulan Ini</Text>
          <Text style={gaya.sub}>{vm.pembanding}</Text>
        </View>
      </View>
      <View>
        {vm.baris.map((b, i) => (
          <Baris key={b.kunci} b={b} garis={i > 0} />
        ))}
      </View>
      <View style={gaya.bersih}>
        <Text style={gaya.bersihLabel}>Bersih bulan ini</Text>
        <View style={gaya.kanan}>
          <Text
            style={[gaya.bersihNilai, { color: warnaNilai(vm.bersih.nilai) }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
          >
            {bertanda(vm.bersih.nilai)}
          </Text>
          {vm.bersih.selisih ? <KapsulTerang s={vm.bersih.selisih} kecil /> : null}
        </View>
      </View>
    </View>
  );
}

function Baris({ b, garis }: { b: BarisArusVM; garis: boolean }) {
  return (
    <View style={[gaya.baris, garis ? gaya.garis : null]}>
      <View style={gaya.kiri}>
        <Text style={gaya.label}>{b.label}</Text>
        <Text style={gaya.ket}>{b.keterangan}</Text>
      </View>
      <View style={gaya.kanan}>
        <Text
          style={[gaya.nilai, { color: warnaNilai(b.nilai) }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
        >
          {bertanda(b.nilai)}
        </Text>
        {b.selisih ? <KapsulTerang s={b.selisih} kecil /> : null}
      </View>
    </View>
  );
}

const gaya = StyleSheet.create({
  kartu: {
    gap: RUANG[3],
    padding: RUANG[4],
    borderRadius: SUDUT.besar + 2,
    borderWidth: 1,
    borderColor: WARNA.garis,
    backgroundColor: WARNA.permukaan,
  },
  kepala: { flexDirection: "row", alignItems: "center", gap: RUANG[2.5] },
  ikon: {
    width: 32,
    height: 32,
    borderRadius: SUDUT.kecil + 2,
    alignItems: "center",
    justifyContent: "center",
  },
  judulKolom: { flex: 1 },
  judul: { ...HURUF.sm, fontWeight: TEBAL.tebal, color: WARNA.teks },
  sub: { ...HURUF["2xs"], color: WARNA.redup },
  baris: { flexDirection: "row", alignItems: "center", gap: RUANG[3], paddingVertical: RUANG[2.5] },
  garis: { borderTopWidth: 1, borderTopColor: WARNA.garis },
  kiri: { flexShrink: 0, maxWidth: "55%" },
  label: { ...HURUF.xs, fontWeight: TEBAL.semi, color: WARNA.teks },
  ket: { ...HURUF["2xs"], color: WARNA.redup },
  kanan: { flex: 1, alignItems: "flex-end", gap: RUANG[1] },
  nilai: { ...HURUF.sm, fontWeight: TEBAL.tebal, fontVariant: ["tabular-nums"] },
  bersih: {
    flexDirection: "row",
    alignItems: "center",
    gap: RUANG[3],
    paddingTop: RUANG[3],
    borderTopWidth: 2,
    borderTopColor: WARNA.garisTegas,
  },
  bersihLabel: { ...HURUF.sm, flexShrink: 0, fontWeight: TEBAL.tebal, color: WARNA.teks },
  bersihNilai: { ...HURUF.base, fontWeight: TEBAL.ekstra, fontVariant: ["tabular-nums"] },
});
