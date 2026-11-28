import { type ReactNode, useRef } from "react";
import { StyleSheet, Text } from "react-native";
import ReanimatedSwipeable, {
  type SwipeableMethods,
} from "react-native-gesture-handler/ReanimatedSwipeable";
import type { NamaIkon } from "@/komponen/ui/daftar-ikon";
import { getar } from "@/komponen/ui/getar";
import { Ikon } from "@/komponen/ui/ikon";
import { Tekan } from "@/komponen/ui/tekan";
import { HURUF, RUANG, SUDUT, TEBAL, WARNA } from "@/tema";

/** Lebar tombol aksi di belakang kartu (pt). */
const LEBAR_AKSI = 96;

/** Kartu yang sedang terbuka — hanya satu sekaligus (dibuka kartu lain / digulir = ditutup). */
let terbuka: SwipeableMethods | null = null;

/** Tutup kartu yang sedang tergeser (dipanggil saat daftar mulai digulir). */
export function tutupGeser() {
  terbuka?.close();
  terbuka = null;
}

/** Satu tombol aksi di belakang kartu. */
export interface AksiGeser {
  judul: string;
  /** Baris kecil di bawah judul (mis. sisa saldo); null = tanpa. */
  keterangan: string | null;
  ikon: NamaIkon;
  /** Latar tombol (tulisan putih). */
  latar: string;
  aksesLabel: string;
  onPress: () => void;
}

/**
 * GESER KARTU -> TOMBOL AKSI di belakang kartu, dua arah (keputusan pemilik 29 Nov 2026):
 *   - geser KE KIRI (`kanan`, tombol muncul di kanan): LIBUR harian & mingguan; JANJI BESOK
 *     tempoan sejak jatuh tempo. Abu bila belum boleh; ketukan menampilkan alasannya;
 *   - geser KE KANAN (`kiri`, tombol muncul di kiri): LUNASI harian & mingguan + sisa saldo.
 * Ketuk tombol = aksi kartu seperti biasa (konfirmasi tetap ditanya); kartu menutup lagi. Kartu
 * baru ikut bergerak sesudah jari bergeser 24 pt; getar halus saat tombol terbuka; hanya satu
 * kartu terbuka sekaligus (dan menutup begitu daftar digulir).
 */
export function GeserKartu(props: {
  kiri: AksiGeser | null;
  kanan: AksiGeser | null;
  children: ReactNode;
}) {
  const ref = useRef<SwipeableMethods>(null);
  const { kiri, kanan } = props;
  if (!kiri && !kanan) return <>{props.children}</>;
  const tombol = (a: AksiGeser) => (
    <Tekan
      accessibilityRole="button"
      accessibilityLabel={a.aksesLabel}
      onPress={() => {
        ref.current?.close();
        a.onPress();
      }}
      style={({ pressed }) => [
        gaya.aksi,
        { backgroundColor: a.latar },
        pressed ? gaya.ditekan : null,
      ]}
    >
      <Ikon nama={a.ikon} ukuran={20} warna={WARNA.teksAtasBahaya} />
      <Text style={gaya.judul} numberOfLines={2}>
        {a.judul}
      </Text>
      {a.keterangan ? (
        <Text style={gaya.saldo} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
          {a.keterangan}
        </Text>
      ) : null}
    </Tekan>
  );
  return (
    <ReanimatedSwipeable
      ref={ref}
      friction={1.5}
      leftThreshold={LEBAR_AKSI / 2}
      rightThreshold={LEBAR_AKSI / 2}
      dragOffsetFromLeft={24}
      dragOffsetFromRight={-24}
      overshootLeft={false}
      overshootRight={false}
      containerStyle={gaya.wadah}
      onSwipeableWillOpen={() => {
        if (terbuka && terbuka !== ref.current) terbuka.close();
        terbuka = ref.current;
        getar("pilih");
      }}
      onSwipeableClose={() => {
        if (terbuka === ref.current) terbuka = null;
      }}
      renderLeftActions={kiri ? () => tombol(kiri) : undefined}
      renderRightActions={kanan ? () => tombol(kanan) : undefined}
    >
      {props.children}
    </ReanimatedSwipeable>
  );
}

const gaya = StyleSheet.create({
  // Sudut sama dengan kotak kartu supaya tombol di belakangnya tak mencuat.
  wadah: { borderRadius: SUDUT.besar, overflow: "hidden" },
  aksi: {
    width: LEBAR_AKSI,
    alignItems: "center",
    justifyContent: "center",
    gap: RUANG[0.5],
    paddingHorizontal: RUANG[1],
  },
  ditekan: { opacity: 0.85 },
  judul: {
    ...HURUF.xs,
    textAlign: "center",
    fontWeight: TEBAL.ekstra,
    letterSpacing: 0.5,
    color: WARNA.teksAtasBahaya,
  },
  saldo: {
    ...HURUF["3xs"],
    maxWidth: LEBAR_AKSI - RUANG[2],
    fontWeight: TEBAL.semi,
    color: WARNA.teksAtasBahaya,
    fontVariant: ["tabular-nums"],
  },
});
