import { createRoute, z } from "@hono/zod-openapi";
import {
  idParamSchema,
  indeksBukuSchema,
  kartuPinjamanSchema,
  kartuTagihSchema,
  lunasLapanganSchema,
  pemutihanLapanganSchema,
  portofolioSchema,
  rincianPinjamanSchema,
  riwayatStatusSchema,
  saringPinjamanSchema,
  ubahPinjamanSchema,
} from "@opennael/contracts";
import { aman, galatLapangan, jawabanGalat, json } from "../../../platform/http/openapi";
import { buatRouter } from "../../../platform/http/router";
import { type PeriksaTokenAkses, wajibMasuk } from "../../../platform/http/wajib-masuk";
import type { LayananPinjaman } from "./layanan";

const tag = ["pinjaman"];
const galat = jawabanGalat(
  [400, "Data tidak sah"],
  [401, "Belum masuk"],
  [403, "Peran tidak boleh / bukan pegangan Anda"],
  [404, "Tidak ditemukan"],
  [409, "Nomor pinjaman sudah dipakai"],
  [422, "Melanggar aturan (pinjaman batal, tak ada perubahan)"],
);

const daftar = createRoute({
  method: "get",
  path: "/pinjaman",
  tags: tag,
  summary: "Kartu pinjaman — posisi tagih & kunci gulung (bos, pengawas; kolektor: pegangannya)",
  security: aman,
  request: { query: saringPinjamanSchema },
  responses: { 200: { description: "Daftar", ...json(z.array(kartuPinjamanSchema)) }, ...galat },
});
const satu = createRoute({
  method: "get",
  path: "/pinjaman/{id}",
  tags: tag,
  summary: "Rincian pinjaman + angka aturan macet hari ini",
  security: aman,
  request: { params: idParamSchema },
  responses: { 200: { description: "Rincian", ...json(rincianPinjamanSchema) }, ...galat },
});
const ubah = createRoute({
  method: "patch",
  path: "/pinjaman/{id}",
  tags: tag,
  summary: "Sunting nomor urut pinjaman (bos)",
  security: aman,
  request: { params: idParamSchema, body: { ...json(ubahPinjamanSchema), required: true } },
  responses: { 200: { description: "Tersimpan", ...json(rincianPinjamanSchema) }, ...galat },
});
const riwayatStatus = createRoute({
  method: "get",
  path: "/pinjaman/{id}/riwayat-status",
  tags: tag,
  summary: "Garis waktu status pinjaman (bos, pengawas)",
  security: aman,
  request: { params: idParamSchema },
  responses: {
    200: { description: "Garis waktu", ...json(z.array(riwayatStatusSchema)) },
    ...galat,
  },
});

const daftarPegangan = createRoute({
  method: "get",
  path: "/lapangan/pinjaman",
  tags: ["lapangan"],
  summary: "Pinjaman aktif yang dipegang kolektor ini",
  security: aman,
  responses: {
    200: { description: "Kartu tagih", ...json(z.array(kartuTagihSchema)) },
    ...galatLapangan,
  },
});

const portofolio = createRoute({
  method: "get",
  path: "/lapangan/portofolio",
  tags: ["lapangan"],
  summary: "Portofolio pegangan kolektor ini: jumlah & saldo berjalan, macet, diputihkan",
  security: aman,
  responses: {
    200: { description: "Ringkasan portofolio", ...json(portofolioSchema) },
    ...galatLapangan,
  },
});

const buku = createRoute({
  method: "get",
  path: "/lapangan/buku",
  tags: ["lapangan"],
  summary: "Buku kolektor: semua nasabah pegangan, satu baris per nasabah (pinjaman terbaru)",
  security: aman,
  responses: {
    200: { description: "Indeks nasabah", ...json(z.array(indeksBukuSchema)) },
    ...galatLapangan,
  },
});

const pemutihan = createRoute({
  method: "get",
  path: "/lapangan/pemutihan",
  tags: ["lapangan"],
  summary: "Pinjaman diputihkan nasabah pegangan kolektor ini (saldo dihapus, alasan, tanggal)",
  security: aman,
  responses: {
    200: { description: "Daftar pemutihan", ...json(z.array(pemutihanLapanganSchema)) },
    ...galatLapangan,
  },
});

const lunas = createRoute({
  method: "get",
  path: "/lapangan/lunas",
  tags: ["lapangan"],
  summary: "Pinjaman lunas bulan ini nasabah pegangan kolektor ini (dan sesudahnya: pinjam lagi?)",
  security: aman,
  responses: {
    200: { description: "Daftar lunas bulan ini", ...json(z.array(lunasLapanganSchema)) },
    ...galatLapangan,
  },
});

export function rutePinjaman(layanan: LayananPinjaman, periksa: PeriksaTokenAkses) {
  const router = buatRouter();
  const masuk = wajibMasuk(periksa);
  router.use("/lapangan/*", masuk);
  router.use("/pinjaman", masuk);
  router.use("/pinjaman/*", masuk);
  return router
    .openapi(daftar, async (c) =>
      c.json(await layanan.daftar(c.get("aktor"), c.req.valid("query")), 200),
    )
    .openapi(satu, async (c) =>
      c.json(await layanan.satu(c.get("aktor"), c.req.valid("param").id), 200),
    )
    .openapi(ubah, async (c) =>
      c.json(await layanan.ubah(c.get("aktor"), c.req.valid("param").id, c.req.valid("json")), 200),
    )
    .openapi(riwayatStatus, async (c) =>
      c.json(await layanan.riwayatStatus(c.get("aktor"), c.req.valid("param").id), 200),
    )
    .openapi(daftarPegangan, async (c) => c.json(await layanan.daftarPinjaman(c.get("aktor")), 200))
    .openapi(portofolio, async (c) => c.json(await layanan.portofolio(c.get("aktor")), 200))
    .openapi(buku, async (c) => c.json(await layanan.buku(c.get("aktor")), 200))
    .openapi(pemutihan, async (c) => c.json(await layanan.pemutihan(c.get("aktor")), 200))
    .openapi(lunas, async (c) => c.json(await layanan.lunas(c.get("aktor")), 200));
}
