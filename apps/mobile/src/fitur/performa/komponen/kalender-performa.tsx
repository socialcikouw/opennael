import { rupiah, tanggalHariBulan } from "@opennael/format";
import { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { KapsulTingkat } from "@/komponen/statistik/kapsul-tingkat";
import { tingkatDari } from "@/komponen/statistik/tingkat";
import { WARNA_TINGKAT } from "@/komponen/statistik/warna-tingkat";
import { Tekan } from "@/komponen/ui/tekan";
import { HURUF, RUANG, SUDUT, TEBAL, WARNA } from "@/tema";
import { type PekanPerforma, type SelPerforma, selAwal } from "../inti/kalender-performa";

const HARI = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

/**
 * KALENDER KINERJA (6 Des 2026, menggantikan Riwayat Harian berbaris) — sebulan Senin–Minggu;
 * hari tagih berwarna tingkat dengan angka %, hari ini bertepi terakota, hari lain kosong.
 * Ketuk sel → rincian hari itu di bawah kalender (tagihan murni dari patokan + kapsul tingkat).
 */
export function KalenderPerforma({ pekan }: { pekan: readonly PekanPerforma[] }) {
  const awal = useMemo(() => selAwal(pekan), [pekan]);
  const [pilih, setPilih] = useState<string | null>(null);
  const terpilih = pilih ?? awal;
  const sel = useMemo(() => {
    for (const p of pekan) for (const s of p) if (s?.tanggal === terpilih) return s;
    return null;
  }, [pekan, terpilih]);

  return (
    <View style={gaya.kartu}>
      <Text style={gaya.judul}>KALENDER KINERJA · TAGIHAN MURNI</Text>
      <View style={gaya.baris}>
        {HARI.map((h) => (
          <Text key={h} style={gaya.judulHari}>
            {h}
          </Text>
        ))}
      </View>
      {pekan.map((p) => (
        <View key={p.find((s) => s)?.tanggal ?? "kosong"} style={gaya.baris}>
          {HARI.map((h, kolom) => {
            const s = p[kolom];
            return (
              <View key={h} style={gaya.kolom}>
                {s ? (
                  <Sel
                    s={s}
                    terpilih={s.tanggal === terpilih}
                    onPilih={() => setPilih(s.tanggal)}
                  />
                ) : null}
              </View>
            );
          })}
        </View>
      ))}
      {sel?.tagih ? <Rincian s={sel} /> : null}
    </View>
  );
}

function Sel(props: { s: SelPerforma; terpilih: boolean; onPilih: () => void }) {
  const { s } = props;
  const w = WARNA_TINGKAT[s.tingkat].kapsul;
  const isi = s.tagih && s.persentase !== null;
  return (
    <Tekan
      disabled={!s.tagih}
      onPress={props.onPilih}
      accessibilityRole="button"
      accessibilityLabel={`${s.angka}${s.tagih ? `, ${s.persentase === null ? "belum dinilai" : `${Math.round(s.persentase)} persen`}` : ""}`}
      style={[
        gaya.sel,
        isi ? { backgroundColor: w.latar } : s.tagih ? gaya.selKosong : null,
        s.mendatang ? gaya.selMendatang : null,
        s.hariIni ? gaya.selHariIni : null,
        props.terpilih ? gaya.selTerpilih : null,
      ]}
    >
      <Text
        style={[gaya.angkaHari, isi ? { color: w.teks } : null, s.tagih ? null : gaya.angkaRedup]}
      >
        {s.angka}
      </Text>
      {s.tagih ? (
        <Text style={[gaya.persen, { color: isi ? w.teks : WARNA.redup }]} numberOfLines={1}>
          {s.persentase === null ? "—" : `${Math.round(s.persentase)}`}
        </Text>
      ) : null}
    </Tekan>
  );
}

function Rincian({ s }: { s: SelPerforma }) {
  const t = tingkatDari(s.persentase);
  return (
    <View style={gaya.rincian}>
      <View style={gaya.rincianKepala}>
        <Text style={gaya.rincianTanggal}>
          {tanggalHariBulan(s.tanggal)}
          {s.hariIni ? " · hari ini" : ""}
        </Text>
        <KapsulTingkat
          kunci={t.kunci}
          teks={s.persentase === null ? t.label : `${Math.round(s.persentase)}% · ${t.label}`}
          kecil
        />
      </View>
      <Text style={gaya.rincianTeks}>
        {s.wajib !== null
          ? `Tepat ${s.tepat ?? 0} dari ${s.wajib} nasabah`
          : `Tagihan murni ${rupiah(s.setoranMurni ?? 0)}${
              s.patokan !== null ? ` dari patokan ${rupiah(s.patokan)}` : " · belum ada patokan"
            }`}
      </Text>
    </View>
  );
}

const gaya = StyleSheet.create({
  kartu: {
    gap: RUANG[1.5],
    padding: RUANG[4],
    borderRadius: SUDUT.besar + 2,
    borderWidth: 1,
    borderColor: WARNA.garis,
    backgroundColor: WARNA.permukaan,
  },
  judul: {
    ...HURUF["2xs"],
    marginBottom: RUANG[1],
    fontWeight: TEBAL.tebal,
    letterSpacing: 0.8,
    color: WARNA.redup,
  },
  baris: { flexDirection: "row", gap: RUANG[1] },
  kolom: { flex: 1 },
  judulHari: {
    ...HURUF["3xs"],
    flex: 1,
    textAlign: "center",
    fontWeight: TEBAL.semi,
    color: WARNA.redup,
  },
  sel: {
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: SUDUT.kecil + 2,
  },
  selKosong: { backgroundColor: WARNA.isiNetral },
  selMendatang: { opacity: 0.45 },
  selHariIni: { borderWidth: 2, borderColor: WARNA.utamaFokus },
  selTerpilih: { borderWidth: 2, borderColor: WARNA.teks },
  angkaHari: { ...HURUF["3xs"], fontWeight: TEBAL.semi, color: WARNA.teksKedua },
  angkaRedup: { color: WARNA.samar },
  persen: { ...HURUF.xs, fontWeight: TEBAL.ekstra, fontVariant: ["tabular-nums"] },
  rincian: {
    gap: RUANG[1],
    marginTop: RUANG[2],
    paddingTop: RUANG[3],
    borderTopWidth: 1,
    borderTopColor: WARNA.garis,
  },
  rincianKepala: { flexDirection: "row", alignItems: "center", gap: RUANG[2] },
  rincianTanggal: { ...HURUF.sm, flex: 1, fontWeight: TEBAL.tebal, color: WARNA.teks },
  rincianTeks: { ...HURUF.xs, color: WARNA.teksKedua },
});
