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
import {
  kelompokPemutihan,
  keteranganHutang,
  LENCANA_PEMUTIHAN,
  ringkasPemutihan,
} from "../inti/pemutihan";
import { DaftarRiwayat } from "./daftar-riwayat";
import { KartuRiwayat } from "./kartu-riwayat";

/**
 * TAB PEMUTIHAN (Portofolio, 6 Des 2026 — permintaan pemilik "sederhana tapi mendetail"):
 *
 *   ███ HUTANG DIPUTIHKAN ███  Rp 3.425.000          ← saldo − tabungan nasabahnya
 *       Saldo Rp 3.580.000 dikurangi Tabungan Rp 155.000
 *       2 kabur, 2 macet, 2 meninggal
 *   [🔍 Cari nama atau kampung]
 *   [2] PULE                         Rp 800.000
 *    ├─ kartu (lencana MACET TOTAL / PINDAH/KABUR / MENINGGAL)
 *    ╰─ …
 *
 * Data: `GET /lapangan/pemutihan` (pinjaman diputihkan nasabah pegangan), urut rute kolektor.
 */
export function BagianPemutihan() {
  const data = useQuery(kueri.lapangan.pemutihan());
  const [cari, setCari] = useState("");
  const cariTunda = useDeferredValue(cari);
  const kelompok = useMemo(
    () => (data.data ? kelompokPemutihan(data.data, cariTunda) : []),
    [data.data, cariTunda],
  );
  const ringkas = data.data ? ringkasPemutihan(data.data) : null;

  if (data.isPending) return <KerangkaStatistik kartu={2} />;
  if (!data.data || !ringkas) return <PesanGalat pesan={data.error?.message} />;

  return (
    <View style={gaya.bagian}>
      <BingkaiSorot ikon="eraser" label="Hutang Diputihkan">
        <AngkaSorot nilai={ringkas.hutang} rumus={keteranganHutang(ringkas)} sedang />
      </BingkaiSorot>
      <DaftarRiwayat
        adaData={data.data.length > 0}
        cari={cari}
        onCari={setCari}
        kelompok={kelompok}
        arti={(t) => `saldo diputihkan ${rupiah(t)}`}
        kosong={{
          ikon: "eraser",
          judul: "Belum ada pemutihan",
          isi: "Piutang yang dihapus bos (macet total, pindah/kabur, meninggal) tampil di sini.",
        }}
        render={(p, akhir) => (
          <KartuRiwayat
            jenis={p.jenis}
            nama={p.nasabah.nama}
            lencana={LENCANA_PEMUTIHAN[p.alasan]}
            sub={[
              `${tampilKampung(p.nasabah.kampung)} · pinjaman ke-${p.pinjamanKe}`,
              `Diputihkan ${tanggalHariBulan(p.tanggalDiputihkan)}`,
            ]}
            {...(p.keterangan ? { kutipan: p.keterangan } : {})}
            kiri={{ label: "Pokok", nilai: rupiah(p.pokok) }}
            kanan={{ label: "Saldo Diputihkan", nilai: rupiah(p.saldo) }}
            kananBahaya
            akhir={akhir}
            onBuka={() =>
              router.push({ pathname: "/kolektor/buku/[id]", params: { id: p.nasabah.id } })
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
