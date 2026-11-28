import type { Peristiwa } from "@opennael/contracts";
import { LABEL_STATUS_PINJAMAN, rupiah } from "@opennael/format";
import { memo, useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { AKSEN, HURUF, RUANG, SUDUT, TEBAL, WARNA } from "@/tema";
import {
  type KalenderBerkas,
  type KartuBerkasVM,
  type StatusPinjaman,
  susunGridRiwayat,
} from "../inti/berkas";
import { GridRiwayat } from "./grid-riwayat";

/** Rupa status: hidup berwarna arti (berjalan hijau, macet merah), yang selesai netral. */
export const RUPA_STATUS: Record<StatusPinjaman, { teks: string; titik: string }> = {
  berjalan: { teks: WARNA.sukses, titik: WARNA.sukses },
  macet: { teks: WARNA.bahayaTeks, titik: WARNA.bahaya },
  lunas: { teks: WARNA.teksKedua, titik: WARNA.samar },
  digulung: { teks: WARNA.teksKedua, titik: WARNA.samar },
  diputihkan: { teks: WARNA.redup, titik: WARNA.samar },
  batal: { teks: WARNA.redup, titik: WARNA.samar },
};

const TINGGI_LINGKARAN = 32;

/**
 * Kartu SATU pinjaman di karusel berkas — susunan kartu Kerja (29 Nov 2026, permintaan
 * pemilik):
 *
 *   (12) budi                              Berjalan
 *        KEBON KOPI 1 Okt 26 • 14.10
 *   grid setoran seumur pinjaman, berlabel bulan
 *                  Sisa Saldo                 ← lunas / digulung: "Digulung pada
 *                  Rp 750.000                    Jumat, 20 Okt 26 • 10.40 / ketika angsuran ke-16"
 *   Pokok [HARIAN 25×]                 Angsuran
 *   Rp 1.000.000                       Rp 50.000
 *
 * Lingkaran = angsuran yang sudah lunas (pekat terakota selama pinjaman hidup, abu bila
 * diputihkan); lunas & digulung berisi huruf jenis H/M/T (hitam hangat, huruf coral) —
 * angsuran ke-nya sudah ada di keterangan penutup. Gridnya disusun di sini (memo) dari
 * peristiwa pinjaman ini + kalender kantor.
 */
export const KartuBerkas = memo(function KartuBerkas(props: {
  vm: KartuBerkasVM;
  peristiwa: readonly Peristiwa[];
  kalender: KalenderBerkas;
  hariIni: string;
  lebar: number;
}) {
  const { vm } = props;
  const hidup = vm.status === "berjalan" || vm.status === "macet";
  const baris = useMemo(
    () => susunGridRiwayat(vm.pinjaman, props.peristiwa, props.kalender, props.hariIni),
    [vm.pinjaman, props.peristiwa, props.kalender, props.hariIni],
  );

  return (
    <View style={[gaya.kartu, { width: props.lebar }]}>
      <View style={gaya.kepala}>
        {/* Lunas / digulung: angsuran ke- sudah ada di keterangan penutup — lingkaran berisi
            huruf jenis (H/M/T), hitam hangat berhuruf coral supaya mencolok. */}
        <View
          style={[
            gaya.lingkaran,
            vm.penutup ? gaya.lingkaranJenis : hidup ? gaya.lingkaranHidup : gaya.lingkaranSelesai,
          ]}
        >
          <Text
            style={[
              gaya.lingkaranTeks,
              { color: vm.penutup ? AKSEN.isi : hidup ? AKSEN.teksIsi : WARNA.teksKedua },
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
          >
            {vm.penutup ? vm.pinjaman.jenis.charAt(0).toUpperCase() : vm.angsuranKe}
          </Text>
        </View>
        <View style={gaya.kolomNama}>
          <View style={gaya.barisNama}>
            <Text style={gaya.nama} numberOfLines={1}>
              {vm.nama}
            </Text>
            <Text style={[gaya.status, { color: RUPA_STATUS[vm.status].teks }]}>
              {LABEL_STATUS_PINJAMAN[vm.status]}
            </Text>
          </View>
          <Text style={gaya.akad} numberOfLines={1}>
            <Text style={gaya.kampung}>{vm.kampung}</Text> {vm.akadTeks}
          </Text>
        </View>
      </View>

      {baris.length > 0 ? <GridRiwayat baris={baris} /> : null}

      {vm.penutup ? (
        // Lunas / digulung: Sisa Saldo Rp 0 tak berarti — tampilkan kapan & di angsuran ke berapa.
        <View style={gaya.saldo}>
          <Text style={gaya.saldoLabel}>{vm.penutup.judul}</Text>
          <Text style={gaya.penutupWaktu} numberOfLines={1}>
            {vm.penutup.waktu}
          </Text>
          {vm.penutup.angsuranKe !== null ? (
            <Text style={gaya.penutupKe}>
              ketika angsuran <Text style={gaya.penutupKeTegas}>ke-{vm.penutup.angsuranKe}</Text>
            </Text>
          ) : null}
        </View>
      ) : (
        <View style={gaya.saldo}>
          <Text style={gaya.saldoLabel}>Sisa Saldo</Text>
          <Text
            style={[gaya.saldoNilai, vm.status === "macet" ? { color: WARNA.bahayaTeks } : null]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
          >
            {rupiah(vm.saldo)}
          </Text>
        </View>
      )}

      <View style={gaya.bawah}>
        <View style={gaya.kolomKiri}>
          {/* Jenis pinjaman berlencana kecil di samping label Pokok (29 Nov 2026). */}
          <View style={gaya.barisPokok}>
            <Text style={gaya.label}>Pokok</Text>
            <Text style={gaya.jenis}>{vm.jenisTeks}</Text>
          </View>
          <Text style={gaya.nilai} numberOfLines={1}>
            {rupiah(vm.pokok)}
          </Text>
        </View>
        <View style={gaya.kolomKanan}>
          <Text style={gaya.label}>{vm.labelAngsuran}</Text>
          <Text style={gaya.nilai} numberOfLines={1}>
            {rupiah(vm.angsuran)}
          </Text>
        </View>
      </View>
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
  kepala: { flexDirection: "row", alignItems: "center", gap: RUANG[2] },
  lingkaran: {
    minWidth: TINGGI_LINGKARAN,
    height: TINGGI_LINGKARAN,
    paddingHorizontal: RUANG[1.5],
    borderRadius: SUDUT.bulat,
    alignItems: "center",
    justifyContent: "center",
  },
  lingkaranHidup: { backgroundColor: AKSEN.isi },
  lingkaranSelesai: { backgroundColor: WARNA.isiNetralTegas },
  lingkaranJenis: { backgroundColor: WARNA.latarSorot },
  lingkaranTeks: { ...HURUF.base, fontWeight: TEBAL.ekstra, fontVariant: ["tabular-nums"] },
  kolomNama: { flex: 1, minWidth: 0 },
  barisNama: { flexDirection: "row", alignItems: "center", gap: RUANG[2] },
  nama: {
    ...HURUF.base,
    flex: 1,
    lineHeight: 20,
    fontWeight: TEBAL.tebal,
    color: WARNA.teks,
  },
  status: { ...HURUF.xs, fontWeight: TEBAL.ekstra },
  akad: { ...HURUF["3xs"], color: WARNA.redup, fontVariant: ["tabular-nums"] },
  kampung: { fontWeight: TEBAL.tebal, letterSpacing: 0.3, color: WARNA.teksKedua },
  barisPokok: { flexDirection: "row", alignItems: "center", gap: RUANG[1.5] },
  jenis: {
    ...HURUF["4xs"],
    paddingHorizontal: RUANG[1.5],
    paddingVertical: 1,
    borderRadius: SUDUT.bulat,
    overflow: "hidden",
    fontWeight: TEBAL.ekstra,
    letterSpacing: 0.6,
    color: AKSEN.teks,
    backgroundColor: AKSEN.lembut,
  },
  saldo: { alignItems: "center", gap: 2, paddingTop: RUANG[1] },
  saldoLabel: { ...HURUF.xs, fontWeight: TEBAL.semi, color: WARNA.redup },
  // 20 pt (29 Nov 2026: 24 pt terlalu besar).
  saldoNilai: {
    ...HURUF.xl,
    fontWeight: TEBAL.ekstra,
    letterSpacing: -0.3,
    color: WARNA.teks,
    fontVariant: ["tabular-nums"],
  },
  penutupWaktu: {
    ...HURUF.base,
    fontWeight: TEBAL.ekstra,
    color: WARNA.teks,
    fontVariant: ["tabular-nums"],
  },
  penutupKe: { ...HURUF.xs, color: WARNA.teksKedua },
  penutupKeTegas: { fontWeight: TEBAL.ekstra, color: WARNA.teks },
  bawah: {
    flexDirection: "row",
    gap: RUANG[3],
    paddingTop: RUANG[3],
    borderTopWidth: 1,
    borderTopColor: WARNA.garis,
  },
  kolomKiri: { flex: 1, minWidth: 0, gap: 2 },
  kolomKanan: { flex: 1, minWidth: 0, gap: 2, alignItems: "flex-end" },
  label: { ...HURUF["2xs"], fontWeight: TEBAL.semi, color: WARNA.redup },
  nilai: {
    ...HURUF.sm,
    fontWeight: TEBAL.ekstra,
    color: WARNA.teks,
    fontVariant: ["tabular-nums"],
  },
});
