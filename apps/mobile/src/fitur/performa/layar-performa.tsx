import { kunci } from "@opennael/api-client";
import { tanggal as formatTanggal, judul as kapital, LABEL_JENIS } from "@opennael/format";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { rasioJenis, useHariIni } from "@/fitur/lapangan";
import { KartuJatuhTempo } from "@/fitur/tagihan";
import { PilGulir } from "@/komponen/pil-gulir";
import { PilJenis, type SaringJenis } from "@/komponen/pil-jenis";
import { KepalaJudulBesar } from "@/komponen/statistik/kepala-judul-besar";
import { KerangkaStatistik } from "@/komponen/statistik/kerangka-statistik";
import { useRuangTab } from "@/komponen/tab-mengambang";
import { g } from "@/komponen/ui/gaya-bersama";
import { PesanGalat } from "@/komponen/ui/isian";
import { Spanduk } from "@/komponen/ui/spanduk";
import { Tombol } from "@/komponen/ui/tombol";
import { kueri } from "@/lib/api";
import { bulanSebelumnya, daftarBulanBerdata } from "@/lib/bulan";
import { useSesi } from "@/lib/sesi";
import { useTarikSegarkan } from "@/lib/tarik-segarkan";
import { AKSEN, RUANG } from "@/tema";
import { useDataPerforma } from "./data";
import { susunKalenderPerforma } from "./inti/kalender-performa";
import { bandingKinerja, ringkasUkuran } from "./inti/performa";
import { HeroPerforma } from "./komponen/hero-performa";
import { KalenderPerforma } from "./komponen/kalender-performa";
import { KartuGrafik } from "./komponen/kartu-grafik";
import { KartuHariIni } from "./komponen/kartu-hari-ini";
import { KartuTigaUkuran } from "./komponen/kartu-tiga-ukuran";

/**
 * PERFORMA (tab kedua Mode Rekap; rupa aplikasi lama, 27 Nov 2026) — satu gulungan:
 *
 *   Nael-Demo Minggu, 6 Des 2026            ← nama depan + tanggal kantor (6 Des 2026)
 *   Performa                                 ← judul besar (kepala tab disembunyikan)
 *   [Bulan Ini][Bulan Lalu][Oktober 26] …    ← pil bulan BERDATA (sama dengan Ringkasan)
 *   [Semua][Harian][Mingguan][Tempoan]       ← pil jenis
 *   [Semua] = tiga ukuran berdampingan (Harian rupiah · Mingguan tepat hari tagih · Tempoan lunas
 *            tepat jatuh tempo; N3/N4, 6 Des 2026) + nasabah hari ini; ketuk = pil jenis itu
 *   [satu jenis] kartu utama: cincin rata-rata % + tingkat + rupiah / "tepat dari wajib" +
 *                [↗ 4 poin] "Kinerja naik 4 poin dibanding bulan lalu (87%)"
 *   (Bulan Ini) Hari Ini — % hari ini + dicatat/bayar/libur/sisa + setoran (gabungan, 6 Des 2026);
 *               tempoan: + Jatuh Tempo
 *   grafik per hari tagih (warna tingkat) + sorotan + legenda
 *   kalender kinerja sebulan (warna tingkat, ketuk = rincian hari itu; 6 Des 2026)
 *
 * Aturan-usaha N (N1 harian rupiah, N3 mingguan & tempoan PER ORANG, N4 tiga ukuran); tingkat lima warna dari
 * aplikasi lama (`komponen/statistik/tingkat.ts`). Laporan sore di Ringkasan (pil Hari Ini).
 */
