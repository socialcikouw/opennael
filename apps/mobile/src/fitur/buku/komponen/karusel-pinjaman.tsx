import type { Peristiwa } from "@opennael/contracts";
import { type ComponentRef, useRef, useState } from "react";
import {
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { Tekan } from "@/komponen/ui/tekan";
import { AKSEN, HURUF, RUANG, SUDUT, TEBAL, WARNA } from "@/tema";
import type { KalenderBerkas, KartuBerkasVM } from "../inti/berkas";
import { KartuBerkas, RUPA_STATUS } from "./kartu-berkas";

/** Tepi layar, celah antar-kartu, dan intip kartu berikutnya (tanda bisa digeser). */
const TEPI = RUANG[5];
const CELAH = RUANG[3];
const INTIP = RUANG[6];
const KOSONG: readonly Peristiwa[] = [];

/**
 * KARUSEL kartu pinjaman satu nasabah — terbaru di kiri, geser ke kanan menuju pinjaman
 * sebelumnya; kartu berhenti pas di tepi (`snapToInterval`), kartu berikutnya mengintip.
 *
 *   (• ke-5) (• ke-4) (• ke-3) …                        1 / 5
 *   ┌──────────────┐ ┌──
 *
 * Deret pil di ATAS = penunjuk posisi sekaligus jalan pintas (ketuk ke-1 → lompat ke pinjaman
 * pertama); di atas karena tinggi kartu berbeda-beda. Titik pil = warna status. Pindah kartu
 * tidak bergetar (pindah tampilan biasa).
 */
export function KaruselPinjaman(props: {
  kartu: readonly KartuBerkasVM[];
  peristiwa: ReadonlyMap<string, readonly Peristiwa[]>;
  kalender: KalenderBerkas;
  hariIni: string;
}) {
  const { width } = useWindowDimensions();
  const [indeks, setIndeks] = useState(0);
  const gulir = useRef<ComponentRef<typeof ScrollView>>(null);
  const banyak = props.kartu.length > 1;
  const lebar = width - TEPI * 2 - (banyak ? INTIP : 0);
  const langkah = lebar + CELAH;

  const onGulir = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.max(
      0,
      Math.min(props.kartu.length - 1, Math.round(e.nativeEvent.contentOffset.x / langkah)),
    );
    if (i !== indeks) setIndeks(i);
  };

  return (
    <View style={gaya.wadah}>
      {banyak ? (
        <View style={gaya.penunjuk}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={gaya.gulirPil}
            contentContainerStyle={gaya.deretPil}
          >
            {props.kartu.map((k, i) => {
              const aktif = i === indeks;
              return (
                <Tekan
                  key={k.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Pinjaman ke-${k.pinjamanKe}`}
                  accessibilityState={{ selected: aktif }}
                  hitSlop={4}
                  onPress={() => gulir.current?.scrollTo({ x: i * langkah, animated: true })}
                  style={[gaya.pil, aktif ? gaya.pilAktif : null]}
                >
                  <View style={[gaya.titik, { backgroundColor: RUPA_STATUS[k.status].titik }]} />
                  <Text style={[gaya.teksPil, aktif ? gaya.teksPilAktif : null]}>
                    ke-{k.pinjamanKe}
                  </Text>
                </Tekan>
              );
            })}
          </ScrollView>
          <Text style={gaya.posisi}>
            {indeks + 1} / {props.kartu.length}
          </Text>
        </View>
      ) : null}

      <ScrollView
        ref={gulir}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={langkah}
        decelerationRate="fast"
        disableIntervalMomentum
        onScroll={onGulir}
        scrollEventThrottle={32}
        contentContainerStyle={gaya.deret}
      >
        {props.kartu.map((k) => (
          <KartuBerkas
            key={k.id}
            vm={k}
            peristiwa={props.peristiwa.get(k.id) ?? KOSONG}
            kalender={props.kalender}
            hariIni={props.hariIni}
            lebar={lebar}
          />
        ))}
      </ScrollView>
    </View>
  );
}

const gaya = StyleSheet.create({
  wadah: { gap: RUANG[3] },
  penunjuk: { flexDirection: "row", alignItems: "center", gap: RUANG[2], paddingRight: TEPI },
  gulirPil: { flex: 1 },
  deretPil: { gap: RUANG[1.5], paddingLeft: TEPI, paddingRight: RUANG[1] },
  pil: {
    height: 32,
    flexDirection: "row",
    alignItems: "center",
    gap: RUANG[1.5],
    paddingHorizontal: RUANG[3],
    borderRadius: SUDUT.bulat,
    borderWidth: 1,
    borderColor: WARNA.garis,
    backgroundColor: WARNA.permukaan,
  },
  pilAktif: { backgroundColor: AKSEN.isi, borderColor: AKSEN.isi },
  titik: { width: 7, height: 7, borderRadius: SUDUT.bulat },
  teksPil: {
    ...HURUF.xs,
    fontWeight: TEBAL.tebal,
    color: WARNA.teksKedua,
    fontVariant: ["tabular-nums"],
  },
  teksPilAktif: { color: AKSEN.teksIsi },
  posisi: {
    ...HURUF["2xs"],
    fontWeight: TEBAL.tebal,
    color: WARNA.samar,
    fontVariant: ["tabular-nums"],
  },
  // Rata atas: tinggi kartu berbeda-beda (panjang grid mengikuti umur pinjaman).
  deret: { alignItems: "flex-start", gap: CELAH, paddingHorizontal: TEPI },
});
