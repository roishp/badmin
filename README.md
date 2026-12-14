# Badmin Mabar — Manajemen Mabar & Matchmaking Ganda Seimbang

Aplikasi web manajemen **mabar (main bareng) bulutangkis khusus pertandingan ganda** yang dibangun dengan **Next.js (App Router, TypeScript)**, **Tailwind CSS**, **Auth.js (Google OAuth)**, dan **PostgreSQL + Drizzle ORM**.

Seluruh logika bisnis, otorisasi admin komunitas, validasi profil, dan algoritma *matchmaking* dijalankan secara aman di sisi server.

---

## Fitur Utama

1. **Autentikasi Google OAuth & Gerbang Profil Wajib**
   - Login instan dengan Google OAuth.
   - Setelah login pertama (atau jika profil belum lengkap), pengguna diarahkan ke `/profile` untuk mengisi **Nama Tampilan** dan **Level Bermain** (`Beginner`, `Intermediate`, `Pro`).
   - Pengguna diblokir di sisi UI maupun API untuk bergabung ke komunitas atau mendaftar (*ngelist*) sesi mabar sebelum profil lengkap.
   - Pembatasan perubahan level bermain mandiri (*cooldown* 7 hari) untuk menjaga keadilan *matchmaking*.

2. **Beranda & Manajemen Komunitas**
   - Menampilkan daftar komunitas dengan kota, deskripsi, jumlah anggota, dan jumlah sesi aktif.
   - Dukungan *role* per komunitas (`member` dan `admin` / *organizer*).
   - Pengguna dapat membuat komunitas baru (otomatis menjadi `admin`) atau bergabung ke komunitas yang ada.

3. **Manajemen Sesi Mabar, Absensi & Lapangan Dinamis**
   - Admin komunitas dapat membuat sesi mabar baru (judul, tanggal/jam, lokasi GOR, kuota maksimal, catatan).
   - Anggota komunitas dapat melakukan *join/leave list* ("ngelist").
   - **Absensi (`checked`)**: Admin menandai pemain yang sudah hadir di lokasi.
   - **Jumlah Lapangan Wajib**: Admin wajib mengisi `jumlah_lapangan >= 1` sebelum menghasilkan jadwal pertandingan.
   - **Penambahan Lapangan Dinamis**: Saat sesi berlangsung, admin dapat menambah jumlah lapangan (`+1 Lapangan & Isi`) dan langsung mengisi jadwal untuk lapangan baru tersebut **tanpa merusak pertandingan yang sedang berjalan (`ongoing`)**.

4. **Algoritma Matchmaking Ganda Seimbang**
   - Diimplementasikan sebagai *pure function* di `src/lib/matchmaking.ts` dan diuji dengan Vitest.
   - Hanya memproses pemain dengan status hadir (`checked = true`) dan tidak sedang bertanding.
   - Pemetaan bobot level: `Beginner = 1`, `Intermediate = 2`, `Pro = 3`.
   - Meminimalkan selisih poin antar tim `abs((P1 + P2) - (P3 + P4))`, menghindari pertandingan timpang ekstrem, memprioritaskan keadilan giliran bermain (jumlah main paling sedikit & menunggu paling lama), serta variasi pasangan/lawan.
   - Sisa pemain yang tidak mendapat slot lapangan ditampilkan di **Waiting List / Cadangan**.
   - Tersedia **Mode Tukar Pemain Manual** bagi admin untuk menukar posisi pemain di lapangan atau dengan pemain di Waiting List.

---

## Setup Lokal

### 1. Prasyarat
- Node.js 20+ dan npm
- PostgreSQL 15+ (atau Docker Desktop untuk menjalankan `docker-compose.yml`)
- Kredensial **Google OAuth** dari [Google Cloud Console](https://console.cloud.google.com/apis/credentials)

### 2. Konfigurasi Environment Variable
Salin file `.env.example` menjadi `.env`:

```bash
cp .env.example .env
```

Isi nilai variabel di `.env`:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/badmin_mabar"

# Generate secret acak dengan: npx auth secret  atau  openssl rand -base64 32
AUTH_SECRET="ganti-dengan-secret-acak-minimal-32-karakter"
AUTH_URL="http://localhost:3000"

# Google OAuth Client ID & Secret
AUTH_GOOGLE_ID="your-google-client-id.apps.googleusercontent.com"
AUTH_GOOGLE_SECRET="your-google-client-secret"

# Opsional: set "true" di environment lokal jika ingin menguji tanpa Google OAuth
ENABLE_DEMO_LOGIN="false"
```

#### Setup Redirect URI di Google Cloud Console
Pada **OAuth 2.0 Client IDs**, tambahkan Authorized Redirect URI:
```text
http://localhost:3000/api/auth/callback/google
```

### 3. Jalankan PostgreSQL & Migrasi Database

Jika menggunakan Docker:
```bash
docker compose up -d
```

Jalankan migrasi Drizzle ke PostgreSQL dan isi *seed* data awal:
```bash
npm install
npm run db:migrate
npm run db:seed
```

*(Alternatif cepat untuk development: `npm run db:push && npm run db:seed`)*

### 4. Jalankan Aplikasi

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser.

---

## Pengujian (Unit Test)

Algoritma *matchmaking* ganda seimbang diuji secara menyeluruh di `src/lib/__tests__/matchmaking.test.ts`:

```bash
npm test
```

## Build & Typecheck

```bash
npx tsc --noEmit
npm run lint
npm run build
```
