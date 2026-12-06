import { useCallback, useMemo, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHariIni } from "@/fitur/lapangan";
import { PilGulir } from "@/komponen/pil-gulir";
import { KartuRincianKelompok } from "@/komponen/statistik/kartu-rincian-kelompok";
import { KartuSorot } from "@/komponen/statistik/kartu-sorot";
import { KartuSorotTerang } from "@/komponen/statistik/kartu-sorot-terang";
import { KerangkaStatistik } from "@/komponen/statistik/kerangka-statistik";
import { g } from "@/komponen/ui/gaya-bersama";
import { PesanGalat } from "@/komponen/ui/isian";
import { Spanduk } from "@/komponen/ui/spanduk";
import { Tombol } from "@/komponen/ui/tombol";
import { useTarikSegarkan } from "@/lib/tarik-segarkan";
import { AKSEN, HURUF, RUANG, TEBAL, WARNA } from "@/tema";
import { useBulanRingkasan, useRingkasanBulan } from "./data";
import { daftarBulanRingkasan } from "./inti/bulan-ringkasan";
import { kartuDroping, kartuPokokLunas, sorotStorting } from "./inti/kartu-ringkasan";
import { susunRincian } from "./inti/rincian-ringkasan";

/**
 * RINGKASAN (Mode Rekap › Menu, layar bertumpuk; rekap PER BULAN sejak 6 Des 2026 — pil Hari
 * Ini & Mutasi Kas pindah ke layar Mutasi Kas):
 *
 *   DESEMBER 2026 · S/D 6
 *   [Bulan Ini] [Bulan Lalu] [Oktober 26] …   ← hanya bulan yang punya data
 *   ███ STORTING ███  Rp … [↗ %] · kalimat naik/turun · N setoran · bar per jenis ·
 *                     Murni · Pelunasan
 *   ┌ Droping ┐       Rp … [↗ %] · kalimat · N akad · bar per jenis · Drop Baru · Drop Gulung
 *   ┌ Pokok Lunas ┐   Rp … [↗ %] · kalimat · N pinjaman lunas · bar per jenis · banyak · rata-rata
 *   RINCIAN           per jenis: Storting · Murni · Pelunasan · Tabungan Keluar; Droping · Drop Baru ·
 *                     Drop Gulung per jenis; Pokok Lunas per jenis
 *
 * Isi di `inti/` (diuji); layar hanya merangkai.
 */
export function LayarRingkasan() {
  const bawah = useSafeAreaInsets().bottom;
  const hariIni = useHariIni();
  const tanggal = hariIni.data?.kalender.tanggal;
  const bulanAda = useBulanRingkasan();

  const daftar = useMemo(
    () => (tanggal ? daftarBulanRingkasan(tanggal, bulanAda.data ?? []) : []),
    [tanggal, bulanAda.data],
  );
  const [kunci, setKunci] = useState<string | null>(null);
  const bulan = daftar.find((b) => b.kunci === kunci) ?? daftar[0] ?? null;

  const angka = useRingkasanBulan(bulan?.rentang ?? null);
  const banding = useRingkasanBulan(bulan?.pembanding?.rentang ?? null);

  const segarkan = useCallback(
    () => Promise.all([hariIni.refetch(), bulanAda.refetch(), angka.refetch(), banding.refetch()]),
    [hariIni, bulanAda, angka, banding],
  );
  const { aktif: menarik, tarik } = useTarikSegarkan(segarkan);

  // Pembanding hanya bila angkanya milik rentang itu (bukan sisa pil sebelumnya yang ditahan).
  const pembanding = useMemo(
    () =>
      bulan?.pembanding && banding.data && !banding.isPlaceholderData
        ? { data: banding.data, label: bulan.pembanding.label }
        : null,
    [bulan, banding.data, banding.isPlaceholderData],
  );

  let isi: React.ReactNode;
  if (!bulan || !angka.data) {
    isi =
      hariIni.isError || angka.isError ? (
        <View style={g.tumpuk3}>
          <PesanGalat pesan={(hariIni.error ?? angka.error)?.message} />
          <Tombol judul="Coba lagi" ikon="refresh-cw" onPress={() => void segarkan()} />
        </View>
      ) : (
        <KerangkaStatistik kartu={2} />
      );
  } else {
    isi = (
      <View style={[gaya.kartu, angka.isPlaceholderData ? gaya.redup : null]}>
        <KartuSorot vm={sorotStorting(angka.data, pembanding)} angkaKecil deltaKapsul />
        <KartuSorotTerang vm={kartuDroping(angka.data, pembanding)} angkaKecil />
        <KartuSorotTerang vm={kartuPokokLunas(angka.data, pembanding)} angkaKecil />
        <Text style={[g.judulBagian, gaya.judulBagian]}>RINCIAN</Text>
        <KartuRincianKelompok kelompok={susunRincian(angka.data)} />
        <Text style={g.teksMini}>
          Angka dari catatan yang berlaku; transaksi yang dibatalkan tidak dihitung.
        </Text>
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
      <Text style={gaya.periode} numberOfLines={1}>
        {(bulan?.judul ?? " ").toUpperCase()}
      </Text>
      <PilGulir
        opsi={daftar.map((b) => ({ nilai: b.kunci, label: b.pil }))}
        nilai={bulan?.kunci ?? ""}
        onPilih={setKunci}
      />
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
  periode: { ...HURUF["2xs"], fontWeight: TEBAL.tebal, letterSpacing: 0.8, color: WARNA.redup },
  kartu: { gap: RUANG[3] },
  judulBagian: { marginTop: RUANG[2] },
  /** Bulan baru sedang dimuat: angka lama tetap di tempat, diredupkan. */
  redup: { opacity: 0.45 },
});
