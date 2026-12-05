# OpenNael

Pembukuan koperasi simpan-pinjam harian: kolektor menagih di lapangan, kasir
menerima setoran sore, pengawas memeriksa, bos memegang kendali. Repo ini
membangun ulang aplikasi lama dari akarnya — **rancangan database di
`docs/skema/` adalah acuannya**.

Nama aplikasi **OpenNael** (dulu "Nael Capital", ganti nama 26 Okt 2026):
teks tampilan `OpenNael`, nama teknis huruf kecil (`@opennael/*`,
`opennael://`, `com.opennael.app.*`). **Nael Capital** tetap nama usaha
koperasinya — contoh nama kantor di docs & data uji memakai nama itu. Nama
`naelcapital` hanya tersisa di rujukan repo/aplikasi lama.

Dokumen yang dibaca lebih dulu:

| Dokumen | Isi |
|---|---|
| [`docs/produk.md`](docs/produk.md) | Peran & aplikasi, alur satu hari, jenis & status pinjaman, **istilah** |
| [`docs/aturan-usaha.md`](docs/aturan-usaha.md) | Rumus & aturan bernomor dengan contoh angka — acuan `packages/domain` dan ujinya; ubah dokumen ini lebih dulu |
| [`docs/keputusan.md`](docs/keputusan.md) | Keputusan besar beserta alasan dan yang ditolak — keputusan baru ditambahkan di sini |
| [`docs/skema/`](docs/skema/README.md) | Rancangan database per tabel + konvensi penamaan |
| [`docs/arsitektur/`](docs/arsitektur/README.md) | Susunan kode: [pedoman](docs/arsitektur/pedoman-struktur.md) (aturan umum struktur) dan [struktur](docs/arsitektur/struktur.md) (peta pemindahan, batas API, urutan kerja, gerbang verifikasi) |
| [`docs/tampilan.md`](docs/tampilan.md) | **Huruf besar-kecil**: teks isian disimpan lowercase; tampilan nama lowercase, kampung UPPERCASE, keterangan/alasan lowercase, judul Kapital Tiap Kata — lewat pembantu `@opennael/format`, web & HP |
| [`docs/tema.md`](docs/tema.md) | **Tema**: HP hanya terang (putih kertas + terakota), web bos terang & gelap dengan palet sama; satu sumber token HP di `apps/mobile/src/tema/` (palet → token → native), aturan, pagar otomatis, tahapan |

Skill proyek: **`tabel-baru`** (`.claude/skills/tabel-baru/SKILL.md`) — langkah baku
membangun satu tabel dari `docs/skema/`. Claude Code memuatnya otomatis;
agen lain (Codex) membaca berkas itu saat diminta membangun tabel.

Berkomunikasi dengan pemilik dalam **bahasa Indonesia**.

## Pembagian aplikasi (keputusan pemilik, 23 Okt 2026)

| Aplikasi | Untuk | Cara masuk |
|---|---|---|
| **`apps/web`** | **Bos saja** | Nomor HP + kata sandi; registrasi kantor baru (berkode). Bos juga **menyetujui tautan HP** karyawan dari web (memindai QR dengan kamera atau mengetik kodenya). |
| **`apps/mobile`** | **Kasir, pengawas, kolektor saja** | **Hanya tautan QR** yang disetujui bos. |

Di aplikasi mobile **tidak ada** layar login nomor HP + kata sandi, registrasi,
atau layar khusus bos — istilah "login/daftar" milik web. Sebaliknya web
tidak dipakai kasir, pengawas, atau kolektor.

## Struktur monorepo (Bun workspaces)

| Folder | Isi |
|---|---|
| `apps/api` | Server HTTP + database (satu-satunya yang menyentuh Postgres). |
| `apps/mobile` | Aplikasi Android/iOS untuk **kasir, pengawas, kolektor** — masuk hanya lewat tautan QR. |
| `apps/web` | Aplikasi web **bos** — masuk nomor HP + kata sandi, registrasi kantor, persetujuan tautan HP, dan seluruh pekerjaan bos. |
| `packages/contracts` | Skema Zod bentuk permintaan & respons API — dipakai bersama server dan klien. Folder mengikuti konteks API (`bersama`, `identitas`, `kantor`, `hari-kolektor`, `pembiayaan`, …); `src/index.ts` mengekspor semuanya, klien cukup mengimpor `@opennael/contracts`. |
| `packages/domain` | Aturan usaha murni tanpa I/O: rumus akad, jadwal tagih, aturan macet, rumus kas. Dipakai server dan aplikasi (pratinjau di HP). |
| `packages/api-client` | Klien API bersama web & HP: transport bersesi (token akses, refresh sekali dibagi), sesi dengan penyimpan yang disuntik aplikasi, **kunci idempoten tertunda + ulang otomatis** operasi tulis idempoten (penyimpan disuntik: web `localStorage`, HP brankas), `panggil`/`ambil`, klien `hc` bertipe per konteks (`api.<konteks>.<jalur>`), **katalog kueri** `kueri.*` (kunci + fungsi + opsi bawaan tiap bacaan) beserta awalan kunci `kunci.*`. |
| `packages/format` | Format tampilan murni yang dipakai web & HP: uang (`rupiah`, `bacaUang`), tanggal kantor (`tanggal`, `jam`, `waktu`), label enum. Tanpa React/I/O/warna. |
| `docs/skema` | Rancangan database final, satu dokumen per tabel. |
| `scripts` | Skrip repo: rilis OTA (`kirim-ota.ts`), pemeriksa arsitektur (`cek-arsitektur.ts` + `arsitektur/` + `kepemilikan-tabel.ts`, diuji `bun test scripts`). Skrip milik satu paket tinggal di paket itu (mis. `apps/api/scripts/migrasi.ts`). |

