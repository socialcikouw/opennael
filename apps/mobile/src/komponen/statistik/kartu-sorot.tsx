import { rupiah } from "@opennael/format";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { NamaIkon } from "@/komponen/ui/daftar-ikon";
import { Ikon } from "@/komponen/ui/ikon";
import { HURUF, RUANG, SUDUT, TEBAL, WARNA } from "@/tema";
import { BarKomposisi } from "./bar-komposisi";
import { KapsulPersen, TandaSelisih } from "./tanda-selisih";
import {
  type BagianTeksVM,
  type BarisSorotVM,
  type KepingVM,
  type SorotVM,
  teksNilai,
} from "./tipe";

/**
 * KARTU SOROT — satu-satunya bidang pekat (`latarSorot`) di layar Rekap (Ringkasan,
 * Portofolio), untuk angka yang paling dicari (gaji, mutasi kas, saldo akhir). Rumus dicetak kecil
 * di bawah angka dan bahannya di keping kaki, jadi angka besar bisa dicek dengan mata.
 * Nilai minus tetap terang (merah di atas hitam sulit terbaca), ditandai lencana.
 *
 * `BingkaiSorot`, `AngkaSorot`, `DeretKeping` dipakai juga kartu Mutasi Kas.
 *
 * `angkaSedang`: angka 24 pt (bawaan 34 pt) — untuk nilai yang bisa sampai puluhan miliar
 * (Saldo Lapangan Portofolio: "Rp 99.999.999.999" tetap muat satu baris di HP 360 pt).
 * `persenDiSamping`: persen delta jadi kapsul di kanan angka dan baris delta di bawahnya tak
 * dicetak — besarannya sudah dikatakan keterangan (`rumus`: "Saldo turun Rp … dibanding bulan
 * lalu", Saldo Lapangan).
 */
export function KartuSorot({
  vm,
  angkaSedang,
  persenDiSamping,
}: {
  vm: SorotVM;
  angkaSedang?: boolean;
  persenDiSamping?: boolean;
}) {
  const kapsul = persenDiSamping && vm.selisih?.persen ? vm.selisih : null;
  return (
    <BingkaiSorot ikon={vm.ikon} label={vm.label} lencana={vm.lencana}>
      <AngkaSorot
        nilai={vm.nilai}
        satuan={vm.satuan}
        rumus={vm.rumusBagian ?? vm.rumus}
        sedang={angkaSedang}
        samping={kapsul ? <KapsulPersen vm={kapsul} /> : null}
      />
      {vm.selisih && !persenDiSamping ? <TandaSelisih vm={vm.selisih} sorot /> : null}
      {vm.baris?.length ? <DaftarBaris baris={vm.baris} /> : null}
      {vm.segmen ? <BarKomposisi segmen={vm.segmen} sorot /> : null}
      <DeretKeping keping={vm.keping} />
      {vm.kepingBawah ? (
        <View style={gaya.bawah}>
          <Keping k={vm.kepingBawah} tengah />
        </View>
      ) : null}
    </BingkaiSorot>
  );
}

export function BingkaiSorot(props: {
  ikon: NamaIkon;
  label: string;
  /** Keping kecil di kanan kepala ("Perkiraan", "Laporan Dibuka"). */
  lencana?: string | null;
  children: ReactNode;
}) {
  return (
    <View style={gaya.kartu}>
      <View style={gaya.kepala}>
        <View style={gaya.ikon}>
          <Ikon nama={props.ikon} ukuran={16} warna={WARNA.teksSorot} />
        </View>
        <Text style={gaya.label} numberOfLines={1}>
          {props.label}
        </Text>
        {props.lencana ? (
          <View style={gaya.lencana}>
            <Text style={gaya.lencanaTeks}>{props.lencana}</Text>
          </View>
        ) : null}
      </View>
      {props.children}
    </View>
  );
}

