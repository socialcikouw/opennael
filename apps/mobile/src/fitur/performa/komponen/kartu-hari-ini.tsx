import { rupiah } from "@opennael/format";
import { StyleSheet, Text, View } from "react-native";
import type { RasioHariIni } from "@/fitur/lapangan";
import { KapsulTingkat } from "@/komponen/statistik/kapsul-tingkat";
import { tingkatDari } from "@/komponen/statistik/tingkat";
import { WARNA_TINGKAT } from "@/komponen/statistik/warna-tingkat";
import { Ikon } from "@/komponen/ui/ikon";
import { Tekan } from "@/komponen/ui/tekan";
import { HURUF, RUANG, SUDUT, TEBAL, WARNA } from "@/tema";
import type { RingkasPerforma } from "../inti/performa";

/**
 * KARTU HARI INI (Bulan Ini; 6 Des 2026 — gabungan kartu Hari Ini & Rasio Bayar):
 *
 *   HARI INI                                        [Istimewa]
 *   92%   Tagihan murni Rp 1.000.000 dari patokan Rp 1.100.000
 *         belum selesai, tak ikut rata-rata
 *   ▬▬▬▬▬▬▬▬▬▬▬░░░░░  dicatat 12 dari 30 nasabah
 *   ● Bayar 10   ● Libur 2   ● Sisa 18          Setoran Rp …
 *   [✓ Tagihan wajib selesai · buka mutasi kas]  (bila sisa 0)
 *
 * `rasio` null (tempoan: diganti kartu Jatuh Tempo) = tanpa bagian nasabah.
 */
export function KartuHariIni(props: {
  p: RingkasPerforma | null;
  /** Rasio nasabah hari ini; null = tak ditampilkan (tempoan / belum absen). */
  rasio: RasioHariIni | null;
  onLaporan: () => void;
  /** Pil Semua: tanpa persen (tiga ukuran beda satuan) — hanya nasabah hari ini semua jenis. */
  rasioSaja?: boolean;
}) {
  const h = props.p?.hariIni ?? null;
  const persen = h?.persentase ?? null;
  const t = tingkatDari(persen);
  const w = WARNA_TINGKAT[t.kunci];
  const r = props.rasio;
  const total = r ? r.bayar + r.libur + r.sisa : 0;
  const dicatat = r ? r.bayar + r.libur : 0;
  const beres = !!r && total > 0 && r.sisa === 0;
  return (
    <View style={gaya.kartu}>
      <View style={gaya.kepala}>
        <Text style={gaya.judul}>{props.rasioSaja ? "HARI INI · SEMUA JENIS" : "HARI INI"}</Text>
        {props.rasioSaja ? null : <KapsulTingkat kunci={t.kunci} teks={t.label} />}
      </View>
      {props.rasioSaja ? null : (
        <View style={gaya.utama}>
          <Text style={[gaya.persen, { color: w.teks }]}>
            {persen === null ? "—" : `${Math.round(persen)}%`}
          </Text>
          <Text style={gaya.penjelas}>{penjelas(props.p)}</Text>
        </View>
      )}

      {r && total > 0 ? (
        <>
          <View style={gaya.relBaris}>
            <View style={gaya.rel}>
              <View
                style={[
                  gaya.isiRel,
                  { width: `${(dicatat / total) * 100}%`, backgroundColor: w.isi },
                ]}
              />
            </View>
            <Text style={gaya.ket}>
              dicatat {dicatat} dari {total} nasabah
            </Text>
          </View>
          <View style={gaya.rincian}>
            <Butir warna={WARNA.sukses} label="Bayar" nilai={r.bayar} />
            <Butir warna={WARNA.waspada} label="Libur" nilai={r.libur} />
            <Butir warna={WARNA.garisTegas} label="Sisa" nilai={r.sisa} />
            <Text style={gaya.setoran} numberOfLines={1} adjustsFontSizeToFit>
              Setoran {rupiah(r.setoran)}
            </Text>
          </View>
          {beres ? (
            <Tekan onPress={props.onLaporan} style={gaya.selesai} accessibilityRole="button">
              <Ikon nama="circle-check" ukuran={13} warna={WARNA.sukses} />
              <Text style={gaya.selesaiTeks}>Tagihan wajib selesai · buka mutasi kas</Text>
            </Tekan>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

/** Dasar angka hari ini, atau mengapa angkanya kosong. */
function penjelas(p: RingkasPerforma | null): string {
  if (!p) return "Memuat…";
  const h = p.hariIni;
  if (!h) return "Hari ini bukan hari tagih.";
  if (p.ukuran === "orang") {
    if (!h.wajib) return "Belum ada nasabah yang dinilai hari ini.";
    return `Tepat ${h.tepat ?? 0} dari ${h.wajib} nasabah — belum selesai, tak ikut rata-rata.`;
  }
  if (h.patokan === null) return "Belum ada potret kemarin untuk patokan.";
  if (h.persentase === null) return "Tak ada angsuran yang jadi patokan hari ini.";
  return `Tagihan murni ${rupiah(h.setoranMurni)} dari patokan ${rupiah(h.patokan)} — belum selesai, tak ikut rata-rata.`;
}

function Butir(props: { warna: string; label: string; nilai: number }) {
  return (
    <View style={gaya.butir} accessible accessibilityLabel={`${props.label} ${props.nilai}`}>
      <View style={[gaya.titik, { backgroundColor: props.warna }]} />
      <Text style={gaya.butirTeks}>
        {props.label} <Text style={gaya.butirNilai}>{props.nilai}</Text>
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
  kepala: { flexDirection: "row", alignItems: "center", gap: RUANG[2] },
  judul: {
    ...HURUF["2xs"],
    flex: 1,
    fontWeight: TEBAL.tebal,
    letterSpacing: 0.8,
    color: WARNA.redup,
  },
  utama: { flexDirection: "row", alignItems: "center", gap: RUANG[3] },
  persen: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: TEBAL.ekstra,
    letterSpacing: -0.8,
    fontVariant: ["tabular-nums"],
  },
  penjelas: { ...HURUF.xs, flex: 1, color: WARNA.teksKedua },
  relBaris: { gap: RUANG[1] },
  rel: { height: 8, borderRadius: 4, overflow: "hidden", backgroundColor: WARNA.isiNetral },
  isiRel: { height: "100%", borderRadius: 4 },
  ket: { ...HURUF["2xs"], color: WARNA.redup },
  rincian: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: RUANG[3] },
  butir: { flexDirection: "row", alignItems: "center", gap: RUANG[1] },
  titik: { width: 8, height: 8, borderRadius: 4 },
  butirTeks: { ...HURUF.xs, color: WARNA.teksKedua },
  butirNilai: { fontWeight: TEBAL.tebal, color: WARNA.teks },
  setoran: {
    ...HURUF.xs,
    flex: 1,
    textAlign: "right",
    fontWeight: TEBAL.semi,
    color: WARNA.teks,
    fontVariant: ["tabular-nums"],
  },
  selesai: {
    flexDirection: "row",
    alignItems: "center",
    gap: RUANG[1.5],
    alignSelf: "flex-start",
    paddingHorizontal: RUANG[2.5],
    paddingVertical: RUANG[1],
    borderRadius: SUDUT.bulat,
    backgroundColor: WARNA.suksesLembut,
  },
  selesaiTeks: { ...HURUF.xs, fontWeight: TEBAL.semi, color: WARNA.sukses },
});
