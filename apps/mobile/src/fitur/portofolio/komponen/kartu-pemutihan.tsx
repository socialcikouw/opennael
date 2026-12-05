import type { PemutihanLapangan } from "@opennael/contracts";
import { rupiah, tampilKampung, tampilNama, tanggalHariBulan } from "@opennael/format";
import { memo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { BarisRel, JARAK_KARTU } from "@/komponen/rel-kartu";
import { Tekan } from "@/komponen/ui/tekan";
import { AKSEN, HURUF, RUANG, SUDUT, TEBAL, WARNA } from "@/tema";
import { LENCANA_PEMUTIHAN } from "../inti/pemutihan";

const HURUF_JENIS = { harian: "H", mingguan: "M", tempoan: "T" } as const;
const UKURAN_LINGKARAN = 36;
/** Jarak dari atas kartu ke cabang rel — garis tengah lingkaran jenis. */
const CABANG = RUANG[2.5] + UKURAN_LINGKARAN / 2;

const NADA = {
  merah: { latar: WARNA.bahayaMuda, teks: WARNA.bahayaTua },
  kuning: { latar: WARNA.waspadaMuda, teks: WARNA.waspadaTua },
  abu: { latar: WARNA.isiNetralTegas, teks: WARNA.teks },
} as const;

/**
 * KARTU PEMUTIHAN (tab Pemutihan Portofolio, 6 Des 2026) — rupa kartu tagih: bercabang ke rel
 * kampung, rapat.
 *
 *   (H)  budi santoso                 [MENINGGAL]   ← huruf jenis; lencana alasan
 *        PULE BARAT · pinjaman ke-3
 *        Diputihkan Jumat, 4 Desember 26
 *        "nasabah meninggal dunia"                   ← keterangan bos (bila ada)
 *   Pokok Rp 1.000.000          Saldo Diputihkan Rp 500.000
 *
 * Ketuk = berkas Buku nasabah itu.
 */
export const KartuPemutihan = memo(function KartuPemutihan(props: {
  p: PemutihanLapangan;
  akhir: boolean;
  onBuka: () => void;
}) {
  const { p } = props;
  const lencana = LENCANA_PEMUTIHAN[p.alasan];
  const nada = NADA[lencana.nada];
  const nama = tampilNama(p.nasabah.nama);
  return (
    <BarisRel cabang={CABANG} akhir={props.akhir} jarak={JARAK_KARTU}>
      <Tekan
        onPress={props.onBuka}
        accessibilityRole="button"
        accessibilityLabel={`${nama}, ${lencana.teks.toLowerCase()}, saldo diputihkan ${rupiah(p.saldo)}. Ketuk untuk buku nasabah.`}
        style={({ pressed }) => [gaya.kartu, pressed ? gaya.ditekan : null]}
      >
        <View style={gaya.baris}>
          <View style={gaya.lingkaran}>
            <Text style={gaya.lingkaranTeks}>{HURUF_JENIS[p.jenis]}</Text>
          </View>
          <View style={gaya.identitas}>
            <View style={gaya.barisNama}>
              <Text style={gaya.nama} numberOfLines={1}>
                {nama}
              </Text>
              <View style={[gaya.lencana, { backgroundColor: nada.latar }]}>
                <Text style={[gaya.lencanaTeks, { color: nada.teks }]}>{lencana.teks}</Text>
              </View>
            </View>
            <Text style={gaya.sub} numberOfLines={1}>
              {tampilKampung(p.nasabah.kampung)} · pinjaman ke-{p.pinjamanKe}
            </Text>
            <Text style={gaya.sub} numberOfLines={1}>
              Diputihkan {tanggalHariBulan(p.tanggalDiputihkan)}
            </Text>
            {p.keterangan ? (
              <Text style={gaya.keterangan} numberOfLines={2}>
                “{p.keterangan}”
              </Text>
            ) : null}
          </View>
        </View>
        <View style={gaya.angka}>
          <View style={gaya.kolom}>
            <Text style={gaya.label}>Pokok</Text>
            <Text style={gaya.nilai} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
              {rupiah(p.pokok)}
            </Text>
          </View>
          <View style={gaya.kolom}>
            <Text style={[gaya.label, gaya.kanan]}>Saldo Diputihkan</Text>
            <Text
              style={[gaya.saldo, gaya.kanan]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
            >
              {rupiah(p.saldo)}
            </Text>
          </View>
        </View>
      </Tekan>
    </BarisRel>
  );
});

const gaya = StyleSheet.create({
  kartu: {
    gap: RUANG[2],
    padding: RUANG[2.5],
    borderRadius: SUDUT.besar,
    borderWidth: 1,
    borderColor: WARNA.garis,
    backgroundColor: WARNA.permukaan,
  },
  ditekan: { opacity: 0.85 },
  baris: { flexDirection: "row", gap: RUANG[2.5] },
  lingkaran: {
    width: UKURAN_LINGKARAN,
    height: UKURAN_LINGKARAN,
    borderRadius: SUDUT.bulat,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: WARNA.latarSorot,
  },
  lingkaranTeks: { ...HURUF.base, fontWeight: TEBAL.ekstra, color: AKSEN.isi },
  identitas: { flex: 1, minWidth: 0, gap: 1 },
  barisNama: { flexDirection: "row", alignItems: "center", gap: RUANG[2] },
  nama: { ...HURUF.base, flex: 1, fontWeight: TEBAL.tebal, color: WARNA.teks },
  lencana: {
    paddingHorizontal: RUANG[2],
    paddingVertical: 2,
    borderRadius: SUDUT.bulat,
  },
  lencanaTeks: { ...HURUF["2xs"], fontWeight: TEBAL.ekstra, letterSpacing: 0.3 },
  sub: { ...HURUF.xs, color: WARNA.teksKedua },
  keterangan: { ...HURUF.xs, fontStyle: "italic", color: WARNA.redup },
  angka: {
    flexDirection: "row",
    gap: RUANG[3],
    paddingTop: RUANG[2],
    borderTopWidth: 1,
    borderTopColor: WARNA.garis,
  },
  kolom: { flex: 1, minWidth: 0 },
  label: { ...HURUF["2xs"], color: WARNA.redup },
  nilai: { ...HURUF.sm, fontWeight: TEBAL.semi, color: WARNA.teks, fontVariant: ["tabular-nums"] },
  saldo: {
    ...HURUF.sm,
    fontWeight: TEBAL.ekstra,
    color: WARNA.bahayaTeks,
    fontVariant: ["tabular-nums"],
  },
  kanan: { textAlign: "right" },
});
