import { rupiah } from "@opennael/format";
import { StyleSheet, Text, View } from "react-native";
import {
  type BagianTeksVM,
  type KepingVM,
  type SorotVM,
  teksNilai,
} from "@/komponen/statistik/tipe";
import { Ikon } from "@/komponen/ui/ikon";
import { AKSEN, HURUF, RUANG, SUDUT, TEBAL, WARNA } from "@/tema";
import { BarKomposisi } from "./bar-komposisi";
import { KapsulTerang } from "./kapsul-terang";
import type { SelisihVM } from "./komposisi";

const WARNA_TITIK = [WARNA.komposisi1, WARNA.komposisi2, WARNA.komposisi3];

/** Warna tulisan menurut arti delta di atas permukaan terang. */
const warnaNada = (nada: SelisihVM["nada"] | BagianTeksVM["nada"]) =>
  nada === "baik" ? WARNA.sukses : nada === "buruk" ? WARNA.bahaya : WARNA.teks;

/**
 * KARTU SOROT TERANG (6 Des 2026) — kartu Saldo/Target per jenis Portofolio, Droping Ringkasan — isi sama lengkapnya dengan kartu pekat, dalam rupa terang supaya kartu pekat tetap
 * satu-satunya di layar:
 *
 *   [ikon] Saldo Harian                     7% macet
 *   Rp 21.500.000  [↗ 13%]
 *   Saldo naik Rp 2.500.000 dibanding bulan lalu
 *   ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬ ● Berjalan 93% ● Macet 7%
 *   ┌ ● Berjalan   [↗ 11%] ┐ ┌ ● Macet      [↗ 50%] ┐
 *   │ Rp 20.000.000         │ │ Rp 1.500.000          │
 *   │ 40 nasabah            │ │ 3 nasabah             │
 *   │ +Rp 2.000.000         │ │ +Rp 500.000           │
 *
 * Angka 0 tanpa pembanding = kartu ringkas `teksKosong` (bawaan "Belum ada pinjaman aktif").
 */
