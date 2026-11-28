import type { Peristiwa } from "@opennael/contracts";
import { LABEL_STATUS_PINJAMAN } from "@opennael/format";
import { memo, useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ikon } from "@/komponen/ui/ikon";
import { AKSEN, HURUF, RUANG, SUDUT, TEBAL, WARNA } from "@/tema";
import {
  type KalenderBerkas,
  type KartuBerkasVM,
  type StatusPinjaman,
  susunGridRiwayat,
} from "../inti/berkas";
import { GridRiwayat } from "./grid-riwayat";

/** Rupa status: hidup berwarna arti (berjalan hijau, macet merah), yang selesai netral. */
export const RUPA_STATUS: Record<StatusPinjaman, { latar: string; teks: string; titik: string }> = {
  berjalan: { latar: WARNA.suksesLembut, teks: WARNA.sukses, titik: WARNA.sukses },
  macet: { latar: WARNA.bahayaLembut, teks: WARNA.bahayaTeks, titik: WARNA.bahaya },
  lunas: { latar: WARNA.isiNetral, teks: WARNA.teksKedua, titik: WARNA.samar },
  digulung: { latar: WARNA.isiNetral, teks: WARNA.teksKedua, titik: WARNA.samar },
  diputihkan: { latar: WARNA.isiNetral, teks: WARNA.redup, titik: WARNA.samar },
  batal: { latar: WARNA.isiNetral, teks: WARNA.redup, titik: WARNA.samar },
};

/**
 * Kartu SATU pinjaman di karusel berkas:
 *
 *   (3)  PINJAMAN KE-3                        [Lunas]
 *        Harian · Rp 1.000.000
 *   ▢ 12 Okt 26 → 8 Nov 26              Angsuran 25/25
 *   ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓  (kemajuan, harian & mingguan)
 *   grid setoran seumur pinjaman, berlabel bulan
 *   Pokok │ Angsuran │ Kembali │ Saldo
 *
 * Gridnya disusun di sini (memo) dari peristiwa pinjaman ini + kalender kantor.
 */
