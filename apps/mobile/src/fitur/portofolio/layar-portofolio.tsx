import { kunci } from "@opennael/api-client";
import { tanggal as formatTanggal, judul as kapital } from "@opennael/format";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHariIni } from "@/fitur/lapangan";
import { PilGulir } from "@/komponen/pil-gulir";
import { KartuSorot } from "@/komponen/statistik/kartu-sorot";
import { KartuSorotTerang } from "@/komponen/statistik/kartu-sorot-terang";
import { KepalaJudulBesar } from "@/komponen/statistik/kepala-judul-besar";
import { KerangkaStatistik } from "@/komponen/statistik/kerangka-statistik";
import { useRuangTab } from "@/komponen/tab-mengambang";
import { g } from "@/komponen/ui/gaya-bersama";
import { PesanGalat } from "@/komponen/ui/isian";
import { Spanduk } from "@/komponen/ui/spanduk";
import { Tombol } from "@/komponen/ui/tombol";
import { useSesi } from "@/lib/sesi";
import { useTarikSegarkan } from "@/lib/tarik-segarkan";
import { AKSEN, RUANG } from "@/tema";
import { useDataPortofolio } from "./data";
import { susunPortofolio, TOPIK_PORTOFOLIO, type TopikPortofolio } from "./inti/kartu-portofolio";
import { portofolioUntuk } from "./inti/portofolio";
import { BagianPemutihan } from "./komponen/bagian-pemutihan";
import { BagianSelesai } from "./komponen/bagian-selesai";
import { KartuArusTabungan } from "./komponen/kartu-arus-tabungan";

/**
 * PORTOFOLIO (tab pertama Mode Rekap; rupa aplikasi lama 27 Nov, ber-delta 28 Nov, per topik
 * 6 Des 2026) — pegangan kolektor saat ini:
 *
 *   Ciko Minggu, 6 Des 2026             ← nama depan pengguna + tanggal kantor (apa adanya)
 *   Portofolio                           ← judul besar (kepala tab disembunyikan)
 *   [Saldo][Target][Tabungan][Pemutihan][Selesai] ← pil topik (bawaan Saldo; tanpa permintaan baru)
 *   Saldo    — ███ SALDO LAPANGAN ███ (semua: Rp … [↗ 11%], Berjalan · Macet) ·
 *              PER JENIS: Saldo Harian · Mingguan · Tempoan (kartu terang, isi sama)
 *   Tabungan — ███ TABUNGAN NASABAH ███ (Rp … [↗ %], Berjalan · Macet) · Arus Bulan Ini
 *   Target   — ███ TARGET HARIAN ███ (Rp … /hari [↗ %]) · JENIS LAIN: Target Mingguan · Tempoan
 *   Selesai  — ███ POKOK LUNAS BULAN INI ███ (Rp · N pinjaman · sepanjang masa) · cari · kartu per
 *              kampung + rel (SUDAH PINJAM LAGI / BELUM PINJAM LAGI / DIBLOKIR)
 *   Pemutihan — ███ SALDO DIPUTIHKAN ███ (Rp … · N nasabah) · cari · kartu per kampung + rel
 *
 * Isi & urutan di `inti/kartu-portofolio.ts` (diuji); komponen kartu bersama `komponen/statistik`.
 */
export function LayarPortofolio() {
  const atas = useSafeAreaInsets().top;
  const ruangTab = useRuangTab();
  const klien = useQueryClient();
  const data = useDataPortofolio();
  const hariIni = useHariIni();
  const [topik, setTopik] = useState<TopikPortofolio>("saldo");
  // Overline: nama depan pengguna + tanggal kantor — "Ciko Minggu, 6 Des 2026" (pemilik 6 Des 2026).
  const namaDepan = kapital(useSesi()?.pengguna.nama.split(" ")[0] ?? "");

  const segarkan = useCallback(
    () => klien.invalidateQueries({ queryKey: kunci.lapangan }),
    [klien],
  );
  const { aktif: menarik, tarik } = useTarikSegarkan(segarkan);

  const vm = useMemo(
    () => (data.data ? susunPortofolio(data.data, topik) : null),
    [data.data, topik],
  );
  const tanggal = hariIni.data?.kalender.tanggal;

  return (
    <ScrollView
      style={g.layar}
      contentContainerStyle={[gaya.isi, { paddingTop: atas + RUANG[3], paddingBottom: ruangTab }]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={menarik}
          onRefresh={tarik}
          tintColor={AKSEN.teks}
          colors={[AKSEN.teks]}
          progressViewOffset={atas}
        />
      }
    >
      <KepalaJudulBesar
        overline={[namaDepan, tanggal ? formatTanggal(tanggal, "panjang") : ""]
          .filter(Boolean)
          .join(" ")}
        apaAdanya
        judul="Portofolio"
      />
      <PilGulir opsi={TOPIK_PORTOFOLIO} nilai={topik} onPilih={setTopik} />

      {data.isError && data.data ? (
        <Spanduk
          judul="Gagal menyegarkan"
          isi="Data mungkin belum terbaru. Tarik ke bawah untuk mencoba lagi."
        />
      ) : null}

      {topik === "pemutihan" ? (
        <BagianPemutihan />
      ) : topik === "selesai" ? (
        <BagianSelesai sepanjangMasa={data.data ? portofolioUntuk(data.data, null).lunas : null} />
      ) : vm ? (
        <View style={gaya.kartu}>
          {vm.sorot ? <KartuSorot vm={vm.sorot} angkaSedang deltaKapsul /> : null}
          {vm.perJenis ? (
            <View style={g.bagian}>
              <Text style={[g.judulBagian, gaya.judulBagian]}>{vm.perJenis.judul}</Text>
              {vm.perJenis.kartu.map((s) => (
                <KartuSorotTerang key={s.label} vm={s} />
              ))}
            </View>
          ) : null}
          {vm.arusTabungan ? <KartuArusTabungan vm={vm.arusTabungan} /> : null}
          {vm.catatan ? <Text style={g.teksMini}>{vm.catatan}</Text> : null}
        </View>
      ) : data.isError ? (
        <View style={g.tumpuk3}>
          <PesanGalat pesan={data.error.message} />
          <Tombol judul="Coba lagi" ikon="refresh-cw" onPress={() => void segarkan()} />
        </View>
      ) : (
        <KerangkaStatistik kartu={3} />
      )}
    </ScrollView>
  );
}

const gaya = StyleSheet.create({
  isi: { gap: RUANG[4], paddingHorizontal: RUANG[5] },
  kartu: { gap: RUANG[3] },
  judulBagian: { marginTop: RUANG[2] },
});