Arah ketergantungan: `apps/*` → `packages/*`; `packages/domain` tidak
bergantung pada apa pun; `packages/contracts` hanya pada `zod` (dan `domain`
bila perlu tipe); `packages/format` hanya pada `domain` (tipe);
`packages/api-client` pada `contracts`, `hono`, `@tanstack/react-query` (peer), dan tipe `@opennael/api/tipe/*`.

## Stack (diputuskan 23 Okt 2026)

### Pondasi

| Alat | Untuk apa |
|---|---|
| **Bun** | Runtime, package manager (workspaces), uji (`bun test`), build. |
| **TypeScript `strict`** | Semua paket; `tsconfig` dasar bersama di root. |
| **Biome** | Lint + format semua paket (pengganti ESLint + Prettier). |

### `apps/api`

| Alat | Untuk apa |
|---|---|
| **Hono** di `Bun.serve` | Rute HTTP. |
| **`@hono/zod-openapi`** + **Zod** | Validasi, tipe, dan OpenAPI dari satu definisi rute; juga validasi `.env` saat server menyala. |
| **Scalar** (`@scalar/hono-api-reference`) | Halaman dokumentasi API. |
| **Drizzle ORM** + **drizzle-kit** | Kueri bertipe & migrasi; trigger/fungsi/`EXCLUDE` lewat migrasi SQL kustom. |
| **postgres.js** | Driver Postgres (Supabase dev & VPS). `bigint` rupiah → `number`. |
| **`Bun.password`** (argon2id) | Hash kata sandi bos — tanpa paket native. |
| **`hono/jwt`** | Token akses; token refresh per perangkat sesuai [schema-perangkat.md](docs/skema/schema-perangkat.md). |
| **hono-rate-limiter** (memori) | Batas permintaan — satu proses, tanpa Redis. |
| **pino** | Log terstruktur JSON ke stdout (`platform/log.ts`; tingkat dari `LOG_LEVEL`, bawaan `info`). Satu baris per permintaan (`platform/http/log.ts`: metode, jalur tanpa query, status, ms, `requestId` yang juga dikirim sebagai header `X-Request-Id`); isi permintaan, query string, token, dan alamat klien **tidak dicatat**; galat tak terduga lewat `ringkasGalat` (tanpa SQL/parameter/detail Postgres). Uji memakai log diam. |
| **croner** | Jadwal dalam proses: sapuan tengah malam, pembersihan foto sementara. |
| Penyimpanan berkas: satu antarmuka, dua penggerak | **Disk lokal** (dev & VPS) atau **S3** via `Bun.s3` (mis. Cloudflare R2). |

Sengaja **tidak** dipakai: Redis (kunci idempoten disimpan di Postgres),
Sharp (HP sudah mengompres & menyimpan ulang foto; server memeriksa tipe dari
isi berkas, ukuran, SHA-256).

### Paket bersama

| Paket | Isi |
|---|---|
| `packages/contracts` | Skema Zod permintaan & respons — dipakai rute Hono dan formulir klien. |
| `packages/domain` | Aturan usaha murni: rumus akad, jadwal tagih, macet, rumus kas, kalender kantor (tanggal = teks `YYYY-MM-DD`; WIB/WITA/WIT offset tetap, tanpa pustaka tanggal). |

### `apps/mobile`

