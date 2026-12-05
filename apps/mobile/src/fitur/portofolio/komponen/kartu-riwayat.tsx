import type { JenisPinjaman } from "@opennael/domain";
import { tampilNama } from "@opennael/format";
import { memo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { BarisRel, JARAK_KARTU } from "@/komponen/rel-kartu";
import { Tekan } from "@/komponen/ui/tekan";
import { AKSEN, HURUF, RUANG, SUDUT, TEBAL, WARNA } from "@/tema";

const HURUF_JENIS = { harian: "H", mingguan: "M", tempoan: "T" } as const;
const UKURAN_LINGKARAN = 36;
/** Jarak dari atas kartu ke cabang rel — garis tengah lingkaran jenis. */
const CABANG = RUANG[2.5] + UKURAN_LINGKARAN / 2;

export type NadaLencana = "merah" | "kuning" | "hijau" | "abu";

const NADA: Record<NadaLencana, { latar: string; teks: string }> = {
  merah: { latar: WARNA.bahayaMuda, teks: WARNA.bahayaTua },
  kuning: { latar: WARNA.waspadaMuda, teks: WARNA.waspadaTua },
  hijau: { latar: WARNA.suksesMuda, teks: WARNA.suksesTua },
  abu: { latar: WARNA.isiNetralTegas, teks: WARNA.teks },
};

/**
 * KARTU RIWAYAT PINJAMAN (tab Pemutihan & Selesai Portofolio, 6 Des 2026) — rupa kartu tagih:
 * bercabang ke rel kampung, rapat.
 *
 *   (H)  budi santoso                 [LENCANA]     ← huruf jenis; lencana (alasan / sesudah lunas)
 *        PULE BARAT · pinjaman ke-3                 ← `sub` (satu baris per butir)
 *        Diputihkan Jumat, 4 Desember 26
 *        "keterangan bos"                            ← `kutipan` (bila ada)
 *   Pokok Rp 1.000.000              Kanan Rp 500.000  ← kanan tebal; `kananBahaya` = merah
 *
 * Ketuk = berkas Buku nasabah (pemanggil yang menentukan).
 */
export const KartuRiwayat = memo(function KartuRiwayat(props: {
  jenis: JenisPinjaman;
  nama: string;
  lencana: { teks: string; nada: NadaLencana };
  sub: readonly string[];
  kutipan?: string;
  kiri: { label: string; nilai: string };
  kanan: { label: string; nilai: string };
  kananBahaya?: boolean;
  akhir: boolean;
  onBuka: () => void;
}) {
  const nada = NADA[props.lencana.nada];
  const nama = tampilNama(props.nama);
  return (
    <BarisRel cabang={CABANG} akhir={props.akhir} jarak={JARAK_KARTU}>
      <Tekan
        onPress={props.onBuka}
        accessibilityRole="button"
        accessibilityLabel={`${nama}, ${props.lencana.teks.toLowerCase()}, ${props.kanan.label} ${props.kanan.nilai}. Ketuk untuk buku nasabah.`}
        style={({ pressed }) => [gaya.kartu, pressed ? gaya.ditekan : null]}
      >
        <View style={gaya.baris}>
          <View style={gaya.lingkaran}>
            <Text style={gaya.lingkaranTeks}>{HURUF_JENIS[props.jenis]}</Text>
          </View>
          <View style={gaya.identitas}>
            <View style={gaya.barisNama}>
              <Text style={gaya.nama} numberOfLines={1}>
                {nama}
              </Text>
              <View style={[gaya.lencana, { backgroundColor: nada.latar }]}>
                <Text style={[gaya.lencanaTeks, { color: nada.teks }]}>{props.lencana.teks}</Text>
              </View>
            </View>
            {props.sub.map((b) => (
              <Text key={b} style={gaya.sub} numberOfLines={1}>
                {b}
              </Text>
            ))}
            {props.kutipan ? (
              <Text style={gaya.keterangan} numberOfLines={2}>
                “{props.kutipan}”
              </Text>
            ) : null}
          </View>
        </View>
        <View style={gaya.angka}>
          <View style={gaya.kolom}>
            <Text style={gaya.label}>{props.kiri.label}</Text>
            <Text style={gaya.nilai} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
              {props.kiri.nilai}
            </Text>
          </View>
          <View style={gaya.kolom}>
            <Text style={[gaya.label, gaya.kanan]}>{props.kanan.label}</Text>
            <Text
              style={[gaya.saldo, props.kananBahaya ? gaya.bahaya : null, gaya.kanan]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
            >
              {props.kanan.nilai}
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
    color: WARNA.teks,
    fontVariant: ["tabular-nums"],
  },
  bahaya: { color: WARNA.bahayaTeks },
  kanan: { textAlign: "right" },
});
