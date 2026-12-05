import { rupiah } from "@opennael/format";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useDeferredValue, useMemo, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { JudulKampung } from "@/komponen/judul-kampung";
import { AngkaSorot, BingkaiSorot, gayaSorot } from "@/komponen/statistik/kartu-sorot";
import { KerangkaStatistik } from "@/komponen/statistik/kerangka-statistik";
import { Ikon } from "@/komponen/ui/ikon";
import { PesanGalat } from "@/komponen/ui/isian";
import { KotakKosong } from "@/komponen/ui/kotak-kosong";
import { kueri } from "@/lib/api";
import { HURUF, RUANG, SUDUT, TEBAL, WARNA } from "@/tema";
import { kelompokPemutihan, ringkasPemutihan } from "../inti/pemutihan";
import { KartuPemutihan } from "./kartu-pemutihan";

/**
 * TAB PEMUTIHAN (Portofolio, 6 Des 2026 — permintaan pemilik "sederhana tapi mendetail"):
 *
 *   ███ SALDO DIPUTIHKAN ███   Rp 5.000.000 · 3 nasabah
 *   ███ Tabungan tertahan      Rp 155.000   ← tabungan nasabahnya, tak disentuh pemutihan
 *   [🔍 Cari nama atau kampung]
 *   [2] PULE                         Rp 800.000
 *    ├─ kartu pemutihan (lencana MACET TOTAL / PINDAH/KABUR / MENINGGAL)
 *    ╰─ …
 *
 * Data: `GET /lapangan/pemutihan` (pinjaman diputihkan nasabah pegangan), urut rute kolektor.
 */
export function BagianPemutihan() {
  const data = useQuery(kueri.lapangan.pemutihan());
  const [cari, setCari] = useState("");
  const cariTunda = useDeferredValue(cari);
  const kelompok = useMemo(
    () => (data.data ? kelompokPemutihan(data.data, cariTunda) : []),
    [data.data, cariTunda],
  );
  const ringkas = data.data ? ringkasPemutihan(data.data) : null;

  if (data.isPending) return <KerangkaStatistik kartu={2} />;
  if (!data.data || !ringkas) return <PesanGalat pesan={data.error?.message} />;

  return (
    <View style={gaya.bagian}>
      <BingkaiSorot ikon="eraser" label="Saldo Diputihkan">
        <AngkaSorot nilai={ringkas.saldo} rumus={`${ringkas.nasabah} nasabah`} sedang />
        <View style={gaya.tertahan}>
          <View style={gaya.tertahanKiri}>
            <Text style={gayaSorot.teks}>Tabungan tertahan</Text>
            <Text style={gayaSorot.teksRedup}>
              Milik nasabah yang diputihkan, belum dikembalikan
            </Text>
          </View>
          <Text
            style={[gayaSorot.teks, gaya.tertahanNilai]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
          >
            {rupiah(ringkas.tabunganTertahan)}
          </Text>
        </View>
      </BingkaiSorot>

      {data.data.length > 0 ? (
        <View style={gaya.cari}>
          <Ikon nama="search" ukuran={17} warna={WARNA.samar} />
          <TextInput
            style={gaya.teksCari}
            value={cari}
            onChangeText={setCari}
            placeholder="Cari nama atau kampung"
            placeholderTextColor={WARNA.samar}
            returnKeyType="search"
            autoCorrect={false}
            underlineColorAndroid="transparent"
          />
        </View>
      ) : null}

      {kelompok.length === 0 ? (
        <KotakKosong
          ikon="eraser"
          judul={cari ? "Tidak ditemukan" : "Belum ada pemutihan"}
          isi={
            cari
              ? "Tidak ada nasabah atau kampung yang cocok dengan pencarian ini."
              : "Piutang yang dihapus bos (macet total, pindah/kabur, meninggal) tampil di sini."
          }
        />
      ) : (
        <View>
          {kelompok.map((k) => (
            <View key={k.kunci}>
              <JudulKampung
                kampung={k.kampung}
                jumlah={k.daftar.length}
                total={k.total}
                arti={`saldo diputihkan ${rupiah(k.total)}`}
              />
              {k.daftar.map((p, i) => (
                <KartuPemutihan
                  key={p.id}
                  p={p}
                  akhir={i === k.daftar.length - 1}
                  onBuka={() =>
                    router.push({ pathname: "/kolektor/buku/[id]", params: { id: p.nasabah.id } })
                  }
                />
              ))}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const gaya = StyleSheet.create({
  bagian: { gap: RUANG[3] },
  tertahan: {
    flexDirection: "row",
    alignItems: "center",
    gap: RUANG[3],
    paddingTop: RUANG[3],
    borderTopWidth: 1,
    borderTopColor: WARNA.isiSorot,
  },
  tertahanKiri: { flex: 1, minWidth: 0 },
  tertahanNilai: {
    flexShrink: 0,
    maxWidth: "50%",
    fontWeight: TEBAL.ekstra,
    fontVariant: ["tabular-nums"],
  },
  cari: {
    height: 40,
    flexDirection: "row",
    alignItems: "center",
    gap: RUANG[2],
    paddingHorizontal: RUANG[3],
    borderRadius: SUDUT.besar,
    borderWidth: 1,
    borderColor: WARNA.garis,
    backgroundColor: WARNA.permukaan,
  },
  teksCari: { ...HURUF.sm, flex: 1, paddingVertical: 0, color: WARNA.teks },
});
