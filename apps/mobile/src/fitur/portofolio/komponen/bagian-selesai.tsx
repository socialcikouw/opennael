import { rupiah, tampilKampung, tanggalHariBulan } from "@opennael/format";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useDeferredValue, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { AngkaSorot, BingkaiSorot } from "@/komponen/statistik/kartu-sorot";
import { KerangkaStatistik } from "@/komponen/statistik/kerangka-statistik";
import { PesanGalat } from "@/komponen/ui/isian";
import { kueri } from "@/lib/api";
import { RUANG } from "@/tema";
import { kelompokPerKampung, selangHari } from "../inti/per-kampung";
import { LENCANA_LUNAS, ringkasLunas } from "../inti/selesai";
import { DaftarRiwayat } from "./daftar-riwayat";
import { KartuRiwayat } from "./kartu-riwayat";

/**
 * TAB SELESAI (Portofolio, 6 Des 2026 — dirombak mirip tab Pemutihan, usulan disetujui pemilik):
 *
 *   ███ POKOK LUNAS BULAN INI ███  Rp 6.000.000
 *       6 pinjaman lunas · tabungan keluar Rp 900.000
 *       Sepanjang masa 132 pinjaman · Rp 130.000.000
 *   [🔍 Cari nama atau kampung]
 *   [3] PULE                         Rp 3.000.000
 *    ├─ kartu (lencana SUDAH PINJAM LAGI / BELUM PINJAM LAGI / DIBLOKIR)
 *    ╰─ …
 *
 * Data: `GET /lapangan/lunas` (lunas bulan ini, nasabah pegangan, urut rute); angka sepanjang
 * masa dari Portofolio (`sepanjangMasa`).
 */
export function BagianSelesai(props: { sepanjangMasa: { jumlah: number; pokok: number } | null }) {
  const data = useQuery(kueri.lapangan.lunas());
  const [cari, setCari] = useState("");
  const cariTunda = useDeferredValue(cari);
  const kelompok = useMemo(
    () => (data.data ? kelompokPerKampung(data.data, (l) => l.pokok, cariTunda) : []),
    [data.data, cariTunda],
  );

  if (data.isPending) return <KerangkaStatistik kartu={2} />;
  if (!data.data) return <PesanGalat pesan={data.error?.message} />;
  const ringkas = ringkasLunas(data.data, props.sepanjangMasa);

  return (
    <View style={gaya.bagian}>
      <BingkaiSorot ikon="badge-check" label="Pokok Lunas Bulan Ini">
        <AngkaSorot nilai={ringkas.pokok} rumus={ringkas.keterangan} sedang />
      </BingkaiSorot>
      <DaftarRiwayat
        adaData={data.data.length > 0}
        cari={cari}
        onCari={setCari}
        kelompok={kelompok}
        arti={(t) => `pokok lunas ${rupiah(t)}`}
        kosong={{
          ikon: "badge-check",
          judul: "Belum ada yang lunas bulan ini",
          isi: "Pinjaman yang dibayar habis bulan ini tampil di sini, per kampung.",
        }}
        render={(l, akhir) => (
          <KartuRiwayat
            jenis={l.jenis}
            nama={l.nasabah.nama}
            lencana={LENCANA_LUNAS[l.setelah]}
            sub={[
              `${tampilKampung(l.nasabah.kampung)} · pinjaman ke-${l.pinjamanKe}`,
              `Lunas ${tanggalHariBulan(l.tanggalLunas)} · ${selangHari(l.tanggalAkad, l.tanggalLunas)} hari`,
            ]}
            kiri={{ label: "Pokok", nilai: rupiah(l.pokok) }}
            kanan={{ label: "Tabungan Keluar", nilai: rupiah(l.tabunganKeluar) }}
            akhir={akhir}
            onBuka={() =>
              router.push({ pathname: "/kolektor/buku/[id]", params: { id: l.nasabah.id } })
            }
          />
        )}
      />
    </View>
  );
}

const gaya = StyleSheet.create({
  bagian: { gap: RUANG[3] },
});
