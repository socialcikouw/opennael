import { tanggal as formatTanggal } from "@opennael/format";
import { router } from "expo-router";
import { useCallback, useMemo } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useGerbangMutasi } from "@/fitur/lapangan";
import { usePengingat } from "@/fitur/notifikasi";
import { KartuRincian } from "@/komponen/statistik/kartu-rincian";
import { KerangkaStatistik } from "@/komponen/statistik/kerangka-statistik";
import { g } from "@/komponen/ui/gaya-bersama";
import { PesanGalat } from "@/komponen/ui/isian";
import { Spanduk } from "@/komponen/ui/spanduk";
import { Tombol } from "@/komponen/ui/tombol";
import { useTarikSegarkan } from "@/lib/tarik-segarkan";
import { AKSEN, HURUF, RUANG, TEBAL, WARNA } from "@/tema";
import { useBiayaHariIni, useRingkasanPeriode } from "./data";
import { susunKartu } from "./inti/kartu";
import { SorotMutasiKas } from "./komponen/sorot-mutasi-kas";

/**
 * MUTASI KAS (layar bertumpuk, 6 Des 2026 — dulu pil Hari Ini di Ringkasan; Ringkasan kini
 * rekap per bulan) — kerja sore kolektor HARI INI:
 *
 *   MINGGU, 6 DES 2026
 *   ███ MUTASI KAS ███   gembok C6 & penahannya → arus kas I1 → Buka Laporan → serah terima
 *   Storting · Droping (ketuk → daftar per nasabah) · Potongan Akad · Operasional (biaya)
 *
 * Dibuka dari Menu (ubin Mutasi Kas), tombol "Buka Mutasi Kas" Notifikasi, dan ajakan laporan
 * di Performa. Isi kartu di `inti/` (diuji).
 */
export function LayarMutasiKas() {
  const bawah = useSafeAreaInsets().bottom;
  const { hariIni, tagihan, kas, pengingat } = usePengingat();
  const { gerbang, belum } = useGerbangMutasi();
  const tanggal = hariIni.data?.kalender.tanggal;
  const rentang = useMemo(() => (tanggal ? { mulai: tanggal, selesai: tanggal } : null), [tanggal]);

  const angka = useRingkasanPeriode(rentang, null);
  const biaya = useBiayaHariIni(tanggal);

  const segarkan = useCallback(
    () =>
      Promise.all([
        hariIni.refetch(),
        tagihan.refetch(),
        kas.refetch(),
        angka.refetch(),
        biaya.refetch(),
      ]),
    [hariIni, tagihan, kas, angka, biaya],
  );
  const { aktif: menarik, tarik } = useTarikSegarkan(segarkan);

  const kartu = useMemo(
    () =>
      angka.data
        ? susunKartu({
            data: angka.data,
            jenis: null,
            hariIni: true,
            pembanding: null,
            biayaHariIni: biaya.data?.biaya
              .filter((b) => !b.dibatalkanAt)
              .map((b) => ({ keterangan: b.keterangan, nominal: b.nominal })),
          })
        : [],
    [angka.data, biaya.data],
  );

  const penahan = (pengingat ?? []).filter(
    (p) => p.jenis === "absen" || p.jenis === "gerbang" || p.jenis === "belum",
  );

  let isi: React.ReactNode;
  if (!rentang || (angka.isPending && !angka.data)) {
    isi =
      hariIni.isError || angka.isError ? (
        <View style={g.tumpuk3}>
          <PesanGalat pesan={(hariIni.error ?? angka.error)?.message} />
          <Tombol judul="Coba lagi" ikon="refresh-cw" onPress={() => void segarkan()} />
        </View>
      ) : (
        <KerangkaStatistik />
      );
  } else {
    isi = (
      <View style={gaya.kartu}>
        <SorotMutasiKas gerbang={gerbang} belum={belum.length} hari={kas.data} penahan={penahan} />
        {kartu.map((k) => (
          <KartuRincian
            key={k.kunci}
            vm={k}
            onBuka={
              k.daftar
                ? () =>
                    router.push(
                      k.daftar === "storting" ? "/kolektor/storting" : "/kolektor/droping",
                    )
                : undefined
            }
          />
        ))}
      </View>
    );
  }

  return (
    <ScrollView
      style={g.layar}
      contentContainerStyle={[gaya.isi, { paddingBottom: bawah + RUANG[6] }]}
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
      <Text style={gaya.tanggal} numberOfLines={1}>
        {(tanggal ? formatTanggal(tanggal, "panjang") : " ").toUpperCase()}
      </Text>
      {angka.isError && angka.data ? (
        <Spanduk
          judul="Gagal menyegarkan"
          isi="Data mungkin belum terbaru. Tarik ke bawah untuk mencoba lagi."
        />
      ) : null}
      {isi}
    </ScrollView>
  );
}

const gaya = StyleSheet.create({
  isi: { gap: RUANG[4], paddingHorizontal: RUANG[5], paddingTop: RUANG[2] },
  tanggal: { ...HURUF["2xs"], fontWeight: TEBAL.tebal, letterSpacing: 0.8, color: WARNA.redup },
  kartu: { gap: RUANG[3] },
});