export const KartuBerkas = memo(function KartuBerkas(props: {
  vm: KartuBerkasVM;
  peristiwa: readonly Peristiwa[];
  kalender: KalenderBerkas;
  hariIni: string;
  lebar: number;
}) {
  const { vm } = props;
  const rupa = RUPA_STATUS[vm.status];
  const baris = useMemo(
    () => susunGridRiwayat(vm.pinjaman, props.peristiwa, props.kalender, props.hariIni),
    [vm.pinjaman, props.peristiwa, props.kalender, props.hariIni],
  );
  const persen = vm.kemajuan ? Math.min(1, vm.kemajuan.ke / vm.kemajuan.dari) : 0;
  const isiBar =
    vm.status === "macet" ? WARNA.bahaya : vm.status === "berjalan" ? AKSEN.isi : WARNA.garisTegas;

  return (
    <View style={[gaya.kartu, { width: props.lebar }]}>
      <View style={gaya.kepala}>
        <View style={gaya.lingkaran}>
          <Text style={gaya.lingkaranTeks}>{vm.pinjamanKe}</Text>
        </View>
        <View style={gaya.kepalaTeks}>
          <Text style={gaya.overline}>Pinjaman ke-{vm.pinjamanKe}</Text>
          <Text style={gaya.judul} numberOfLines={1}>
            {vm.judul}
          </Text>
        </View>
        <View style={[gaya.lencana, { backgroundColor: rupa.latar }]}>
          <Text style={[gaya.lencanaTeks, { color: rupa.teks }]}>
            {LABEL_STATUS_PINJAMAN[vm.status]}
          </Text>
        </View>
      </View>

      <View style={gaya.rentang}>
        <Ikon nama="calendar" ukuran={13} warna={WARNA.redup} />
        <Text style={gaya.rentangTeks} numberOfLines={1}>
          {vm.rentang}
        </Text>
        {vm.kemajuan ? (
          <Text style={gaya.angsuranTeks}>
            Angsuran{" "}
            <Text style={gaya.angsuranTegas}>
              {vm.kemajuan.ke}/{vm.kemajuan.dari}
            </Text>
          </Text>
        ) : null}
      </View>
      {vm.kemajuan ? (
        <View style={gaya.bar}>
          <View style={[gaya.barIsi, { width: `${persen * 100}%`, backgroundColor: isiBar }]} />
        </View>
      ) : null}

      {baris.length > 0 ? <GridRiwayat baris={baris} /> : null}

      <View style={gaya.angka}>
        {vm.angka.map((a, i) => (
          <View key={a.label} style={[gaya.kolomAngka, i > 0 ? gaya.pemisah : null]}>
            <Text style={gaya.labelAngka} numberOfLines={1}>
              {a.label}
            </Text>
            <Text
              style={[
                gaya.nilaiAngka,
                a.label === "Saldo" && vm.status === "macet" ? { color: WARNA.bahayaTeks } : null,
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
            >
              {a.nilai}
            </Text>
          </View>
        ))}
      </View>

      {vm.salinan ? (
        <Text style={gaya.catatan}>
          Disalin dari buku lama — setoran sebelum disalin tidak tercatat di sini.
        </Text>
      ) : null}
    </View>
  );
});

const gaya = StyleSheet.create({
  kartu: {
    gap: RUANG[3],
    padding: RUANG[4],
    borderRadius: SUDUT.besar + 2,
    borderWidth: 1,
    borderColor: WARNA.garis,
    backgroundColor: WARNA.permukaan,
  },
  kepala: { flexDirection: "row", alignItems: "center", gap: RUANG[3] },
  lingkaran: {
    width: 40,
    height: 40,
    borderRadius: SUDUT.bulat,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: AKSEN.lembut,
    borderWidth: 1,
    borderColor: WARNA.utamaGaris,
  },
  lingkaranTeks: {
    ...HURUF.lg,
    fontWeight: TEBAL.ekstra,
    color: AKSEN.teks,
    fontVariant: ["tabular-nums"],
  },
  kepalaTeks: { flex: 1, minWidth: 0, gap: 1 },
  overline: {
    ...HURUF["3xs"],
    fontWeight: TEBAL.tebal,
    letterSpacing: 0.6,
    textTransform: "uppercase",
    color: WARNA.redup,
  },
  judul: { ...HURUF.base, fontWeight: TEBAL.tebal, color: WARNA.teks },
  lencana: {
    paddingHorizontal: RUANG[2.5],
    paddingVertical: RUANG[0.5],
    borderRadius: SUDUT.bulat,
  },
  lencanaTeks: { ...HURUF["2xs"], fontWeight: TEBAL.ekstra },
  rentang: { flexDirection: "row", alignItems: "center", gap: RUANG[1.5] },
  rentangTeks: {
    ...HURUF.xs,
    flex: 1,
    fontWeight: TEBAL.semi,
    color: WARNA.teksKedua,
    fontVariant: ["tabular-nums"],
  },
  angsuranTeks: { ...HURUF.xs, color: WARNA.redup, fontVariant: ["tabular-nums"] },
  angsuranTegas: { fontWeight: TEBAL.ekstra, color: WARNA.teks },
  bar: {
    height: 6,
    marginTop: -RUANG[1],
    borderRadius: SUDUT.bulat,
    backgroundColor: WARNA.isiNetral,
    overflow: "hidden",
  },
  barIsi: { height: "100%", borderRadius: SUDUT.bulat },
  angka: {
    flexDirection: "row",
    paddingTop: RUANG[3],
    borderTopWidth: 1,
    borderTopColor: WARNA.garis,
  },
  kolomAngka: { flex: 1, minWidth: 0, alignItems: "center", gap: 2, paddingHorizontal: RUANG[1] },
  pemisah: { borderLeftWidth: 1, borderLeftColor: WARNA.garis },
  labelAngka: { ...HURUF["3xs"], fontWeight: TEBAL.semi, color: WARNA.redup },
  nilaiAngka: {
    ...HURUF.xs,
    fontWeight: TEBAL.ekstra,
    color: WARNA.teks,
    fontVariant: ["tabular-nums"],
  },
  catatan: { ...HURUF["2xs"], color: WARNA.redup, textAlign: "center" },
});