export function AngkaSorot({
  nilai,
  satuan,
  rumus,
  sedang,
  samping,
}: {
  nilai: number;
  satuan?: string | undefined;
  /** Teks biasa, atau potongan yang sebagian berwarna arti (`rumusBagian`). */
  rumus: string | readonly BagianTeksVM[];
  /** Angka 24 pt & keterangan 11 pt (Saldo Lapangan). */
  sedang?: boolean | undefined;
  /** Di kanan angka, rata tengah tegak (kapsul persen). */
  samping?: ReactNode;
}) {
  return (
    <View>
      <View style={gaya.angkaBaris}>
        <Text
          style={[gaya.nilai, sedang ? gaya.nilaiSedang : null]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
        >
          {teksNilai(nilai, satuan, rupiah)}
        </Text>
        {samping}
      </View>
      <Text style={[gaya.rumus, sedang ? gaya.rumusKecil : null]}>
        {typeof rumus === "string"
          ? rumus
          : rumus.map((b, i) => (
              <Text
                // biome-ignore lint/suspicious/noArrayIndexKey: potongan kalimat tetap urutannya
                key={i}
                style={
                  b.nada === "baik"
                    ? gaya.rumusBaik
                    : b.nada === "buruk"
                      ? gaya.rumusBuruk
                      : b.nada === "netral"
                        ? gaya.rumusNetral
                        : null
                }
              >
                {b.teks}
              </Text>
            ))}
      </Text>
    </View>
  );
}

/**
 * Baris di bawah angka besar — dua tingkat supaya nominal puluhan miliar tak berhimpit:
 * kiri label (12 pt) di atas keterangan (11 pt redup), kanan nominal (14 pt tebal) rata kanan,
 * menyusut sendiri bila kolomnya masih kurang. Antarbaris garis tipis.
 */
function DaftarBaris({ baris }: { baris: readonly BarisSorotVM[] }) {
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

export function DeretKeping({ keping }: { keping: readonly KepingVM[] }) {
  return (
    <View style={gaya.deret}>
      {keping.map((k) => (
        <Keping key={k.label} k={k} />
      ))}
    </View>
  );
}

function Keping({ k, tengah }: { k: KepingVM; tengah?: boolean }) {
  return (
    <View style={[gaya.keping, tengah ? gaya.kepingBawah : null]}>
      <Text style={[gaya.kepingLabel, tengah ? gaya.tengah : null]} numberOfLines={1}>
        {k.label}
      </Text>
      <Text
        style={[gaya.kepingNilai, tengah ? gaya.tengah : null]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {teksNilai(k.nilai, k.satuan, rupiah)}
      </Text>
      {k.selisih ? <TandaSelisih vm={k.selisih} sorot kecil /> : null}
    </View>
  );
}

/** Gaya teks di dalam kartu sorot — dipakai isi khusus (Mutasi Kas). */
export const gayaSorot = StyleSheet.create({
  teks: { ...HURUF.sm, color: WARNA.teksSorot },
  teksRedup: { ...HURUF.xs, color: WARNA.teksSorotRedup },
  garis: { height: StyleSheet.hairlineWidth, backgroundColor: WARNA.teksSorotRedup, opacity: 0.4 },
});

const gaya = StyleSheet.create({
  kartu: {
    gap: RUANG[4],
    padding: RUANG[5],
    borderRadius: SUDUT.lebar,
    backgroundColor: WARNA.latarSorot,
  },
  kepala: { flexDirection: "row", alignItems: "center", gap: RUANG[2] },
  ikon: {
    width: 30,
    height: 30,
    borderRadius: SUDUT.kecil + 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: WARNA.isiSorot,
  },
  label: { ...HURUF.sm, flex: 1, fontWeight: TEBAL.tebal, color: WARNA.teksSorot },
  lencana: {
    paddingHorizontal: RUANG[2],
    paddingVertical: 2,
    borderRadius: SUDUT.bulat,
    backgroundColor: WARNA.utamaIsi,
  },
  lencanaTeks: { ...HURUF["2xs"], fontWeight: TEBAL.ekstra, color: WARNA.teksAtasUtama },
  nilai: {
    flexShrink: 1,
    fontSize: 34,
    lineHeight: 40,
    fontWeight: TEBAL.ekstra,
    letterSpacing: -1,
    color: WARNA.teksSorot,
    fontVariant: ["tabular-nums"],
  },
  angkaBaris: { flexDirection: "row", alignItems: "center", gap: RUANG[2] },
  nilaiSedang: { ...HURUF["2xl"], letterSpacing: -0.5 },
  rumus: { ...HURUF.xs, marginTop: RUANG[0.5], color: WARNA.teksSorotRedup },
  rumusKecil: { ...HURUF["2xs"] },
  /** Nominal naik / turun / kata "tetap" di keterangan (warna sama dengan kapsul persen). */
  rumusBaik: { fontWeight: TEBAL.tebal, color: WARNA.suksesDiAtasFoto },
  rumusBuruk: { fontWeight: TEBAL.tebal, color: WARNA.bahayaDiAtasFoto },
  rumusNetral: { fontWeight: TEBAL.tebal, color: WARNA.teksSorot },
  baris: {
    flexDirection: "row",
    alignItems: "center",
    gap: RUANG[3],
    paddingVertical: RUANG[2],
  },
  barisGaris: {
    borderTopWidth: 1,
    borderTopColor: WARNA.isiSorot,
  },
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
    paddingHorizontal: RUANG[3],
    paddingVertical: RUANG[2.5],
    borderRadius: SUDUT.besar - 2,
    backgroundColor: WARNA.isiSorot,
  },
  kepingLabel: { ...HURUF["2xs"], fontWeight: TEBAL.semi, color: WARNA.teksSorotRedup },
  kepingNilai: {
    ...HURUF.base,
    marginTop: RUANG[0.5],
    fontWeight: TEBAL.ekstra,
    color: WARNA.teksSorot,
    fontVariant: ["tabular-nums"],
  },
  bawah: { flexDirection: "row", justifyContent: "center", marginTop: -RUANG[1.5] },
  /** Selebar satu keping di atasnya, di tengah: jatuh di antara keduanya. */
  kepingBawah: { flex: 0, width: "50%" },
  tengah: { textAlign: "center" },
});