| Alat | Untuk apa |
|---|---|
| **Expo** (SDK terbaru) + **Expo Router** | Aplikasi Android/iOS. |
| **EAS Build + EAS Update** | APK & pembaruan OTA. |
| **`StyleSheet`** bawaan React Native + token `src/tema/` | Gaya. **Tidak pernah NativeWind, Tailwind, atau pustaka gaya berbasis kelas lain di HP** (keputusan final pemilik, 25 Okt 2026) — jangan diusulkan lagi. Nilai warna dari skala Tailwind (stone, emerald, red, amber) ditambah kertas & terakota buatan sendiri, jarak kelipatan 4 pt, huruf dalam pt. Layar merangkai komponen dasar `src/komponen/ui/` (satu komponen per berkas: `layar`, `teks`, `tombol`, `isian`, `kartu`, `lencana`, `spanduk`, `pilihan`, `ikon`; gaya bersama `useG` di `gaya-bersama.ts`) dan gaya bersama `g`; warna (`"#…"`), ukuran huruf, dan jarak selalu dari token. Ukuran khusus satu elemen (lebar avatar, tombol rana) boleh di `StyleSheet` lokal layar itu. **Tanpa bayangan** (16 Nov 2026): kedalaman = latar kertas → `permukaan` putih (kartu, isian); yang melayang (`permukaanTinggi`: lembar bawah) dipisah garis; tab bar mengambang hitam hangat (`latarTab`) dengan kapsul coral meluncur di tab aktif; jangan memakai `boxShadow`/`elevation` di layar. **Hanya tema terang: putih kertas + terakota, semua mode kerja terakota** (keputusan pemilik, 24 Nov 2026; menggantikan "hanya gelap" 16 Nov): tidak ada pilihan Gelap / Ikuti HP, tidak ada percabangan tema di layar mana pun. Arti warna terpisah dari merek: `utama*` terakota = merek & aksi, `sukses*` hijau = berhasil / boleh, `bahaya*` merah = galat & belum boleh, `waspada*` amber = peringatan — jangan memakai `utama` untuk arti berhasil. **Satu sumber kebenaran = `src/tema/`** ([docs/tema.md](docs/tema.md)): `palet.ts` (SATU-SATUNYA tempat hex/rgba), `token.ts` (token semantik `WARNA`, `AKSEN`, `RUANG`, `SUDUT`, `HURUF`, `TEBAL`, `SENTUH`), dan `native.ts` → `tema-native.json` (dibaca `app.config.ts`; hasilkan ulang dengan `bun apps/mobile/scripts/tulis-tema-native.ts`). Layar mengimpor dari `@/tema`, **tidak pernah** palet mentah maupun warna literal — dijaga `cek:arsitektur` (`warna-literal`, `palet-mentah`) dan uji kontras `src/tema/token.test.ts` (teks penting ≥ 7:1, karena dipakai di bawah matahari). Nama token = peran, bukan warna. Cara memakai: **tanpa hook** — komponen & layar mengimpor `WARNA`, `AKSEN`, `RUANG`, `SUDUT`, `HURUF`, `TEBAL` dari `@/tema` langsung dan menulis gaya dengan `StyleSheet.create` di tingkat modul; gaya bersama `g` dari `@/komponen/ui/gaya-bersama`; header navigasi `OPSI_STACK` (Stack kolektor/kasir/pengawas) dan `OPSI_TAB` (tab kolektor) dari `@/tema` (`src/tema/navigasi.ts`). Hook lama (`useWarna`, `useGaya`, `useWarnaMode`, `useG`, `useOpsiStack`) dan `komponen/ui/tampilan.tsx` sudah dihapus (16 Nov 2026) — jangan dibuat lagi. Isi terakota berteks (tombol utama, +, chip aktif) = `utamaIsi` (coral) + `teksAtasUtama` (tulisan GELAP — putih di coral hanya 3,1:1). `userInterfaceStyle` selalu `light`. |
| **Lucide** (`lucide-react-native`, di atas `react-native-svg`) | Ikon — sama dengan web (shadcn/ui), keputusan pemilik 27 Okt 2026. Hanya lewat `<Ikon nama="…">` (`src/komponen/ui/ikon.tsx`); ikon didaftar di `src/komponen/ui/daftar-ikon.ts` dengan **impor per ikon** (`lucide-react-native/icons/<nama>`) — impor dari akar paket membawa ±1.600 ikon (+2 MB bundel/OTA). Tanpa versi isi: keadaan aktif = warna + `tebal`. |
| Klien RPC Hono (`hc`) per modul + **TanStack Query** | Data. Kiriman gagal diulang otomatis dengan **kunci idempoten** yang sama — tanpa mode offline penuh (sinyal buruk jarang). Dikerjakan transport `packages/api-client` (bukan layar): hanya operasi di `OPERASI_IDEMPOTEN` (`packages/contracts`), hanya bila hasilnya tak pasti (jaringan putus/batas waktu/502–504). **Operasi tulis baru yang dibungkus `denganIdempotensi` di API wajib ditambahkan ke `OPERASI_IDEMPOTEN`**; selain itu tidak pernah diulang otomatis. Bacaan lewat katalog `kueri.*` (`useQuery(kueri.setoran.hari())`), bukan array `queryKey` di layar. |
| **react-hook-form** + Zod | Formulir dengan skema dari `contracts`. |
| **expo-camera** | Foto serah terima (kamera saja, bukan galeri) & pemindai QR. |
| **expo-image-manipulator** | Kompres & simpan ulang foto (±200 KB, EXIF terbuang). |
| **expo-location** | GPS titik rumah & lokasi foto. |
| **expo-secure-store** | Token perangkat. |
| **react-native-reanimated** + **expo-haptics** | Animasi di UI thread & getar halus. Kurva, durasi, dan pembangun bersama (`MUNCUL`, `HILANG`, `GESER`) di `src/komponen/ui/gerak.ts`: ease-out untuk masuk/keluar, tak pernah ease-in, < 300 ms, mulai dari skala 0,95 (bukan 0). Animasi hanya untuk kejadian yang jarang (ganti mode = layar transisi `TiraiMode`, dipicu lewat `beralihMode`) dan pindah langkah alur bertahap (akad: `GESER_LANGKAH`, maju dari kanan / mundur dari kiri), bukan pindah tab biasa. **Getar hanya di momen yang berarti** (keputusan pemilik 24 Nov 2026; "setiap tombol bergetar" terasa berisik): tombol HP hanya lewat `Tekan` (`src/komponen/ui/tekan.tsx`) — `Pressable` langsung ditolak `cek:arsitektur` (`pressable-langsung`) — dan **bawaannya tanpa getar**. Yang bergetar (`getar.ts`): tiap angka papan Bayar/Gulung & baris Ganti Mode (`pilih`), rana kamera (`ketuk`), tekan lama tercapai (`tahan`, otomatis), tombol di belakang kartu tagih terbuka — LIBUR/JANJI BESOK saat digeser ke kiri, LUNASI saat digeser ke kanan (`pilih`), transaksi **berhasil / galat** (otomatis lewat `MutationCache` di `app/_layout.tsx`; Libur/Lunasi kartu di `aksi-kartu.ts`). Pindah tab, menyaring, membuka & menutup tidak bergetar. |
| **react-native-keyboard-controller** | Isian tak tertutup papan ketik di iOS & Android layar penuh (edge-to-edge): `KeyboardProvider` di `app/_layout.tsx`, layar berisian memakai `Gulir` / `GulirKeyboard` (`src/komponen/ui/layar.tsx`) — bukan `ScrollView` polos + `automaticallyAdjustKeyboardInsets` (iOS saja). Sudah ada di Expo Go SDK 58. |

