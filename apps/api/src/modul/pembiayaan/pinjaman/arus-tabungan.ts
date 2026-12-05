import { and, between, eq, isNull, ne, sql } from "drizzle-orm";
import type { Db } from "../../../platform/db/klien";
import { koreksiTabungan, nasabah, penarikanTabungan, pinjaman } from "../../../platform/db/skema";
import type { Aktor } from "../../../platform/http/aktor";

type Rentang = { mulai: string; selesai: string };

/** Arus tabungan selain tabungan keluar pelunasan (yang dihitung `pembanding.ts` per jenis). */
export interface ArusTabunganSebagian {
  masuk: number;
  pembuka: number;
  ditarik: number;
  koreksi: number;
}

const jumlahBila = (syarat: ReturnType<typeof sql>, nilai: unknown) =>
  sql<number>`coalesce(sum(case when ${syarat} then ${nilai} else 0 end), 0)`.mapWith(Number);
const dalam = (kolom: unknown, r: Rentang) => sql`${kolom} between ${r.mulai} and ${r.selesai}`;

/**
 * ARUS TABUNGAN dua rentang (bulan ini & sepadan bulan lalu) untuk nasabah yang kini dipegang
 * kolektor — aturan-usaha H1 (6 Des 2026, tab Tabungan Portofolio HP):
 *   masuk   = Σ `pinjaman.tabungan_masuk` akad baru/gulung (tanggal akad), tak batal;
 *   pembuka = Σ `tabungan_masuk` pinjaman salinan (tanggal disalin), tak batal;
 *   ditarik = Σ `penarikan_tabungan.nominal` tak batal (bos, kas kantor);
 *   koreksi = Σ `koreksi_tabungan.selisih` (bertanda).
 * Tiga kueri ringan, masing-masing dua rentang sekaligus.
 */
export async function arusTabungan(
  db: Db,
  aktor: Aktor,
  ini: Rentang,
  lalu: Rentang,
): Promise<{ ini: ArusTabunganSebagian; lalu: ArusTabunganSebagian }> {
  const pegangan = and(
    eq(nasabah.kantorId, aktor.kantorId),
    eq(nasabah.kolektorId, aktor.penggunaId),
  );
  const bukanSalinan = sql`${pinjaman.asal} <> 'migrasi'`;
  const salinan = sql`${pinjaman.asal} = 'migrasi'`;
  const [akad] = await db
    .select({
      masukIni: jumlahBila(
        sql`${bukanSalinan} and ${dalam(pinjaman.tanggalAkad, ini)}`,
        pinjaman.tabunganMasuk,
      ),
      masukLalu: jumlahBila(
        sql`${bukanSalinan} and ${dalam(pinjaman.tanggalAkad, lalu)}`,
        pinjaman.tabunganMasuk,
      ),
      pembukaIni: jumlahBila(
        sql`${salinan} and ${dalam(pinjaman.tanggalDisalin, ini)}`,
        pinjaman.tabunganMasuk,
      ),
      pembukaLalu: jumlahBila(
        sql`${salinan} and ${dalam(pinjaman.tanggalDisalin, lalu)}`,
        pinjaman.tabunganMasuk,
      ),
    })
    .from(pinjaman)
    .innerJoin(nasabah, eq(nasabah.id, pinjaman.nasabahId))
    .where(and(eq(pinjaman.kantorId, aktor.kantorId), pegangan, ne(pinjaman.status, "batal")));
  const [tarik] = await db
    .select({
      ini: jumlahBila(dalam(penarikanTabungan.tanggal, ini), penarikanTabungan.nominal),
      lalu: jumlahBila(dalam(penarikanTabungan.tanggal, lalu), penarikanTabungan.nominal),
    })
    .from(penarikanTabungan)
    .innerJoin(nasabah, eq(nasabah.id, penarikanTabungan.nasabahId))
    .where(
      and(
        eq(penarikanTabungan.kantorId, aktor.kantorId),
        pegangan,
        isNull(penarikanTabungan.dibatalkanAt),
        between(penarikanTabungan.tanggal, lalu.mulai, ini.selesai),
      ),
    );
  const [koreksi] = await db
    .select({
      ini: jumlahBila(dalam(koreksiTabungan.tanggal, ini), koreksiTabungan.selisih),
      lalu: jumlahBila(dalam(koreksiTabungan.tanggal, lalu), koreksiTabungan.selisih),
    })
    .from(koreksiTabungan)
    .innerJoin(nasabah, eq(nasabah.id, koreksiTabungan.nasabahId))
    .where(
      and(
        eq(koreksiTabungan.kantorId, aktor.kantorId),
        pegangan,
        between(koreksiTabungan.tanggal, lalu.mulai, ini.selesai),
      ),
    );
  return {
    ini: {
      masuk: akad?.masukIni ?? 0,
      pembuka: akad?.pembukaIni ?? 0,
      ditarik: tarik?.ini ?? 0,
      koreksi: koreksi?.ini ?? 0,
    },
    lalu: {
      masuk: akad?.masukLalu ?? 0,
      pembuka: akad?.pembukaLalu ?? 0,
      ditarik: tarik?.lalu ?? 0,
      koreksi: koreksi?.lalu ?? 0,
    },
  };
}
