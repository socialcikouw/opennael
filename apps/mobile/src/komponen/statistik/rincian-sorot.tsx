import { rupiah } from "@opennael/format";
import { StyleSheet, Text, View } from "react-native";
import { HURUF, RUANG, SUDUT, TEBAL, WARNA } from "@/tema";
import { KapsulPersen } from "./tanda-selisih";
import { type BarisSorotVM, type KepingVM, teksNilai } from "./tipe";

/**
 * RINCIAN KARTU SOROT bernominal besar (Saldo Lapangan Portofolio, 6 Des 2026): baris per jenis
 * di bawah angka dan keping rinci Berjalan · Macet. Dipakai `KartuSorot` (`vm.baris`,
 * `deltaKapsul`).
 */

/**
 * Baris di bawah angka besar — dua tingkat supaya nominal puluhan miliar tak berhimpit:
 * kiri label (12 pt) di atas keterangan (11 pt redup), kanan nominal (14 pt tebal) rata kanan,
 * menyusut sendiri bila kolomnya masih kurang. Antarbaris garis tipis.
 */
export function DaftarBaris({ baris }: { baris: readonly BarisSorotVM[] }) {
  return (
    <View>
      {baris.map((b, i) => (
        <View key={b.label} style={[gaya.baris, i > 0 ? gaya.barisGaris : null]}>
          <View style={gaya.barisKiri}>
            <Text style={gaya.barisLabel} numberOfLines={1}>
              {b.label}
            </Text>
            <Text style={gaya.barisKet} numberOfLines={1}>
              {b.keterangan}
            </Text>
          </View>
          <Text
            style={gaya.barisNilai}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
          >
            {rupiah(b.nilai)}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** Keping rinci berdampingan (Berjalan · Macet). */
export function DeretKepingRinci({
  keping,
  kecil = false,
}: {
  keping: readonly KepingVM[];
  /** Rupa ringkas (Ringkasan per bulan): nominal 13 pt (bawaan 15 pt), tanpa baris besaran delta — persen cukup di kapsul. */
  kecil?: boolean;
}) {
  return (
    <View style={gaya.deret}>
      {keping.map((k) => (
        <KepingRinci key={k.label} k={k} kecil={kecil} />
      ))}
    </View>
  );
}

/** Satu keping rinci selebar kartu (mis. Tabungan Keluar di bawah Murni · Pelunasan, Ringkasan). */
export function KepingRinciTunggal({ k, kecil = false }: { k: KepingVM; kecil?: boolean }) {
  return (
    <View style={gaya.deret}>
      <KepingRinci k={k} kecil={kecil} />
    </View>
  );
}

const WARNA_TITIK = [WARNA.komposisiSorot1, WARNA.komposisiSorot2, WARNA.komposisiSorot3];

/**
 * KEPING RINCI (Saldo Lapangan, 6 Des 2026 permintaan pemilik "lebih rapi"):
 *
 *   ● Berjalan        [↗ 12%]   ← titik sewarna bar, label 11 pt; kapsul persen 10 pt di kanan
 *   Rp 450.000.000              ← 15 pt tebal, menyusut sendiri bila puluhan miliar
 *   40 nasabah                  ← keterangan 11 pt redup (bila ada)
 *   +Rp 48.000.000              ← besaran 11 pt berwarna arti (Tetap = putih)
 *
 * Tanpa pembanding: hanya label & nominal.
 */
function KepingRinci({ k, kecil }: { k: KepingVM; kecil: boolean }) {
  const s = k.selisih;
  const warnaBesaran =
    s?.nada === "baik"
      ? WARNA.suksesDiAtasFoto
      : s?.nada === "buruk"
        ? WARNA.bahayaDiAtasFoto
        : WARNA.teksSorot;
  return (
    <View style={gaya.keping}>
      <View style={gaya.kepala}>
        {k.titik !== undefined ? (
          <View
            style={[gaya.titik, { backgroundColor: WARNA_TITIK[k.titik % WARNA_TITIK.length] }]}
          />
        ) : null}
        <Text style={gaya.label} numberOfLines={1}>
          {k.label}
        </Text>
        {s ? <KapsulPersen vm={s} kecil mini={kecil} /> : null}
      </View>
      <Text
        style={[gaya.nilai, kecil ? gaya.nilaiKecil : null]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
      >
        {teksNilai(k.nilai, k.satuan, rupiah)}
      </Text>
      {k.keterangan ? (
        <Text style={gaya.keterangan} numberOfLines={1}>
          {k.keterangan}
        </Text>
      ) : null}
      {s && !kecil ? (
        <Text
          style={[gaya.besaran, { color: warnaBesaran }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
        >
          {s.besaran}
        </Text>
      ) : null}
    </View>
  );
}

const gaya = StyleSheet.create({
  baris: {
    flexDirection: "row",
    alignItems: "center",
    gap: RUANG[3],
    paddingVertical: RUANG[2],
  },
  barisGaris: { borderTopWidth: 1, borderTopColor: WARNA.isiSorot },
  barisKiri: { flexShrink: 0 },
  barisLabel: { ...HURUF.xs, fontWeight: TEBAL.semi, color: WARNA.teksSorot },
  barisKet: { ...HURUF["2xs"], color: WARNA.teksSorotRedup },
  barisNilai: {
    ...HURUF.sm,
    flex: 1,
    textAlign: "right",
    fontWeight: TEBAL.tebal,
    color: WARNA.teksSorot,
    fontVariant: ["tabular-nums"],
  },
  deret: { flexDirection: "row", gap: RUANG[2.5] },
  keping: {
    flex: 1,
    minWidth: 0,
    gap: RUANG[1],
    paddingHorizontal: RUANG[3],
    paddingVertical: RUANG[2.5],
    borderRadius: SUDUT.besar - 2,
    backgroundColor: WARNA.isiSorot,
  },
  kepala: { flexDirection: "row", alignItems: "center", gap: RUANG[1.5] },
  titik: { width: 7, height: 7, borderRadius: 4 },
  label: { ...HURUF["2xs"], flex: 1, fontWeight: TEBAL.semi, color: WARNA.teksSorotRedup },
  nilaiKecil: { fontSize: 13, lineHeight: 18 },
  nilai: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: TEBAL.tebal,
    color: WARNA.teksSorot,
    fontVariant: ["tabular-nums"],
  },
  keterangan: { ...HURUF["2xs"], color: WARNA.teksSorotRedup },
  besaran: { ...HURUF["2xs"], fontWeight: TEBAL.semi, fontVariant: ["tabular-nums"] },
});