### `apps/web`

| Alat | Untuk apa |
|---|---|
| **React + Vite** | Aplikasi bos (SPA statis). |
| **TanStack Router** | Navigasi bertipe. |
| **TanStack Query** + `hc` | Data. Bacaan lewat katalog `kueri.*` dari `@/lib/api` (`useQuery(kueri.pengguna.kolektor())`), invalidasi lewat `kunci.*` — **tanpa array `queryKey` literal di layar** (dijaga `cek:arsitektur`). Pembatalan uang lewat `tulis.batal.*` (satu definisi untuk layar asal dan daftar aktivitas). Bacaan baru ditambahkan ke katalog di `packages/api-client/src/kueri/<konteks>.ts` beserta uji kunci & rutenya. |
| **TanStack Table** | Tabel besar (nasabah, transaksi, buku kas). |
| **Tailwind CSS + shadcn/ui** | Tampilan. **Putih kertas + terakota** seperti HP, dengan **mode Terang & Gelap** (tombol di menu: Ikuti Perangkat → Terang → Gelap; `src/lib/tema.ts`, tersimpan di `localStorage`). Nilai warna hanya di `src/index.css` (`:root` & `.dark`); layar memakai kelas token (`bg-card`, `text-muted-foreground`, `text-sukses`, `bg-bahaya-lembut`, `text-utama`), **bukan** kelas warna Tailwind langsung (`text-red-700`) yang tak ikut mode gelap ([docs/tema.md](docs/tema.md#web-bos)). |
| **Recharts** | Grafik harian. |

### Uji

- `packages/domain`: uji murni (rumus akad, macet, jadwal, kas).
- `apps/api`: rute lewat `app.request(...)` tanpa menyalakan server; uji yang
  menyentuh database **hanya ke Supabase dev** (dijaga pemeriksaan host); uji
  skema memastikan CHECK, FK, dan trigger menolak data salah.

### Lingkungan

| | Git | Database | Server |
|---|---|---|---|
| Pengembangan | `dev` | Supabase (Postgres polos) | `bun --watch` di laptop |
| Produksi | `main` | **Sementara Supabase** (sama dengan `dev`) sampai API dipasang di VPS; lalu PostgreSQL di VPS | **Nanti** VPS dengan domain `opennael` (belum dibeli): `bun build --compile` (satu berkas program) + systemd, di belakang **Nginx** (sudah terpasang; Caddy ditimbang lagi saat rilis) — Nginx juga melayani berkas statis `apps/web`. Sampai itu API untuk HP = laptop lewat ngrok (lihat Aturan kerja). |

**Saklar gerbang kalender lapangan** (aturan-usaha C4, keputusan 26 Okt 2026):
`VALIDASI_JAM_KERJA`, `VALIDASI_HARI_KERJA`, `VALIDASI_LIBUR_KANTOR` di
`apps/api/.env`. Laptop: `false` (uji kapan saja); VPS: `true` atau tidak
ditulis (bawaannya `true`). Server menolak menyala bila ada yang `false`
sementara `DATABASE_URL` bukan `*.supabase.com`. Hanya gerbang lapangan &
absen — hari tagih, macet, sapuan tetap memakai kalender sungguhan. Untuk
menguji alert gerbangnya, setel `true` di laptop. **`bun --watch` tidak
memantau `.env`**: sesudah mengubahnya, matikan lalu nyalakan ulang
`bun run dev` di `apps/api`.

### Catatan Hono

- **Rute dipecah per konteks dan submodul** (`modul/<konteks>/<submodul>/rute.ts`;
  konteks lain hanya diimpor lewat `modul/<konteks>/index.ts`) dan klien RPC
  dibuat per modul — satu tipe gabungan raksasa memperlambat `tsc`. Pembantu
  definisi rute (`json`, `aman`, `jawabanGalat`) ada sekali di
  `platform/http/openapi.ts`; pemeriksa token disuntik ke `wajibMasuk`.
- **Bentuk data tetap di `packages/contracts`** (Zod); rute Hono memakainya,
  bukan mendefinisikan ulang.
- **Tipe untuk klien `hc` = berkas deklarasi, per konteks**: `apps/api`
  menghasilkan `apps/api/tipe/*.d.ts` (`bun run tipe`, tidak ikut repo); tiap
  `modul/<konteks>/index.ts` mengekspor `Rute<Konteks>` dan klien memuatnya
  lewat `@opennael/api/tipe/<konteks>`. **Hanya `packages/api-client`** yang
  mengimpor tipe itu (`buatKlien` → `api.<konteks>.<jalur>`); web dan HP tidak.
  Impor langsung dari `apps/api/src` ikut membawa tipe Bun/`node:crypto` ke
  pemeriksaan tipe HP. Skrip `typecheck` api-client/web/mobile menghasilkan
  tipe itu lebih dulu.
- Middleware yang dirangkai sendiri: log (pino), rate limit, penerjemah galat
  domain → respons HTTP.

## Database

- **`docs/skema/` adalah sumber kebenaran.** Ubah dokumennya lebih dulu (dan
  sepakati dengan pemilik), baru skema Drizzle & migrasinya. Konvensi penamaan
  ada di `docs/skema/README.md` — wajib diikuti: `kantor_id`, `dibuat_at`,
  `<kejadian>_at` + `<kejadian>_oleh`, `alasan_<kejadian>`, boolean tanpa
  `is_`, nama constraint berpola.
- **Postgres polos.** Jangan memakai fitur khusus Supabase (Auth, Storage,
  RLS, Realtime, Edge Functions) — produksi berjalan di Postgres VPS dan harus
  pindah tanpa mengubah kode. Supabase hanya tempat Postgres pengembangan.
- **Teks isian huruf kecil** (konvensi skema #10, [`docs/tampilan.md`](docs/tampilan.md)):
  nama, kampung, alasan, keterangan disimpan lowercase — kontrak memakai
  `teksKecil`, database CHECK `<tabel>_huruf_kecil_check`. Kolom teks isian
  baru wajib ikut keduanya; tampilan lewat pembantu `@opennael/format`.
- **Uang**: `bigint` rupiah, tanpa pecahan. Tabel uang **hanya bertambah** —
  salah catat dibatalkan (`dibatalkan_at/_oleh/alasan_batal`), tidak disunting
  atau dihapus. Riwayat (`riwayat_perubahan`) hanya untuk data yang ditimpa
  atau dihapus.
- **Tanggal pembukuan** = kalender kantor (`kantor.zona_waktu`), kolom `date`.
- **Tenant**: setiap kueri dibatasi `kantor_id` dari token; FK gabungan
  `(x_id, kantor_id)` menjaga data lintas kantor.
- CHECK yang melibatkan kolom boleh kosong ditulis dengan `IS NOT NULL`
  eksplisit — CHECK meloloskan NULL.

## Aturan kerja

- **Skrip yang menulis atau menghapus isi database** (seed, drop, reset, data
  uji) wajib menolak berjalan bila host `DATABASE_URL` bukan Supabase dev
  (berakhiran `.supabase.com`). Produksi tidak pernah disentuh dari mesin
  pengembang.
- **Jangan menjalankan `expo web`** atau server pratinjau web untuk aplikasi
  mobile. Verifikasi lewat `tsc`/lint/uji, lalu pemilik mencoba di HP-nya.
- **Rahasia** (`DATABASE_URL`, kunci JWT, kunci penyimpanan berkas) hanya di
  `.env` — tidak pernah di-commit. Sediakan `.env.example`.
- **Bekerja di branch `dev`** (keputusan pemilik 26 Okt 2026) — api, web, dan
  mobile sekaligus (satu repo). **Commit lalu push otomatis** ke `origin/dev`
  setiap selesai satu langkah yang lolos pemeriksaan.
- **`main` = hasil tahap akhir**: digabung dari `dev` **hanya saat pemilik
  bilang "gabung ke main"** — `git checkout main && git merge --ff-only dev &&
  git push`, lalu kembali ke `dev`. OTA (`update:preview`, `update:expogo`)
  **hanya dari `main`** dan dijaga `scripts/kirim-ota.ts` (menolak bila bukan
  `main`, ada perubahan belum di-commit, atau `main` belum sama dengan GitHub).
- Repo lama (`desktop\re-launching\naelcapital` dan `naelcapitalAPI`) masih
  dipakai karyawan di lapangan — **jangan mengubah branch `main` repo lama**.
- **Aplikasi mobile baru terpisah dari aplikasi lama**: proyek EAS
  `@socialnael/opennael` (`c433d424…`, ditautkan 26 Okt 2026; bukan
  `NaelCapital`/`d537903a…` milik APK lapangan lama) dan paket
  `com.opennael.app.preview`. Jangan menautkan ke proyek EAS lama atau memakai
  paket `com.naelcapital.app` — pembaruan OTA bisa nyasar ke HP karyawan.
  Proyek EAS sebelum ganti nama (`d1db6915…`, slug lama) tidak dipakai lagi.
- **APK `preview` = aplikasi lapangan sementara** (keputusan pemilik 26 Okt
  2026): belum ada akun Play Store / App Store, jadi kolektor, kasir, dan
  pengawas nanti memasang APK `preview` (Android) dari `main`. **Tugas
  terbuka sebelum dipasang di HP karyawan**: ganti identitasnya (nama "Nael
  Uji" → mis. "OpenNael", paket `.preview` → mis. `com.opennael.app`) — satu
  build ulang; dikerjakan bersama persiapan VPS.
- **API `preview` sementara = terowongan ngrok ke laptop** (26 Okt 2026,
  sampai API dipasang di VPS — pekerjaan terakhir proyek): variabel EAS
  `EXPO_PUBLIC_API_URL` lingkungan `preview` =
  `https://barterer-sapling-cabbage.ngrok-free.dev`. Nael Uji hanya bisa
  memanggil API selama laptop menyalakan `apps/api` `bun run dev` **dan**
  `ngrok http --url=barterer-sapling-cabbage.ngrok-free.dev 3000`. Alamat API
  tidak ikut sidik jari runtime (sudah diuji): pindah ke VPS cukup ganti
  variabel lalu `update:preview`, tanpa build ulang. API di laptop menjalankan
  kode branch yang sedang dikerjakan (biasanya `dev`) — diterima pemilik
  sampai VPS siap (HP karyawan belum memakai APK sebelum itu); aturan API
  kompatibel mundur tetap berlaku.

## Jalur rilis aplikasi HP (keputusan pemilik, 24 & 26 Okt 2026)

Satu nama jalur di semua tempat: **profil EAS = `APP_VARIANT` = channel =
branch EAS Update**.

| Jalur | Git | Aplikasi / paket | JS dari |
|---|---|---|---|
| `development` | `dev` | **Expo Go** di HP Android & iPhone (tanpa build) — tempat menguji perubahan sebelum digabung ke `main` | Metro di laptop |
| `preview` | `main` | Nael Uji / `com.opennael.app.preview` — **aplikasi lapangan sementara** (pengganti Play Store) | EAS Update channel `preview` (manual dari **root**: `bun run update:preview --message "<isi>"`) |
| `expogo` | `main` | **Expo Go** — iPhone pemilik tanpa akun Apple Developer (Android juga bisa); tanpa build, tanpa profil EAS | EAS Update channel `expogo`, runtime `exposdk:58.0.0` (manual dari **root**: `bun run update:expogo --message "<isi>"`) |
| `production` | belum dipakai | menunggu akun Play Store / App Store | EAS Update channel `production` |

- **Jalur `expogo`**: dibuka di Expo Go lewat tautan tetap
  `exp://u.expo.dev/c433d424-1542-47d3-b01b-bbe14a2e76de?channel-name=expogo&runtime-version=exposdk:58.0.0`
  (dipindai sekali; pembaruan berikutnya masuk sendiri). API = lingkungan
  `preview`. Naik SDK = runtime `exposdk:` ikut berganti, tautan diperbarui.
- **Skrip OTA di `package.json` root** (`scripts/kirim-ota.ts`): mengubah
  `scripts` di `apps/mobile/package.json` mengubah sidik jari Nael Uji (sudah
  diuji). Skrip lama `update:preview` di `apps/mobile/package.json` dibiarkan
  hanya karena menghapusnya pun mengubah sidik jari — **jangan dipakai**.
- `runtimeVersion` = **fingerprint**: perubahan JS boleh lewat OTA; perubahan
  native (paket ber-kode native, `app.json`, plugin) wajib build ulang — OTA ke
  APK lama otomatis tidak masuk. `eas update` wajib memakai `APP_VARIANT` yang
  sama dengan build-nya (skrip `update:<jalur>` sudah menyetelnya).
- OTA `preview` **langsung sampai ke HP karyawan** begitu APK dipakai di
  lapangan — uji dulu di `dev` lewat Expo Go, gabung ke `main` hanya atas kata
  pemilik. Update rusak: `eas update:rollback`. (Rencana lama — `production`
  diisi `eas update:republish` dari `preview` — berlaku lagi saat ada akun
  toko.)
- **API kompatibel mundur** terhadap versi HP yang masih beredar (HP baru
  menerima OTA saat aplikasi dibuka ulang).
- Alamat API `preview` = variabel EAS `EXPO_PUBLIC_API_URL` lingkungan
  `preview` (`https://`, dijaga `app.config.ts` agar IP laptop dari `.env`
  tidak ikut terbundel).

## Perintah

Dari root repo:

| Perintah | Isi |
|---|---|
| `bun install` | Pasang dependensi semua paket (satu `bun.lock`). |
| `bun run typecheck` | `tsc --noEmit` di setiap paket. |
| `bun run test` | `bun test` di setiap paket yang punya uji. Uji skema database berjalan ke Supabase dev (`apps/api/.env`) dalam satu transaksi yang dibatalkan; tanpa `DATABASE_URL` dilewati. |
| `bun run lint` | Biome: lint + cek format (Markdown & `docs/` tidak ikut). |
| `bun run cek:arsitektur` | `scripts/cek-arsitektur.ts`: batas impor API (`platform/` ↔ `modul/`, antar-konteks hanya lewat `index.ts`), siklus antar-konteks/antar-fitur, penulisan tabel hanya oleh pemiliknya, batas paket, dan larangan `queryKey` array literal di web/HP. Data kepemilikan tabel & panah konteks di `scripts/kepemilikan-tabel.ts` — **tabel baru wajib didaftarkan di sana**. Batas impor web/HP (`komponen/`, `fitur/`) dijaga Biome (`noRestrictedImports`). |
| `bun run format` | Biome: rapikan kode & urutkan import. |
| `bun run update:preview --message "<isi>"` | OTA jalur `preview` (APK lapangan Android). Hanya dari `main` yang bersih & sudah di-push. |
| `bun run update:expogo --message "<isi>"` | OTA jalur `expogo` (Expo Go tanpa Metro, Android & iOS). Hanya dari `main` yang bersih & sudah di-push. |

Per paket (`cd apps/<nama>`):

| Paket | Perintah |
|---|---|
| `apps/api` | `bun run dev` (server + muat ulang otomatis, port dari `.env`, bawaan 3000); dokumentasi API di `/dokumentasi`, OpenAPI di `/openapi.json`. Server juga menjalankan **sapuan tutup hari** (saat menyala + tiap jam menit ke-5) ke database di `.env` — di pengembangan: Supabase dev; menyunting `server.ts` saat `--watch` menyala memicu sapuan itu. |
| `apps/web` | `bun run dev` (Vite, port 5173) bersama `apps/api` `bun run dev` — web memanggil API di `/api/...` yang diteruskan Vite ke port 3000 (di produksi: Nginx `location /api/ { proxy_pass http://127.0.0.1:3000/; }`), satu asal tanpa CORS. `bun run build` = tipe API + typecheck + berkas statis `dist/`. Sesi bos di `localStorage`. Komponen shadcn/ui disalin tangan ke `src/komponen/ui/` (CLI `shadcn` menggantung di mesin ini); rute berbasis berkas di `src/rute/` (plugin TanStack Router; `src/routeTree.gen.ts` dihasilkan Vite saat `dev`/`build` dan **di-commit**, jangan disunting — ubah berkas rute lalu jalankan `bunx vite build` supaya pohonnya ikut berubah), dipecah kode otomatis per rute; parameter pencarian (`?…`) tiap rute = skema Zod lunak di `src/lib/pencarian.ts` (nilai tak sah diabaikan, bukan galat; diuji `bun test apps/web/src`), dipasang di `validateSearch`; layar di `src/fitur/<area>/layar-*.tsx` dengan `komponen/`, `data.ts`, `inti.ts`; fitur lain hanya lewat `@/fitur/<nama>` (`index.ts`); `src/komponen/` bersama tanpa data/sesi. |
| `apps/mobile` | `bun run start` (Metro mode **Expo Go** — satu-satunya cara membuka aplikasi di Android & iPhone; Expo Go di HP harus versi SDK 58 dari toko; `expo-dev-client` sengaja tidak dipasang supaya `expo start` selalu mode Expo Go); paket ber-kode native dipasang dengan `bunx expo install <paket>` (versi cocok SDK), bukan `bun add`; `bunx expo-doctor` untuk memeriksa. **Tidak pernah `expo web`.** HP kolektor punya **tiga mode** (26 Nov 2026): **Kerja** `app/kolektor/(kerja)/` (tab Harian · Mingguan · Tempoan + akad, lonceng Notifikasi), **Rekap** `(rekap)/` (tab Portofolio · Foto · Performa, dibuka di Portofolio; tombol kanan **Menu** = lembar ubin: **Mutasi Kas** — arus kas hari ini & Buka Laporan, layar bertumpuk `/kolektor/mutasi-kas` (`fitur/mutasi-kas`, juga daftar Storting/Droping per nasabah) —, **Ringkasan** — storting & droping PER BULAN, `/kolektor/ringkasan` —, Gaji, Riwayat Kas, Absensi, Buku — `fitur/menu`), **Akun** `(akun)/` (Profil · Pengaturan · Bantuan); mode = grup rute yang terpasang (`fitur/mode`), pindah mode hanya lewat `beralihMode`. **Penamaan: nama yang tampil = nama rute = nama berkas/folder** (tab Foto = `(rekap)/foto.tsx` = `fitur/foto`; layar Gaji = `app/kolektor/gaji.tsx` = `fitur/gaji`); nama yang tak tampil lagi dihapus dari kode; "mode" hanya Kerja/Rekap/Akun, harian/mingguan/tempoan = "jenis". Rute di `src/app/` (Expo Router; **tipis** — baca parameter lalu render `Layar…` dari `src/fitur/<area>/`; penjaga sesi & peran dengan `Stack.Protected` di `app/_layout.tsx`, bukan `<Redirect>` per tata letak); alias `@/` = `src/` (`paths` di `tsconfig.json`, tidak ikut sidik jari), berkas `inti/` yang diuji `bun test` memakai impor relatif; integrasi perangkat di `src/platform/` (brankas, foto, perangkat), antar-fitur hanya lewat `@/fitur/<nama>` (`index.ts`); panduan resmi Expo ada di `apps/mobile/AGENTS.md`. Alamat API di `apps/mobile/.env`: `EXPO_PUBLIC_API_URL=http://<IP laptop>:3000` (bukan localhost). Pemeriksaan bundel tanpa HP: `bunx expo export --platform android --output-dir <folder sementara>`. **Aplikasi harus tetap bisa dibuka Expo Go** (keputusan 25 Okt 2026): paket ber-kode native hanya yang sudah ada di Expo Go SDK 58, versinya persis `bunx expo install --check`. Tambah `-- --clear` untuk mengosongkan cache. **Jalankan Expo dari path asli** (`...\Desktop\...`, huruf besar-kecil persis seperti di disk): dari `...\desktop\...` Metro memuat setiap modul dua kali dan Expo Go iOS crash (`Tried to register two views with the same name RNCSafeAreaProvider`); `metro.config.js` menolak bundling dari path seperti itu dan menunjukkan `cd` yang benar. Pembungkus di `scripts` sengaja tidak dipakai — `scripts` package.json ikut sidik jari runtime. Babel memakai bawaan Expo (tanpa `babel.config.js`), Metro bawaan + penjaga itu. Galat start iOS di React Native seperti `property is not writable` (`__FUSEBOX_REACT_DEVTOOLS_DISPATCHER__`), `Global was not installed`, atau `Tried to register two views` hampir pasti **bundel ganda** — periksa huruf path dulu (bundel iOS dev ±2700 modul per 26 Nov 2026 — wajar; hampir dua kali lipat = ganda, cek salinan `react-native` di bundel), jangan menambal React Native. Tambalan Fusebox & catatan JSX-NativeWind lama dibuang 25 Okt 2026 setelah diuji di iPhone dari path asli. Bug `Cannot find native module 'ExpoAsset'` saat muat ulang di tempat milik Expo Go 58.0.5 (expo/expo#52146), sudah diperbaiki di rilis Expo Go berikutnya — perbarui Expo Go dari toko. **Development build tidak dipakai** (keputusan 25 Okt 2026): `expo-dev-client` & profil EAS `development` dibuang; memasangnya lagi membuat `expo start` jatuh ke mode development build. **Preview**: `bun run build:preview` (APK Nael Uji, channel `preview`); OTA-nya dari **root** (`bun run update:preview`), bukan skrip `update:preview` di paket ini. |

Catatan instalasi: `bunfig.toml` memakai `linker = "hoisted"` — instalasi
isolated (bawaan Bun 1.3) membuat salinan ganda `expo`/`react-native` yang
ditolak `expo-doctor`. `react`/`react-dom` di `apps/web` disamakan persis
dengan versi yang dipatok Expo di `apps/mobile`.

Database (`cd apps/api`, membaca `apps/api/.env`):

| Perintah | Isi |
|---|---|
| `bun run db:generate` | Skema Drizzle (`src/platform/db/skema/`) → berkas SQL baru di `src/platform/db/migrasi/`. Periksa SQL-nya sebelum diterapkan. |
| `bunx --bun drizzle-kit generate --custom --name <nama>` | Migrasi SQL kustom kosong — untuk fungsi, trigger, `EXCLUDE`. |
| `bun run db:migrate` | Terapkan migrasi yang belum jalan (dicatat di `drizzle.__drizzle_migrations`). Lewat `scripts/migrasi.ts`, yang menolak berjalan bila host bukan Supabase dev. |
| `bun run data:buat` | **Data uji lapangan** (`scripts/data-uji.ts`): 35 nasabah lama (salinan migrasi) untuk kolektor `rian-demo` — 25 harian, 5 mingguan, 5 tempoan — plus riwayat absen 12 hari kerja supaya tempoan berada di tahap berbeda. Menolak bila kantor sudah punya nasabah. Pemilik memicunya dengan "buat data nasabah sekarang". |
| `bun run data:hapus` | Kosongkan semua data **kecuali** kantor, pengguna, pengaturan kantor (pekan kerja, libur kantor, tarif gaji, rem kantor/kolektor), dan tautan HP (perangkat & tautan); berkas foto ikut dihapus. Pemilik memicunya dengan "hapus semua data nasabah". |
| `bun run data:bulan-lalu` | **Pembukuan dua bulan terakhir** (`scripts/data-bulan-lalu.ts` + simulasi murni `scripts/simulasi-lapangan.ts`, 28 Nov 2026) supaya Ringkasan, Performa, dan Portofolio HP punya pembanding: untuk `rian-demo`, pinjaman **sebelumnya** (ke-1…ke-5) dari nasabah salinan dibuat sebagai akad baru yang lunas sebelum pinjaman sekarang, plus 2 nasabah macet bulan lalu → akad (foto memakai berkas yang ada), setoran harian/mingguan/tempoan, absen + kas lapangan + laporan + serah terima ke kasir, biaya, transfer, potret `posisi_harian` — semua lewat CHECK & trigger biasa. Jendela = awal bulan sebelum bulan lalu s/d sehari sebelum `tanggal_disalin`. Jalankan sesudah `data:buat`; `-- --ulang` menghapus hasil sebelumnya lalu membuat lagi, `-- --coba` menjalankan lalu membatalkan. |

Migrasi yang sudah diterapkan **tidak pernah disunting** — perubahan selalu
lewat migrasi baru. Nama constraint ditulis eksplisit sesuai konvensi #8
(`foreignKey({ name })`, bukan `.references()` yang memberi nama bawaan).

Pemeriksaan sebelum commit: `bun run typecheck && bun run test && bun run lint && bun run cek:arsitektur`.
