import { describe, expect, test } from "bun:test";
import { geserTanggal } from "@opennael/domain";
import { sql } from "drizzle-orm";
import { dalamTransaksi, siapkanKantor, URL_DB } from "../../../uji/bantu";
import { siapkanLapangan } from "../../../uji/lapangan";

/**
 * Pembanding Portofolio (`GET /lapangan/portofolio` → `pembanding`, 28 Nov 2026): potret
 * terakhir bulan lalu & arus bulan ini vs rentang sepadan bulan lalu.
 */
describe.skipIf(!URL_DB)("pembanding portofolio", () => {
  test("potret akhir bulan lalu, lunas & macet baru per rentang, pegangan sendiri", async () => {
    await dalamTransaksi(async (tx) => {
      const { kirim, bos, kolektor: andi, kantorId } = await siapkanKantor(tx);
      const andiId = andi.pengguna.id;
      const baris = async <T>(q: ReturnType<typeof sql>) => (await tx.execute(q)) as unknown as T[];
      const [h] = await baris<{ t: string }>(sql`select kantor_hari_ini(${kantorId})::text as t`);
      const hari = h?.t as string;
      const awalIni = `${hari.slice(0, 7)}-01`;
      const akhirLalu = geserTanggal(awalIni, -1);
      const awalLalu = `${akhirLalu.slice(0, 7)}-01`;

      // Potret akhir bulan lalu (dan satu potret lebih awal yang tak boleh dipakai).
      await tx.execute(sql`
        insert into posisi_harian (kantor_id, kolektor_id, tanggal, jenis, jumlah_berjalan, jumlah_macet,
          saldo_berjalan, saldo_macet, angsuran_berjalan, angsuran_macet)
        values (${kantorId}, ${andiId}, ${akhirLalu}, 'harian', 10, 1, 5000000, 300000, 250000, 25000),
               (${kantorId}, ${andiId}, ${awalLalu}, 'harian', 99, 9, 9, 9, 9, 9)`);

      const [w] = await baris<{ id: string }>(sql`
        insert into wilayah (kantor_id, nama, dibuat_oleh) values (${kantorId}, 'pule', ${andiId})
        returning id`);
      const nasabahBaru = async (nama: string) =>
        (
          await baris<{ id: string }>(sql`
            insert into nasabah (kantor_id, kolektor_id, nama, wilayah_id)
            values (${kantorId}, ${andiId}, ${nama}, ${w?.id}) returning id`)
        )[0]?.id as string;
      const pinjaman = async (isi: {
        nasabahId: string;
        status: "lunas" | "macet";
        tanggal: string;
      }) =>
        tx.execute(sql`
          insert into pinjaman (kantor_id, pencair_id, dibuat_oleh, nasabah_id, pinjaman_ke, jenis, tenor,
            asal, tanggal_akad, tanggal_disalin, pokok, potongan_admin, tabungan_masuk, pencairan,
            total_kembali, angsuran, saldo_awal, drop_baru, saldo, status, tanggal_macet, tanggal_selesai)
          values (${kantorId}, ${andiId}, ${bos.pengguna.id}, ${isi.nasabahId}, 1, 'harian', 25,
            'migrasi', '2026-01-01', '2026-01-02', 1000000, 0, 0, 0, 1250000, 50000, 1250000, 0,
            ${isi.status === "lunas" ? 0 : 500000}, ${isi.status},
            ${isi.status === "macet" ? isi.tanggal : null}, ${isi.status === "lunas" ? isi.tanggal : null})`);
      // Lunas: satu bulan ini, dua bulan lalu (di rentang sepadan); macet baru: satu bulan ini.
      const ani = await nasabahBaru("ani");
      await pinjaman({ nasabahId: ani, status: "lunas", tanggal: awalIni });
      // Ani sudah akad lagi (pinjaman ke-2 berjalan) → SUDAH PINJAM LAGI.
      await tx.execute(sql`
        insert into pinjaman (kantor_id, pencair_id, dibuat_oleh, nasabah_id, pinjaman_ke, jenis, tenor,
          asal, tanggal_akad, tanggal_disalin, pokok, potongan_admin, tabungan_masuk, pencairan,
          total_kembali, angsuran, saldo_awal, drop_baru, saldo, status)
        values (${kantorId}, ${andiId}, ${bos.pengguna.id}, ${ani}, 2, 'harian', 25, 'migrasi',
          '2026-01-01', '2026-01-02', 1000000, 0, 0, 0, 1250000, 50000, 1250000, 0, 1250000, 'berjalan')`);
      await pinjaman({ nasabahId: await nasabahBaru("budi"), status: "lunas", tanggal: awalLalu });
      await pinjaman({ nasabahId: await nasabahBaru("citra"), status: "lunas", tanggal: awalLalu });
      await pinjaman({ nasabahId: await nasabahBaru("dewi"), status: "macet", tanggal: hari });
      // Fajar lunas bulan ini lalu diblokir bos.
      const fajar = await nasabahBaru("fajar");
      await pinjaman({ nasabahId: fajar, status: "lunas", tanggal: awalIni });
      await tx.execute(sql`
        update nasabah set diblokir_at = now(), diblokir_oleh = ${bos.pengguna.id}, alasan_blokir = 'uji'
        where id = ${fajar}`);
      // Diputihkan bos hari ini (meninggal), saldo 500 rb.
      await tx.execute(sql`
        insert into pinjaman (kantor_id, pencair_id, dibuat_oleh, nasabah_id, pinjaman_ke, jenis, tenor,
          asal, tanggal_akad, tanggal_disalin, pokok, potongan_admin, tabungan_masuk, pencairan,
          total_kembali, angsuran, saldo_awal, drop_baru, saldo, status, tanggal_selesai,
          diputihkan_at, diputihkan_oleh, alasan_pemutihan, keterangan_pemutihan)
        values (${kantorId}, ${andiId}, ${bos.pengguna.id}, ${await nasabahBaru("eko")}, 1, 'harian', 25,
          'migrasi', '2026-01-01', '2026-01-02', 1000000, 0, 0, 0, 1250000, 50000, 1250000, 0,
          500000, 'diputihkan', ${hari}, now(), ${bos.pengguna.id}, 'meninggal', 'nasabah meninggal')`);

      // Daftar lunas bulan ini (tab Selesai HP): ani & fajar, bukan budi/citra (bulan lalu).
      const daftarLunas = (await kirim("/lapangan/lunas", { token: andi.tokenAkses }))
        .isi as unknown as { nasabah: { nama: string }; tanggalLunas: string; setelah: string }[];
      expect(daftarLunas.map((l) => [l.nasabah.nama, l.tanggalLunas, l.setelah])).toEqual([
        ["ani", awalIni, "pinjam_lagi"],
        ["fajar", awalIni, "diblokir"],
      ]);
      expect((await kirim("/lapangan/lunas", { token: bos.tokenAkses })).isi.kode).toBe(
        "PERAN_DILARANG",
      );

      const p = (await kirim("/lapangan/portofolio", { token: andi.tokenAkses }))
        .isi as unknown as {
        harian: { alasanPemutihan: Record<string, { jumlah: number; saldo: number }> };
        pembanding: {
          tanggalPotret: string;
          potret: { harian: Record<string, number> };
          bulanIni: { mulai: string; selesai: string; arus: { harian: Record<string, number> } };
          bulanLalu: { mulai: string; arus: { harian: Record<string, number> } };
        };
      };
      const pb = p.pembanding;
      expect(pb.tanggalPotret).toBe(akhirLalu);
      expect(pb.potret.harian).toEqual({
        jumlahBerjalan: 10,
        jumlahMacet: 1,
        saldoBerjalan: 5_000_000,
        saldoMacet: 300_000,
        angsuranBerjalan: 250_000,
        angsuranMacet: 25_000,
      });
      expect(pb.bulanIni).toMatchObject({ mulai: awalIni, selesai: hari });
      expect(pb.bulanLalu.mulai).toBe(awalLalu);
      expect(pb.bulanIni.arus.harian).toMatchObject({
        lunas: 2,
        pokokLunas: 2_000_000,
        macetBaru: 1,
        diputihkan: 1,
        saldoDiputihkan: 500_000,
      });
      expect(p.harian.alasanPemutihan).toEqual({
        macet_lama: { jumlah: 0, saldo: 0 },
        meninggal: { jumlah: 1, saldo: 500_000 },
        lainnya: { jumlah: 0, saldo: 0 },
      });
      expect(pb.bulanLalu.arus.harian).toMatchObject({
        lunas: 2,
        pokokLunas: 2_000_000,
        macetBaru: 0,
      });
    });
  }, 60_000);

  test("arus tabungan: masuk, pembuka, ditarik, koreksi per rentang, pegangan sendiri", async () => {
    await dalamTransaksi(async (tx) => {
      const { kirim, bos, andi, k, kantorId, akadBaru, absen } = await siapkanLapangan(tx);
      const andiId = andi.pengguna.id;
      const bosId = bos.pengguna.id;
      const baris = async <T>(q: ReturnType<typeof sql>) => (await tx.execute(q)) as unknown as T[];
      const [h] = await baris<{ t: string }>(sql`select kantor_hari_ini(${kantorId})::text as t`);
      const hari = h?.t as string;
      const awalIni = `${hari.slice(0, 7)}-01`;
      const awalLalu = `${geserTanggal(awalIni, -1).slice(0, 7)}-01`;

      // Akad baru hari ini: potongan tabungan harian 5% = 50 rb masuk.
      expect((await absen()).status).toBe(201);
      const akad = await akadBaru("ani");
      expect(akad.status).toBe(201);
      const [ani] = await baris<{ id: string; w: string }>(sql`
        select id, wilayah_id as w from nasabah where kantor_id = ${kantorId} and nama = 'ani'`);

      // Salinan bertabungan pembuka 200 rb, disalin awal bulan lalu (sudah lunas).
      const [budi] = await baris<{ id: string }>(sql`
        insert into nasabah (kantor_id, kolektor_id, nama, wilayah_id)
        values (${kantorId}, ${andiId}, 'budi', ${ani?.w}) returning id`);
      await tx.execute(sql`
        insert into pinjaman (kantor_id, pencair_id, dibuat_oleh, nasabah_id, pinjaman_ke, jenis, tenor,
          asal, tanggal_akad, tanggal_disalin, pokok, potongan_admin, tabungan_masuk, pencairan,
          total_kembali, angsuran, saldo_awal, drop_baru, saldo, status, tanggal_selesai)
        values (${kantorId}, ${andiId}, ${bosId}, ${budi?.id}, 1, 'harian', 25, 'migrasi', ${awalLalu},
          ${awalLalu}, 1000000, 0, 200000, 0, 1250000, 50000, 1250000, 0, 0, 'lunas', ${awalLalu})`);

      // Bos menyerahkan 10 rb tabungan ani hari ini; koreksi −5 rb bulan lalu.
      await tx.execute(sql`
        insert into buku_kas (kantor_id, tanggal_buka, dibuka_oleh)
        values (${kantorId}, ${awalLalu}, ${bosId}) on conflict do nothing`);
      await tx.execute(sql`
        insert into penarikan_tabungan (kantor_id, nasabah_id, tanggal, nominal, dari_akun,
          saldo_sebelum, alasan_penarikan, dibuat_oleh)
        values (${kantorId}, ${ani?.id}, ${hari}, 10000, 'tunai', 50000, 'diambil sebagian', ${bosId})`);
      await tx.execute(sql`
        insert into koreksi_tabungan (kantor_id, nasabah_id, tanggal, saldo_sebelum, selisih,
          alasan_koreksi, dibuat_oleh)
        values (${kantorId}, ${budi?.id}, ${awalLalu}, 200000, -5000, 'salah salin', ${bosId})`);

      const p = await kirim("/lapangan/portofolio", undefined, k);
      expect(p.status).toBe(200);
      expect(p.isi.pembanding.tabungan.ini).toEqual({
        masuk: 50_000,
        pembuka: 0,
        keluar: 0,
        ditarik: 10_000,
        koreksi: 0,
      });
      expect(p.isi.pembanding.tabungan.lalu).toEqual({
        masuk: 0,
        pembuka: 200_000,
        keluar: 0,
        ditarik: 0,
        koreksi: -5_000,
      });
    });
  }, 60_000);
});
