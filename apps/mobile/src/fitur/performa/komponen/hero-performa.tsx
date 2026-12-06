import { StyleSheet, Text, View } from "react-native";
import { KapsulTerang } from "@/komponen/statistik/kapsul-terang";
import { KapsulTingkat } from "@/komponen/statistik/kapsul-tingkat";
import { tingkatDari } from "@/komponen/statistik/tingkat";
import { WARNA_TINGKAT } from "@/komponen/statistik/warna-tingkat";
import { HURUF, RUANG, SUDUT, TEBAL, WARNA } from "@/tema";
import type { bandingKinerja } from "../inti/performa";
import { Cincin } from "./cincin";

const UKURAN_CINCIN = 116;

/**
 * KARTU UTAMA PERFORMA (rupa aplikasi lama) — cincin rata-rata persentase bulan itu,
 * lencana tingkat, dan rata-rata tagihan murni per hari tagih. Latar kartu = semburat
 * tingkat: warnanya terbaca sebelum angkanya.
 */
export function HeroPerforma(props: {
  /** "Rata-rata bulan ini · Harian". */
  overline: string;
  persen: number | null;
  /** Angka pendamping (rupiah rata-rata murni, atau "tepat dari wajib") + keterangannya. */
  ringkas: { angka: string; satuan: string };
  catatan: string;
  /** Kinerja vs bulan sebelumnya (poin) + rata-rata bulan itu; null = tak dibandingkan. */
  banding?: { vm: NonNullable<ReturnType<typeof bandingKinerja>>; lalu: number } | null;
}) {
  const t = tingkatDari(props.persen);
  const w = WARNA_TINGKAT[t.kunci];
  return (
    <View style={[gaya.kartu, { backgroundColor: w.lembut }]}>
      <View style={gaya.kepala}>
        <Text style={gaya.overline} numberOfLines={1}>
          {props.overline.toUpperCase()}
        </Text>
        <KapsulTingkat kunci={t.kunci} teks={t.label} />
      </View>

      <View style={gaya.tengah}>
        <Cincin isi={(props.persen ?? 0) / 100} ukuran={UKURAN_CINCIN} tebal={12} warna={w.isi}>
          <Text style={[gaya.persen, { color: w.teks }]} numberOfLines={1} adjustsFontSizeToFit>
            {props.persen === null ? "—" : `${Math.round(props.persen)}%`}
          </Text>
          <Text style={gaya.subCincin}>kinerja</Text>
        </Cincin>
        <View style={gaya.kolom}>
          <Text style={gaya.angka} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
            {props.ringkas.angka}
          </Text>
          <Text style={gaya.satuan}>{props.ringkas.satuan}</Text>
        </View>
      </View>

      {props.banding ? (
        <View style={gaya.banding}>
          <KapsulTerang
            s={{
              arah: props.banding.vm.arah,
              nada: props.banding.vm.nada,
              persen: `${props.banding.vm.poin} poin`,
              teks: "",
              besaran: "",
            }}
          />
          <Text style={gaya.bandingTeks}>
            {props.banding.vm.arah === "tetap"
              ? "Kinerja tetap"
              : `Kinerja ${props.banding.vm.arah} ${props.banding.vm.poin} poin`}{" "}
            dibanding bulan lalu ({Math.round(props.banding.lalu)}%)
          </Text>
        </View>
      ) : null}

      <Text style={gaya.catatan}>{props.catatan}</Text>
    </View>
  );
}

const gaya = StyleSheet.create({
  kartu: { gap: RUANG[3], padding: RUANG[5], borderRadius: SUDUT.lebar },
  kepala: { flexDirection: "row", alignItems: "center", gap: RUANG[2.5] },
  overline: {
    ...HURUF["2xs"],
    flex: 1,
    fontWeight: TEBAL.tebal,
    letterSpacing: 0.8,
    color: WARNA.teksKedua,
  },
  tengah: { flexDirection: "row", alignItems: "center", gap: RUANG[4] },
  persen: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: TEBAL.ekstra,
    letterSpacing: -0.8,
    maxWidth: UKURAN_CINCIN - 30,
    fontVariant: ["tabular-nums"],
  },
  subCincin: { ...HURUF["2xs"], marginTop: -2, fontWeight: TEBAL.semi, color: WARNA.teksKedua },
  kolom: { flex: 1, minWidth: 0 },
  angka: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: TEBAL.ekstra,
    letterSpacing: -0.6,
    color: WARNA.teks,
    fontVariant: ["tabular-nums"],
  },
  satuan: { ...HURUF.xs, marginTop: RUANG[0.5], color: WARNA.teksKedua },
  catatan: { ...HURUF.xs, color: WARNA.teksKedua },
  banding: { flexDirection: "row", alignItems: "center", gap: RUANG[2] },
  bandingTeks: { ...HURUF.xs, flex: 1, fontWeight: TEBAL.semi, color: WARNA.teks },
});
