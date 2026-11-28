import { waktuKantor } from "@opennael/domain";
import { rupiah, tampilKampung, tampilNama } from "@opennael/format";
import { useQueries, useQuery } from "@tanstack/react-query";
import { router, Stack } from "expo-router";
import { useMemo } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHariIni } from "@/fitur/lapangan";
import { g } from "@/komponen/ui/gaya-bersama";
import { Ikon } from "@/komponen/ui/ikon";
import { PesanGalat } from "@/komponen/ui/isian";
import { Kerangka } from "@/komponen/ui/kerangka";
import { Tekan } from "@/komponen/ui/tekan";
import { Tombol } from "@/komponen/ui/tombol";
import { kueri } from "@/lib/api";
import { useZonaKantor } from "@/lib/kantor";
import { useTarikSegarkan } from "@/lib/tarik-segarkan";
import { AKSEN, HURUF, RUANG, SUDUT, TEBAL, WARNA } from "@/tema";
import { bulanBerkas, type KalenderBerkas, peristiwaPerPinjaman, susunBerkas } from "./inti/berkas";
import { KaruselPinjaman } from "./komponen/karusel-pinjaman";

/**
 * BERKAS NASABAH (Buku › nasabah, 29 Nov 2026; rupa Buku v2 aplikasi lama) — riwayat semua
 * pinjaman satu nasabah:
 *
 *   nama (judul layar) · KAMPUNG                     Detail ›
 *   Pinjaman 5× │ Sejak Sep 26 │ Saldo aktif Rp …
 *   KARUSEL kartu pinjaman, terbaru di kiri (`karusel-pinjaman.tsx`)
 *
 * Satu bacaan `GET /nasabah/:id/buku` (semua pinjaman + peristiwa) dan kalender kantor bulan
 * yang dilalui (libur kantor, hari tagih) untuk grid. Isi di `inti/berkas.ts` (diuji).
 */
/** `dariDetail`: dibuka dari Detail Nasabah — tombol Detail cukup kembali (tak menumpuk layar). */
export function LayarBerkas({ id, dariDetail = false }: { id: string; dariDetail?: boolean }) {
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

      <View style={gaya.tepi}>
        <View style={gaya.ringkas}>
          <View style={gaya.ringkasKepala}>
            <View style={gaya.ringkasNama}>
              <Text style={gaya.nama} numberOfLines={1}>
                {tampilNama(n.nama)}
              </Text>
              <Text style={gaya.kampung} numberOfLines={1}>
                {tampilKampung(n.kampung.nama)}
              </Text>
            </View>
            <Tekan
              accessibilityRole="button"
              accessibilityLabel="Buka detail nasabah"
              hitSlop={8}
              onPress={() =>
                dariDetail
                  ? router.back()
                  : router.push({ pathname: "/kolektor/nasabah/[id]", params: { id: n.id } })
              }
              style={({ pressed }) => [gaya.detail, pressed ? g.ditekan : null]}
            >
              <Text style={gaya.detailTeks}>Detail</Text>
              <Ikon nama="chevron-right" ukuran={14} warna={AKSEN.teks} />
            </Tekan>
          </View>
          <View style={gaya.angka}>
            <Angka label="Pinjaman" nilai={`${berkas.jumlah}×`} />
            <Angka label="Sejak" nilai={berkas.sejak ?? "—"} garis />
            <Angka
              label="Saldo aktif"
              nilai={berkas.saldoAktif === null ? "Selesai" : rupiah(berkas.saldoAktif)}
              warna={
                berkas.saldoAktif === null
                  ? WARNA.redup
                  : berkas.macet
                    ? WARNA.bahayaTeks
                    : WARNA.teks
              }
              garis
            />
          </View>
        </View>
      </View>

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

      <Text style={[g.teksMini, gaya.catatan]}>
        Geser kartu untuk melihat pinjaman sebelumnya. Grid: angka = setoran (ribu), X = libur
        nasabah, · = tidak bayar, — = libur kantor.
      </Text>
    </ScrollView>
  );
}

function Angka(props: { label: string; nilai: string; warna?: string; garis?: boolean }) {
  return (
    <View style={[gaya.kolomAngka, props.garis ? gaya.pemisah : null]}>
      <Text style={gaya.labelAngka} numberOfLines={1}>
        {props.label}
      </Text>
      <Text
        style={[gaya.nilaiAngka, props.warna ? { color: props.warna } : null]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
      >
        {props.nilai}
      </Text>
    </View>
  );
}

const gaya = StyleSheet.create({
  galat: { gap: RUANG[4], paddingHorizontal: RUANG[5], paddingVertical: RUANG[6] },
  // Tanpa bantalan samping: karusel menjulur dari tepi ke tepi; blok lain memakai `tepi`.
  isi: { gap: RUANG[4], paddingTop: RUANG[4] },
  tepi: { paddingHorizontal: RUANG[5] },
  ringkas: {
    gap: RUANG[3],
    padding: RUANG[4],
    borderRadius: SUDUT.besar + 2,
    borderWidth: 1,
    borderColor: WARNA.garis,
    backgroundColor: WARNA.permukaan,
  },
  ringkasKepala: { flexDirection: "row", alignItems: "center", gap: RUANG[3] },
  ringkasNama: { flex: 1, minWidth: 0 },
  nama: { ...HURUF.lg, fontWeight: TEBAL.tebal, color: WARNA.teks },
  kampung: {
    ...HURUF["2xs"],
    fontWeight: TEBAL.tebal,
    letterSpacing: 0.4,
    color: WARNA.redup,
  },
  detail: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingHorizontal: RUANG[3],
    paddingVertical: RUANG[1.5],
    borderRadius: SUDUT.bulat,
    backgroundColor: AKSEN.lembut,
  },
  detailTeks: { ...HURUF.xs, fontWeight: TEBAL.tebal, color: AKSEN.teks },
  angka: {
    flexDirection: "row",
    paddingTop: RUANG[3],
    borderTopWidth: 1,
    borderTopColor: WARNA.garis,
  },
  kolomAngka: { flex: 1, minWidth: 0, alignItems: "center", gap: 2, paddingHorizontal: RUANG[1] },
  pemisah: { borderLeftWidth: 1, borderLeftColor: WARNA.garis },
  labelAngka: { ...HURUF["2xs"], fontWeight: TEBAL.semi, color: WARNA.redup },
  nilaiAngka: {
    ...HURUF.base,
    fontWeight: TEBAL.ekstra,
    color: WARNA.teks,
    fontVariant: ["tabular-nums"],
  },
  catatan: { paddingHorizontal: RUANG[6], textAlign: "center" },
});
