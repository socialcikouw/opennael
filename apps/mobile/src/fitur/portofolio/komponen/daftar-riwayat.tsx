import type { ReactNode } from "react";
import { StyleSheet, TextInput, View } from "react-native";
import { JudulKampung } from "@/komponen/judul-kampung";
import type { NamaIkon } from "@/komponen/ui/daftar-ikon";
import { Ikon } from "@/komponen/ui/ikon";
import { KotakKosong } from "@/komponen/ui/kotak-kosong";
import { HURUF, RUANG, SUDUT, WARNA } from "@/tema";
import type { ButirKampung, KelompokKampung } from "../inti/per-kampung";

/**
 * DAFTAR RIWAYAT (tab Pemutihan & Selesai Portofolio, 6 Des 2026): kolom "Cari nama atau
 * kampung" lalu kelompok per kampung — judul "[N] KAMPUNG … Rp total" + rel, kartu dari
 * `render`. Kosong: kotak kosong (beda kalimat saat mencari).
 */
export function DaftarRiwayat<T extends ButirKampung>(props: {
  adaData: boolean;
  cari: string;
  onCari: (t: string) => void;
  kelompok: readonly KelompokKampung<T>[];
  /** Bacaan pembaca layar total kampung, mis. "saldo diputihkan Rp …". */
  arti: (total: number) => string;
  kosong: { ikon: NamaIkon; judul: string; isi: string };
  render: (butir: T, akhir: boolean) => ReactNode;
}) {
  return (
    <>
      {props.adaData ? (
        <View style={gaya.cari}>
          <Ikon nama="search" ukuran={17} warna={WARNA.samar} />
          <TextInput
            style={gaya.teksCari}
            value={props.cari}
            onChangeText={props.onCari}
            placeholder="Cari nama atau kampung"
            placeholderTextColor={WARNA.samar}
            returnKeyType="search"
            autoCorrect={false}
            underlineColorAndroid="transparent"
          />
        </View>
      ) : null}

      {props.kelompok.length === 0 ? (
        <KotakKosong
          ikon={props.kosong.ikon}
          judul={props.cari ? "Tidak ditemukan" : props.kosong.judul}
          isi={
            props.cari
              ? "Tidak ada nasabah atau kampung yang cocok dengan pencarian ini."
              : props.kosong.isi
          }
        />
      ) : (
        <View>
          {props.kelompok.map((k) => (
            <View key={k.kunci}>
              <JudulKampung
                kampung={k.kampung}
                jumlah={k.daftar.length}
                total={k.total}
                arti={props.arti(k.total)}
              />
              {k.daftar.map((t, i) => (
                <View key={t.id}>{props.render(t, i === k.daftar.length - 1)}</View>
              ))}
            </View>
          ))}
        </View>
      )}
    </>
  );
}

const gaya = StyleSheet.create({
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
