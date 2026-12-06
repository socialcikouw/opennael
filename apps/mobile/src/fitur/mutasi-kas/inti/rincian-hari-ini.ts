import type { Ringkasan } from "@opennael/contracts";
import type { KelompokRincian } from "../../../komponen/statistik/tipe";

/**
 * RINCIAN HARI INI (layar Mutasi Kas, 6 Des 2026 — menggantikan empat kartu rincian Storting ·
 * Droping · Potongan Akad · Operasional): satu kartu berkelompok.
 *
 *   STORTING · 12 setoran ›     Storting · Murni · Pelunasan · Tabungan Keluar (−)
 *   DROPING · 3 akad ›          Droping · Drop Baru · Drop Gulung · Dicairkan
 *   POTONGAN AKAD               Potongan Akad · Admin · Tabungan Masuk
 *   OPERASIONAL                 Uang Jalan · biaya tak terduga satu per satu (atau jumlahnya)
 *
 * Storting & Droping bisa diketuk → daftar per nasabah hari ini. PURE.
 */
export function susunRincianHariIni(
  r: Ringkasan,
  biaya?: readonly { keterangan: string; nominal: number }[],
): KelompokRincian[] {
  const p = r.penagihan;
  const a = r.akad;
  const k = r.kasLapangan;
  const biayaBaris =
    biaya && biaya.length > 0
      ? biaya.map((b) => ({ label: b.keterangan, nilai: b.nominal }))
      : [{ label: "Biaya Tak Terduga", nilai: k.biayaTakTerduga }];
  return [
    {
      judul: "Storting",
      kunci: "storting",
      keterangan: `${p.jumlahSetoran} setoran`,
      bisaDibuka: true,
      baris: [
        { label: "Storting", nilai: p.storting, utama: true },
        { label: "Murni", nilai: p.setoranMurni },
        { label: "Pelunasan", nilai: p.setoranPelunasan },
        { label: "Tabungan Keluar", nilai: p.tabunganKeluar, kurang: true },
      ],
    },
    {
      judul: "Droping",
      kunci: "droping",
      keterangan: `${a.jumlahAkad} akad`,
      bisaDibuka: true,
      baris: [
        { label: "Droping", nilai: a.droping, utama: true },
        { label: "Drop Baru", nilai: a.dropBaru },
        { label: "Drop Gulung", nilai: a.dropGulung },
        { label: "Dicairkan", nilai: a.pencairan },
      ],
    },
    {
      judul: "Potongan Akad",
      baris: [
        { label: "Potongan Akad", nilai: a.potonganAdmin + a.tabunganMasuk, utama: true },
        { label: "Admin", nilai: a.potonganAdmin },
        { label: "Tabungan Masuk", nilai: a.tabunganMasuk },
      ],
    },
    {
      judul: "Operasional",
      baris: [
        { label: "Operasional", nilai: k.uangJalan + k.biayaTakTerduga, utama: true },
        { label: "Uang Jalan", nilai: k.uangJalan },
        ...biayaBaris,
      ],
    },
  ];
}
