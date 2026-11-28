import { waktuKantor } from "@opennael/domain";
import { tampilNama } from "@opennael/format";
import { useQueries, useQuery } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { useMemo } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHariIni } from "@/fitur/lapangan";
import { g } from "@/komponen/ui/gaya-bersama";
import { PesanGalat } from "@/komponen/ui/isian";
import { Kerangka } from "@/komponen/ui/kerangka";
import { Tombol } from "@/komponen/ui/tombol";
import { kueri } from "@/lib/api";
import { useZonaKantor } from "@/lib/kantor";
import { useTarikSegarkan } from "@/lib/tarik-segarkan";
import { AKSEN, HURUF, RUANG, WARNA } from "@/tema";
import { bulanBerkas, type KalenderBerkas, peristiwaPerPinjaman, susunBerkas } from "./inti/berkas";
import { KaruselPinjaman } from "./komponen/karusel-pinjaman";

/**
 * BERKAS NASABAH (Buku › nasabah, 29 Nov 2026; rupa Buku v2 aplikasi lama) — riwayat semua
 * pinjaman satu nasabah:
 *
 *   nama (judul layar)
 *   KARUSEL kartu pinjaman, terbaru di kiri (`karusel-pinjaman.tsx`)
 *
 * Satu bacaan `GET /nasabah/:id/buku` (semua pinjaman + peristiwa) dan kalender kantor bulan
 * yang dilalui (libur kantor, hari tagih) untuk grid. Isi di `inti/berkas.ts` (diuji).
 */
/** Arti isi grid (29 Nov 2026, kata-kata pemilik); tanda sama persis dengan yang dicetak grid. */
const KETERANGAN = [
  "K : 000 (ribu)",
  "X : Libur (nasabah tidak setor)",
  "· : Tidak Absen (kolektor tidak bekerja)",
  "— : Tanggal Merah (libur kantor)",
];

export function LayarBerkas({ id }: { id: string }) {
  const bawah = useSafeAreaInsets().bottom;
  const buku = useQuery(kueri.nasabah.buku(id));
  const hariIni = useHariIni().data?.kalender.tanggal;
  const { aktif: menarik, tarik } = useTarikSegarkan(() => buku.refetch());

  const bulan = useMemo(
    () => (buku.data && hariIni ? bulanBerkas(buku.data.pinjaman, hariIni) : []),
    [buku.data, hariIni],
  );
  const kalenderData = useQueries({ queries: bulan.map((b) => kueri.lapangan.kalender(b)) });
  const tandaKalender = kalenderData.map((q) => q.dataUpdatedAt).join();
  // biome-ignore lint/correctness/useExhaustiveDependencies: kalenderData berganti tiap render; tandanya yang stabil
  const kalender = useMemo<KalenderBerkas>(() => {
    const hariTagih = new Map<string, ReadonlySet<string>>();
    const liburKantor = new Set<string>();
    kalenderData.forEach((q, i) => {
      const b = bulan[i];
      if (!q.data || !b) return;
      hariTagih.set(b, new Set(q.data.hariTagih));
      for (const l of q.data.liburKantor) liburKantor.add(l.tanggal);
    });
    return { hariTagih, liburKantor };
  }, [tandaKalender, bulan]);

  const peristiwa = useMemo(() => peristiwaPerPinjaman(buku.data?.peristiwa ?? []), [buku.data]);
  const zona = useZonaKantor();
  const berkas = useMemo(() => {
    if (!buku.data) return null;
    // Jam dinding kantor dari waktu akad ISO: "14.10".
    const jam = (iso: string) => {
      const { menit } = waktuKantor(new Date(iso), zona);
      const dua = (x: number) => String(x).padStart(2, "0");
      return `${dua(Math.floor(menit / 60))}.${dua(menit % 60)}`;
    };
    return susunBerkas(buku.data.pinjaman, peristiwa, jam);
  }, [buku.data, peristiwa, zona]);

  if (buku.isPending || !hariIni) return <Kerangka jenis="rincian" teks="Memuat buku nasabah…" />;
  if (!buku.data || !berkas) {
    return (
      <View style={[g.layar, gaya.galat]}>
        <PesanGalat pesan={buku.error?.message} />
        <Tombol judul="Coba lagi" ikon="refresh-cw" onPress={() => void buku.refetch()} />
      </View>
    );
  }
  const n = buku.data.nasabah;

  return (
    <ScrollView
      style={g.layar}
      contentContainerStyle={[gaya.isi, { paddingBottom: bawah + RUANG[8] }]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={menarik}
          onRefresh={tarik}
          tintColor={AKSEN.teks}
          colors={[AKSEN.teks]}
        />
      }
    >
      <Stack.Screen options={{ title: tampilNama(n.nama) }} />

      {berkas.kartu.length > 0 ? (
        <KaruselPinjaman
          kartu={berkas.kartu}
          peristiwa={peristiwa}
          kalender={kalender}
          hariIni={hariIni}
        />
      ) : (
        <Text style={[g.teksRedup, gaya.tepi]}>Nasabah ini belum punya pinjaman.</Text>
      )}

      {/* Keterangan satu kalimat per baris, kecil (29 Nov 2026). */}
      <View style={gaya.catatan}>
        {KETERANGAN.map((k) => (
          <Text key={k} style={gaya.catatanTeks}>
            {k}
          </Text>
        ))}
      </View>
    </ScrollView>
  );
}

const gaya = StyleSheet.create({
  galat: { gap: RUANG[4], paddingHorizontal: RUANG[5], paddingVertical: RUANG[6] },
  // Tanpa bantalan samping: karusel menjulur dari tepi ke tepi; blok lain memakai `tepi`.
  isi: { gap: RUANG[4], paddingTop: RUANG[4] },
  tepi: { paddingHorizontal: RUANG[5] },
  catatan: { gap: RUANG[0.5], paddingHorizontal: RUANG[6], alignItems: "center" },
  catatanTeks: { ...HURUF["3xs"], color: WARNA.redup, textAlign: "center" },
});