export function LayarPerforma() {
  const atas = useSafeAreaInsets().top;
  const ruangTab = useRuangTab();
  const klien = useQueryClient();
  const [kunciBulan, setKunciBulan] = useState<string | null>(null);
  const [saring, setSaring] = useState<SaringJenis>("semua");
  const jenis = saring === "semua" ? null : saring;

  // Pil bulan: Bulan Ini + bulan lain yang berdata (aturan sama dengan Ringkasan, 6 Des 2026).
  const tanggal = useHariIni().data?.kalender.tanggal;
  const bulanAda = useQuery(kueri.lapangan.bulanRingkasan());
  const daftar = useMemo(
    () => (tanggal ? daftarBulanBerdata(tanggal, bulanAda.data ?? []) : []),
    [tanggal, bulanAda.data],
  );
  const bulan = daftar.find((b) => b.kunci === kunciBulan) ?? daftar[0] ?? null;
  // Tiga jenis selalu dibaca (pil Semua = tiga ukuran berdampingan, N4); kunci kueri sama
  // dengan pil satu jenis, jadi pindah pil tanpa permintaan baru.
  const dH = useDataPerforma(bulan, "harian");
  const dM = useDataPerforma(bulan, "mingguan");
  const dT = useDataPerforma(bulan, "tempoan");
  const d = jenis === "mingguan" ? dM : jenis === "tempoan" ? dT : dH;
  // Pembanding: bulan penuh sebelumnya bila berdata. Tanpa pembanding, kait kedua membaca bulan
  // yang SAMA (kunci kueri sama → tanpa permintaan tambahan) dan hasilnya diabaikan.
  const bulanLalu =
    bulan && (bulanAda.data ?? []).includes(bulanSebelumnya(bulan).kunci)
      ? bulanSebelumnya(bulan)
      : null;
  const dLalu = useDataPerforma(bulanLalu ?? bulan, jenis ?? "harian");
  const namaDepan = kapital(useSesi()?.pengguna.nama.split(" ")[0] ?? "");
  const pinjaman = dH.tagihan.data;
  const rasioSemua = useMemo(
    () => (pinjaman && tanggal ? rasioJenis(pinjaman, tanggal, null) : null),
    [pinjaman, tanggal],
  );

  // Semua bacaan berawalan `lapangan`: satu invalidasi menyegarkan semuanya.
  const segarkan = useCallback(
    () => klien.invalidateQueries({ queryKey: kunci.lapangan }),
    [klien],
  );
  const { aktif: menarik, tarik } = useTarikSegarkan(segarkan);

  const p = d.performa;
  const r = d.rasio;
  const masukKerja = d.hariIni.data?.hari?.absensi === "masuk_kerja";
  const keLaporan = () => router.push("/kolektor/mutasi-kas");

  let isi: React.ReactNode;
  if (!bulan || (!p && !d.deret.isError)) {
    isi = d.hariIni.isError ? (
      <View style={g.tumpuk3}>
        <PesanGalat pesan={d.hariIni.error?.message} />
        <Tombol judul="Coba lagi" ikon="refresh-cw" onPress={() => void segarkan()} />
      </View>
    ) : (
      <KerangkaStatistik />
    );
  } else if (!p) {
    isi = (
      <View style={g.tumpuk3}>
        <PesanGalat pesan={d.deret.error?.message} />
        <Tombol judul="Coba lagi" ikon="refresh-cw" onPress={() => void segarkan()} />
      </View>
    );
  } else if (jenis === null) {
    // Pil Semua: tiga ukuran berdampingan (beda satuan, tak dijumlah) + nasabah hari ini.
    isi = (
      <View style={[gaya.susun, dH.ganti || dM.ganti || dT.ganti ? gaya.redup : null]}>
        <KartuTigaUkuran
          ukuran={[
            { jenis: "harian", p: dH.performa },
            { jenis: "mingguan", p: dM.performa },
            { jenis: "tempoan", p: dT.performa },
          ]}
          onPilih={setSaring}
        />
        {bulan.bulanIni ? (
          <KartuHariIni
            p={null}
            rasio={masukKerja ? rasioSemua : null}
            rasioSaja
            onLaporan={keLaporan}
          />
        ) : null}
      </View>
    );
  } else {
    const kataBulan = bulan.bulanIni ? "bulan ini" : bulan.pil;
    isi = (
      <View style={[gaya.susun, d.ganti ? gaya.redup : null]}>
        <HeroPerforma
          overline={`Rata-rata ${kataBulan} · ${LABEL_JENIS[jenis]}`}
          banding={(() => {
            const lalu = bulanLalu && !dLalu.ganti ? dLalu.performa?.rataRata : null;
            const vm = bandingKinerja(p.rataRata, lalu ?? null);
            return vm && lalu != null ? { vm, lalu } : null;
          })()}
          persen={p.rataRata}
          ringkas={ringkasUkuran(p, jenis)}
          catatan={
            p.hariDinilai > 0
              ? `Dari ${p.hariDinilai} hari tagih selesai · hari ini, Minggu & libur kantor tidak dihitung`
              : bulan.bulanIni
                ? "Belum ada hari tagih selesai yang bisa dinilai bulan ini."
                : `Tidak ada hari tagih yang bisa dinilai di ${bulan.pil}.`
          }
        />

        {bulan.bulanIni ? (
          <>
            <KartuHariIni
              p={p}
              rasio={masukKerja && jenis !== "tempoan" ? r : null}
              // Laporan sore dibuka dari layar Mutasi Kas.
              onLaporan={keLaporan}
            />
            {jenis === "tempoan" && d.jatuhTempo ? (
              <KartuJatuhTempo r={d.jatuhTempo} aksen={AKSEN} />
            ) : null}
          </>
        ) : null}

        <KartuGrafik
          p={p}
          kosong={
            bulan.bulanIni
              ? "Belum ada hari tagih bulan ini."
              : `Tidak ada hari tagih di ${bulan.pil}.`
          }
        />
        {tanggal ? (
          <KalenderPerforma pekan={susunKalenderPerforma(bulan.kunci, tanggal, p.titik)} />
        ) : null}
      </View>
    );
  }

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
        judul="Performa"
        apaAdanya
      />
      <View style={g.tumpuk2}>
        <PilGulir
          opsi={daftar.map((b) => ({ nilai: b.kunci, label: b.pil }))}
          nilai={bulan?.kunci ?? ""}
          onPilih={setKunciBulan}
        />
        <PilJenis nilai={saring} onPilih={setSaring} />
      </View>
      {d.hariIni.isError || d.tagihan.isError || (d.deret.isError && p) ? (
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
  isi: { gap: RUANG[4], paddingHorizontal: RUANG[5] },
  susun: { gap: RUANG[3] },
  /** Bulan/jenis baru sedang dimuat: angka lama tetap di tempat, diredupkan. */
  redup: { opacity: 0.45 },
});
