import { rupiah } from "@opennael/format";
import { StyleSheet, Text, View } from "react-native";
import { BarKomposisi } from "@/komponen/statistik/bar-komposisi";
import type { SelisihVM } from "@/komponen/statistik/komposisi";
import type { BagianTeksVM, KepingVM, SorotVM } from "@/komponen/statistik/tipe";
import { Ikon } from "@/komponen/ui/ikon";
import { AKSEN, HURUF, RUANG, SUDUT, TEBAL, WARNA } from "@/tema";

const WARNA_TITIK = [WARNA.komposisi1, WARNA.komposisi2, WARNA.komposisi3];

/** Warna tulisan menurut arti delta di atas permukaan terang. */
const warnaNada = (nada: SelisihVM["nada"] | BagianTeksVM["nada"]) =>
  nada === "baik" ? WARNA.sukses : nada === "buruk" ? WARNA.bahaya : WARNA.teks;

/**
 * KARTU SALDO SATU JENIS (tab Saldo Portofolio, 6 Des 2026) — isi sama lengkapnya dengan kartu
 * pekat Saldo Lapangan, dalam rupa terang supaya kartu pekat tetap satu-satunya di layar:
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
 * Jenis tanpa pinjaman aktif & tanpa pembanding = kartu ringkas "Belum ada pinjaman aktif".
 */
export function KartuSaldoJenis({ vm }: { vm: SorotVM }) {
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
        <Text style={gaya.kosong}>Belum ada pinjaman aktif</Text>
      ) : (
        <>
          <View>
            <View style={gaya.angkaBaris}>
              <Text
                style={gaya.nilai}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
              >
                {rupiah(vm.nilai)}
              </Text>
              {vm.selisih ? <KapsulTerang s={vm.selisih} /> : null}
            </View>
            <Text style={gaya.keterangan}>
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
          <View style={gaya.deret}>
            {vm.keping.map((k) => (
              <KepingTerang key={k.label} k={k} />
            ))}
          </View>
        </>
      )}
    </View>
  );
}

function KepingTerang({ k }: { k: KepingVM }) {
  const s = k.selisih;
  return (
    <View style={gaya.keping}>
      <View style={gaya.kepingKepala}>
        {k.titik !== undefined ? (
          <View
            style={[gaya.titik, { backgroundColor: WARNA_TITIK[k.titik % WARNA_TITIK.length] }]}
          />
        ) : null}
        <Text style={gaya.kepingLabel} numberOfLines={1}>
          {k.label}
        </Text>
        {s ? <KapsulTerang s={s} kecil /> : null}
      </View>
      <Text style={gaya.kepingNilai} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
        {rupiah(k.nilai)}
      </Text>
      {k.keterangan ? (
        <Text style={gaya.kepingKet} numberOfLines={1}>
          {k.keterangan}
        </Text>
      ) : null}
      {s ? (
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

/** Kapsul persen di permukaan terang: hijau / merah muda bertulisan tua, tetap abu. */
function KapsulTerang({ s, kecil = false }: { s: SelisihVM; kecil?: boolean }) {
  if (!s.persen) return null;
  const [latar, teks] =
    s.nada === "baik"
      ? [WARNA.suksesMuda, WARNA.suksesTua]
      : s.nada === "buruk"
        ? [WARNA.bahayaMuda, WARNA.bahayaTua]
        : [WARNA.isiNetralTegas, WARNA.teksKedua];
  return (
    <View style={[gaya.kapsul, kecil ? gaya.kapsulKecil : null, { backgroundColor: latar }]}>
      <Ikon
        nama={
          s.arah === "naik" ? "trending-up" : s.arah === "turun" ? "trending-down" : "move-right"
        }
        ukuran={kecil ? 10 : 11}
        warna={teks}
      />
      <Text style={[gaya.kapsulTeks, kecil ? gaya.kapsulTeksKecil : null, { color: teks }]}>
        {s.persen}
      </Text>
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
  nilai: {
    ...HURUF["2xl"],
    flexShrink: 1,
    fontWeight: TEBAL.ekstra,
    letterSpacing: -0.5,
    color: WARNA.teks,
    fontVariant: ["tabular-nums"],
  },
  keterangan: { ...HURUF["2xs"], marginTop: RUANG[0.5], color: WARNA.redup },
  keteranganTebal: { fontWeight: TEBAL.tebal },
  deret: { flexDirection: "row", gap: RUANG[2.5] },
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
  kepingNilai: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: TEBAL.tebal,
    color: WARNA.teks,
    fontVariant: ["tabular-nums"],
  },
  kepingKet: { ...HURUF["2xs"], color: WARNA.redup },
  kepingBesaran: { ...HURUF["2xs"], fontWeight: TEBAL.semi, fontVariant: ["tabular-nums"] },
  kapsul: {
    flexDirection: "row",
    alignItems: "center",
    gap: RUANG[0.5],
    paddingHorizontal: RUANG[1.5],
    paddingVertical: 1,
    borderRadius: SUDUT.bulat,
  },
  kapsulKecil: { paddingHorizontal: RUANG[1], gap: 2 },
  kapsulTeks: { ...HURUF["2xs"], fontWeight: TEBAL.tebal, fontVariant: ["tabular-nums"] },
  kapsulTeksKecil: { ...HURUF["3xs"] },
});
