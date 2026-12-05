import { describe, expect, test } from "bun:test";
import { sql } from "drizzle-orm";
import { dalamTransaksi, siapkanKantor, URL_DB } from "../../../uji/bantu";

/**
 * Portofolio pegangan kolektor (`GET /lapangan/portofolio`) — di SATU transaksi
 * yang dibatalkan: per jenis, hanya berjalan, macet, dan diputihkan milik
 * pemegangnya yang dihitung; lunas dan pegangan kolektor lain tidak.
 */
describe.skipIf(!URL_DB)("portofolio kolektor", () => {
  test("jumlah, saldo, angsuran, tabungan per jenis & status, lunas, hanya pegangan sendiri, mengikuti pemutihan", async () => {
    await dalamTransaksi(async (tx) => {
      const { kirim, bos, kolektor: andi, kantorId } = await siapkanKantor(tx);
      const b = bos.tokenAkses;
      const k = andi.tokenAkses;
      const andiId = andi.pengguna.id;
      const kode = (r: { isi: Record<string, unknown> }) => r.isi.kode;
      const baris = async <T>(q: ReturnType<typeof sql>) => (await tx.execute(q)) as unknown as T[];

      const [dedi] = await baris<{ id: string }>(sql`
        insert into pengguna (kantor_id, peran, nama) values (${kantorId}, 'kolektor', 'dedi')
        returning id`);
      const [w] = await baris<{ id: string }>(sql`
        insert into wilayah (kantor_id, nama, dibuat_oleh) values (${kantorId}, 'pule', ${andiId})
        returning id`);
      const nasabahBaru = async (nama: string, pemegang: string, tabungan = 0) =>
        (
          await baris<{ id: string }>(sql`
            insert into nasabah (kantor_id, kolektor_id, nama, wilayah_id, saldo_tabungan)
            values (${kantorId}, ${pemegang}, ${nama}, ${w?.id}, ${tabungan}) returning id`)
        )[0]?.id as string;
      /** Tenor & angsuran tiap jenis: harian 25 × 50.000, mingguan 8 × 150.000, tempoan 6 hari kerja sekali bayar. */
      const BENTUK = {
        harian: { tenor: 25, angsuran: 50_000, total: 1_250_000 },
        mingguan: { tenor: 8, angsuran: 150_000, total: 1_200_000 },
        tempoan: { tenor: 6, angsuran: 1_250_000, total: 1_250_000 },
      } as const;
      /** Salinan migrasi — jalan pintas data uji. */
      const pinjamanLama = async (isi: {
        nasabahId: string;
        pemegang: string;
        jenis?: keyof typeof BENTUK;
        ke?: number;
        saldo: number;
        status: "berjalan" | "macet" | "lunas";
      }) => {
        const lunas = isi.status === "lunas";
        const macet = isi.status === "macet";
        const jenis = isi.jenis ?? "harian";
        const { tenor, angsuran, total } = BENTUK[jenis];
        return (
          await baris<{ id: string }>(sql`
            insert into pinjaman (kantor_id, pencair_id, dibuat_oleh, nasabah_id, pinjaman_ke, jenis, tenor,
              asal, tanggal_akad, tanggal_disalin, pokok, potongan_admin, tabungan_masuk, pencairan,
              total_kembali, angsuran, saldo_awal, drop_baru, saldo, status, tanggal_macet, tanggal_selesai)
            values (${kantorId}, ${isi.pemegang}, ${bos.pengguna.id}, ${isi.nasabahId}, ${isi.ke ?? 1},
              ${jenis}, ${tenor}, 'migrasi', '2026-08-01', '2026-09-01', 1000000, 0, 0, 0, ${total}, ${angsuran},
              ${total}, 0, ${lunas ? 0 : isi.saldo}, ${isi.status}, ${macet ? "2026-10-01" : null},
              ${lunas ? "2026-09-15" : null})
            returning id`)
        )[0]?.id as string;
      };

      const ani = await nasabahBaru("ani", andiId, 70_000);
      const budi = await nasabahBaru("budi", andiId);
      const citra = await nasabahBaru("citra", andiId);
      const dewi = await nasabahBaru("dewi", andiId);
      const eko = await nasabahBaru("eko", dedi?.id as string);

      // Ani: pinjaman harian pertama sudah lunas (tak dihitung), kedua berjalan.
      const pAniLunas = await pinjamanLama({
        nasabahId: ani,
        pemegang: andiId,
        ke: 1,
        saldo: 0,
        status: "lunas",
      });
      // Pelunasannya ditutup tabungan 50.000 (tabungan keluar → kartu Penyelesaian Piutang).
      await tx.execute(sql`
        insert into transaksi (kantor_id, pencatat_id, pinjaman_id, tanggal, jenis, setoran_murni,
          setoran_pelunasan, tabungan_keluar, saldo_sesudah)
        values (${kantorId}, ${andiId}, ${pAniLunas}, '2026-09-15', 'pelunasan', 0, 50000, 50000, 0)`);
      await pinjamanLama({
        nasabahId: ani,
        pemegang: andiId,
        ke: 2,
        saldo: 800_000,
        status: "berjalan",
      });
      // Budi: mingguan berjalan. Citra: tempoan macet. Dewi: harian macet (lalu diputihkan).
      await pinjamanLama({
        nasabahId: budi,
        pemegang: andiId,
        jenis: "mingguan",
        saldo: 400_000,
        status: "berjalan",
      });
      await pinjamanLama({
        nasabahId: citra,
        pemegang: andiId,
        jenis: "tempoan",
        saldo: 500_000,
        status: "macet",
      });
      const pDewi = await pinjamanLama({
        nasabahId: dewi,
        pemegang: andiId,
        saldo: 300_000,
        status: "macet",
      });
      // Pegangan kolektor lain tak ikut.
      await pinjamanLama({
        nasabahId: eko,
        pemegang: dedi?.id as string,
        saldo: 999_000,
        status: "berjalan",
      });

      const baca = async () => (await kirim("/lapangan/portofolio", { token: k })).isi;
      const nol = { jumlah: 0, saldo: 0, angsuran: 0, tabungan: 0 };
      const belumLunas = { jumlah: 0, pokok: 0 };
      const tanpaPenyelesaian = { pokokBerkurang: 0, tabunganKeluar: 0 };
      const hLunas = { jumlah: 1, pokok: 1_000_000 };
      const hPenyelesaian = { pokokBerkurang: 0, tabunganKeluar: 50_000 };
      const nolAlasan = { jumlah: 0, saldo: 0 };
      const tanpaPutih = { macet_lama: nolAlasan, meninggal: nolAlasan, lainnya: nolAlasan };

      // Tanpa masuk ditolak; bos bukan kolektor: ringkasan ini milik pegangan, bukan kantor.
      expect(kode(await kirim("/lapangan/portofolio"))).toBe("BELUM_MASUK");
      expect(kode(await kirim("/lapangan/portofolio", { token: b }))).toBe("PERAN_DILARANG");

      // Angsuran per bentuk jenis; tabungan dari nasabahnya (Ani 70.000); lunas Ani dihitung.
      const hBerjalan = { jumlah: 1, saldo: 800_000, angsuran: 50_000, tabungan: 70_000 };
      const hMacet = { jumlah: 1, saldo: 300_000, angsuran: 50_000, tabungan: 0 };
      const { pembanding: _p, ...porto } = await baca();
      expect(porto).toEqual({
        harian: {
          berjalan: hBerjalan,
          macet: hMacet,
          diputihkan: nol,
          alasanPemutihan: tanpaPutih,
          lunas: hLunas,
          penyelesaian: hPenyelesaian,
        },
        mingguan: {
          berjalan: { jumlah: 1, saldo: 400_000, angsuran: 150_000, tabungan: 0 },
          macet: nol,
          diputihkan: nol,
          alasanPemutihan: tanpaPutih,
          lunas: belumLunas,
          penyelesaian: tanpaPenyelesaian,
        },
        tempoan: {
          berjalan: nol,
          macet: { jumlah: 1, saldo: 500_000, angsuran: 1_250_000, tabungan: 0 },
          diputihkan: nol,
          alasanPemutihan: tanpaPutih,
          lunas: belumLunas,
          penyelesaian: tanpaPenyelesaian,
        },
      });

      // Buku (`GET /lapangan/buku`): semua nasabah pegangan, satu baris per nasabah (pinjaman
      // terbaru + banyaknya), urut nama; pegangan kolektor lain tak ikut; bos ditolak.
      const buku = (await kirim("/lapangan/buku", { token: k })).isi as unknown as {
        nasabah: { nama: string; kampung: string };
        jumlahPinjaman: number;
        terakhir: { pinjamanKe: number; jenis: string; status: string; saldo: number };
      }[];
      expect(buku.map((b) => [b.nasabah.nama, b.jumlahPinjaman, b.terakhir.pinjamanKe])).toEqual([
        ["ani", 2, 2],
        ["budi", 1, 1],
        ["citra", 1, 1],
        ["dewi", 1, 1],
      ]);
      expect(buku[0]).toMatchObject({
        nasabah: { kampung: "pule" },
        terakhir: { jenis: "harian", status: "berjalan", saldo: 800_000 },
      });
      expect(buku[2]?.terakhir).toMatchObject({ jenis: "tempoan", status: "macet" });
      expect(kode(await kirim("/lapangan/buku", { token: b }))).toBe("PERAN_DILARANG");

      // Pemutihan memindahkan pinjaman macet ke diputihkan; saldonya tak disentuh.
      const putih = await kirim(`/pinjaman/${pDewi}/putihkan`, {
        isi: { alasan: "macet_lama", keterangan: "tak tertagih 6 bulan" },
        token: b,
      });
      expect(putih.isi).toMatchObject({ status: "diputihkan", saldo: 300_000 });
      expect((await baca()).harian).toEqual({
        berjalan: hBerjalan,
        macet: nol,
        diputihkan: hMacet,
        alasanPemutihan: { ...tanpaPutih, macet_lama: { jumlah: 1, saldo: 300_000 } },
        lunas: hLunas,
        penyelesaian: hPenyelesaian,
      });

      // Daftar pemutihan (tab Pemutihan HP): Dewi dengan saldo yang dihapus, alasan, keterangan.
      const daftarPutih = await kirim("/lapangan/pemutihan", { token: k });
      expect(daftarPutih.status).toBe(200);
      expect(daftarPutih.isi).toHaveLength(1);
      expect(daftarPutih.isi[0]).toMatchObject({
        id: pDewi,
        nasabah: { nama: "dewi", kampung: "pule" },
        jenis: "harian",
        saldo: 300_000,
        tabungan: 0,
        alasan: "macet_lama",
        keterangan: "tak tertagih 6 bulan",
      });
      expect(typeof daftarPutih.isi[0].tanggalDiputihkan).toBe("string");
      expect(kode(await kirim("/lapangan/pemutihan", { token: b }))).toBe("PERAN_DILARANG");

      // Batal pemutihan: kembali macet.
      await kirim(`/pinjaman/${pDewi}/putihkan/batal`, {
        isi: { alasan: "salah pinjaman" },
        token: b,
      });
      expect((await baca()).harian).toEqual({
        berjalan: hBerjalan,
        macet: hMacet,
        diputihkan: nol,
        alasanPemutihan: tanpaPutih,
        lunas: hLunas,
        penyelesaian: hPenyelesaian,
      });
    });
  }, 60_000);
});