export function KartuSorotTerang({
  vm,
  angkaKecil = false,
}: {
  vm: SorotVM;
  /** Rupa ringkas (Ringkasan per bulan): angka 20 pt (bawaan 24), keping berbaris ke bawah 13 pt tanpa baris besaran delta. */
  angkaKecil?: boolean;
}) {
  const kosong = vm.nilai === 0 && vm.selisih === null;
  return (
    <View style={gaya.kartu}>
      <View style={gaya.kepala}>
        <View style={[gaya.ikon, { backgroundColor: AKSEN.lembut }]}>
          <Ikon nama={vm.ikon} ukuran={16} warna={AKSEN.teks} />
        </View>
        <Text style={gaya.judul} numberOfLines={1}>
          {vm.label}
        </Text>
        {vm.lencana ? (
          <View style={gaya.lencana}>
            <Text style={gaya.lencanaTeks}>{vm.lencana}</Text>
          </View>
        ) : null}
      </View>

      {kosong ? (
        <Text style={gaya.kosong}>{vm.teksKosong ?? "Belum ada pinjaman aktif"}</Text>
      ) : (
        <>
          <View>
            <View style={gaya.angkaBaris}>
              <Text
                style={[gaya.nilai, angkaKecil ? gaya.nilaiKecil : null]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
              >
                {rupiah(vm.nilai)}
              </Text>
              {vm.akhiran ? <Text style={gaya.akhiran}>{vm.akhiran}</Text> : null}
              {vm.selisih ? <KapsulTerang s={vm.selisih} /> : null}
            </View>
            <Text style={[gaya.keterangan, angkaKecil ? gaya.keteranganKecil : null]}>
              {(vm.rumusBagian ?? [{ teks: vm.rumus }]).map((b, i) => (
                <Text
                  // biome-ignore lint/suspicious/noArrayIndexKey: potongan kalimat tetap urutannya
                  key={i}
                  style={b.nada ? [gaya.keteranganTebal, { color: warnaNada(b.nada) }] : null}
                >
                  {b.teks}
                </Text>
              ))}
            </Text>
          </View>
          {vm.segmen && vm.nilai > 0 ? <BarKomposisi segmen={vm.segmen} /> : null}
          <View style={angkaKecil ? gaya.tumpuk : gaya.deret}>
            {vm.keping.map((k) => (
              <KepingTerang key={k.label} k={k} kecil={angkaKecil} />
            ))}
          </View>
        </>
      )}
    </View>
  );
}

function KepingTerang({ k, kecil }: { k: KepingVM; kecil: boolean }) {
  const s = k.selisih;
  return (
    <View style={[gaya.keping, kecil ? gaya.kepingTumpuk : null]}>
      <View style={gaya.kepingKepala}>
        {k.titik !== undefined ? (
          <View
            style={[gaya.titik, { backgroundColor: WARNA_TITIK[k.titik % WARNA_TITIK.length] }]}
          />
        ) : null}
        <Text style={gaya.kepingLabel} numberOfLines={1}>
          {k.label}
        </Text>
        {s ? <KapsulTerang s={s} kecil mini={kecil} /> : null}
      </View>
      <Text
        style={[gaya.kepingNilai, kecil ? gaya.kepingNilaiKecil : null]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
      >
        {teksNilai(k.nilai, k.satuan, rupiah)}
      </Text>
      {k.keterangan ? (
        <Text style={gaya.kepingKet} numberOfLines={1}>
          {k.keterangan}
        </Text>
      ) : null}
      {s && !kecil ? (
        <Text
          style={[gaya.kepingBesaran, { color: warnaNada(s.nada) }]}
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
  kartu: {
    gap: RUANG[3],
    padding: RUANG[4],
    borderRadius: SUDUT.besar + 2,
    borderWidth: 1,
    borderColor: WARNA.garis,
    backgroundColor: WARNA.permukaan,
  },
  kepala: { flexDirection: "row", alignItems: "center", gap: RUANG[2.5] },
  ikon: {
    width: 32,
    height: 32,
    borderRadius: SUDUT.kecil + 2,
    alignItems: "center",
    justifyContent: "center",
  },
  judul: { ...HURUF.sm, flex: 1, fontWeight: TEBAL.tebal, color: WARNA.teks },
  lencana: {
    paddingHorizontal: RUANG[2],
    paddingVertical: 2,
    borderRadius: SUDUT.bulat,
    backgroundColor: WARNA.bahayaMuda,
  },
  lencanaTeks: { ...HURUF["2xs"], fontWeight: TEBAL.ekstra, color: WARNA.bahayaTua },
  kosong: { ...HURUF.xs, color: WARNA.redup },
  angkaBaris: { flexDirection: "row", alignItems: "center", gap: RUANG[2] },
  akhiran: { ...HURUF["2xs"], marginLeft: -RUANG[1], color: WARNA.redup },
  nilaiKecil: { ...HURUF.xl, letterSpacing: -0.3 },
  nilai: {
    ...HURUF["2xl"],
    flexShrink: 1,
    fontWeight: TEBAL.ekstra,
    letterSpacing: -0.5,
    color: WARNA.teks,
    fontVariant: ["tabular-nums"],
  },
  keterangan: { ...HURUF["2xs"], marginTop: RUANG[0.5], color: WARNA.redup },
  keteranganKecil: { ...HURUF["3xs"] },
  keteranganTebal: { fontWeight: TEBAL.tebal },
  deret: { flexDirection: "row", gap: RUANG[2.5] },
  /** Keping berbaris ke bawah (rupa ringkas). */
  tumpuk: { gap: RUANG[2] },
  kepingTumpuk: { flex: 0 },
  keping: {
    flex: 1,
    minWidth: 0,
    gap: RUANG[1],
    paddingHorizontal: RUANG[3],
    paddingVertical: RUANG[2.5],
    borderRadius: SUDUT.besar - 2,
    backgroundColor: WARNA.latar,
  },
  kepingKepala: { flexDirection: "row", alignItems: "center", gap: RUANG[1.5] },
  titik: { width: 7, height: 7, borderRadius: 4 },
  kepingLabel: { ...HURUF["2xs"], flex: 1, fontWeight: TEBAL.semi, color: WARNA.teksKedua },
  kepingNilaiKecil: { fontSize: 13, lineHeight: 18 },
  kepingNilai: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: TEBAL.tebal,
    color: WARNA.teks,
    fontVariant: ["tabular-nums"],
  },
  kepingKet: { ...HURUF["2xs"], color: WARNA.redup },
  kepingBesaran: { ...HURUF["2xs"], fontWeight: TEBAL.semi, fontVariant: ["tabular-nums"] },
});
