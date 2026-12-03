# SiRiset — Sistem Informasi MBKM Riset Terpadu

> **Transformasi Proses Bisnis Program MBKM Riset / Penelitian (Konversi MB04 — 20 SKS)**  
> Proyek Akhir Mata Kuliah **Pemodelan Proses Bisnis** · Program Studi S1 Teknik Informatika, Fakultas Teknik, Universitas Trunojoyo Madura (UTM)

---

## 📌 Identitas Proyek & Akademik

| Atribut | Keterangan |
| :--- | :--- |
| **Mata Kuliah** | Pemodelan Proses Bisnis (PPB) — Kelas IF 4B |
| **Semester / Tahun** | Semester 5 / Semester Ganjil 2026/2027 |
| **Dosen Pengampu** | **Dr. Rika Yunitarini, ST., MT.** (NIP. `198306072006042001`) |
| **Institusi** | Program Studi Teknik Informatika, Jurusan Teknik Informatika, Fakultas Teknik, Universitas Trunodjoyo Madura |
| **Studi Kasus** | Transformasi Proses Bisnis Program MBKM Riset / Penelitian (Kode Mata Kuliah Konversi: **MB04**) |
| **Nama Sistem** | **SiRiset** (*Integrated Research MBKM Information System*) |
| **Kelompok Penyusun** | **Kelompok 2** |

### Anggota Tim Pengembang (Kelompok 2)

1. **Rifda Nahariyah** (NIM: `240411100019`)
2. **Reno Syaelendra** (NIM: `240411100020`)
3. **Evan Rafa Radya Alifian** (NIM: `240411100063`)
4. **A. Choiril Anwar El - A. R.** (NIM: `240411100098`)
5. **Surya Maulana Akhmad** (NIM: `240411100160`)

---

## 🎯 Latar Belakang & Transformasi Proses Bisnis

Berdasarkan wawancara bersama narasumber mahasiswa aktif MBKM Riset (**Ilyas**) dan Dosen Peneliti penerima hibah (**Dr. Mula'ab, S.Si., M.Kom.**), serta telaah dokumen resmi universitas (*Buku Panduan MBKM Penelitian LPPM UTM 2023*, *Panduan Penelitian Mandiri Edisi IX LPPM UTM 2026*, dan *Panduan Sosialisasi MBKM IF FT UTM 2026/2027*), proses MBKM Riset kondisi *As-Is* mengalami fragmentasi data lintas Program Studi (SI MBKM, SIAKAD), LPPM (SIMPELMAS), dan kanal ad-hoc (WhatsApp, Google Form, Google Classroom, lembar kertas).

**SiRiset** mengimplementasikan model proses bisnis target (**BPMN 2.0 To-Be**) berbasis prinsip **ESIA** (*Eliminate, Simplify, Integrate, Automate*) dan **PSC** (*Parallelize, Standardize, Control*) untuk menuntaskan **9 Pain Points (PP1–PP9)** dalam satu platform web terintegrasi.

```mermaid
flowchart LR
    subgraph AS_IS["Kondisi As-Is (Manual & Terfragmentasi)"]
        A1["Penawaran WA Grup / Personal"] --> A2["Seleksi Informal & Delay KRS"]
        A2 --> A3["Tanda Tangan Manual 3 Aktor"]
        A3 --> A4["Input Ganda SI MBKM + SIMPELMAS"]
        A4 --> A5["Logbook Tanpa Visibilitas Dosen"]
        A5 --> A6["Monev Google Classroom"]
        A6 --> A7["Nilai Kertas Fisik (Rawan Hilang)"]
    end

    subgraph TRANSFORMASI["Prinsip Rekayasa BPI"]
        direction TB
        T1["Eliminate: Berkas Fisik & Tanda Tangan Basah"]
        T2["Simplify: 1 Formulir Pendaftaran Terpadu"]
        T3["Integrate: Sinkronisasi SIAKAD & SIMPELMAS LPPM"]
        T4["Automate: Validasi IPK, SLA Timer, Notifikasi"]
        T5["Parallelize: E-Approval Simultan 3 Aktor"]
        T6["Standardize: Rubrik Nilai Digital & SOP Logbook"]
        T7["Control: Audit Trail & Tracking Target Luaran"]
    end

    subgraph TO_BE["Kondisi To-Be (Platform SiRiset Terpadu)"]
        B1["Portal Lowongan Riset Resmi"] --> B2["Pendaftaran & Verifikasi Otomatis SIAKAD"]
        B2 --> B3["E-Approval Simultan (One-Click)"]
        B3 --> B4["Data Sinkron SIMPELMAS 100%"]
        B4 --> B5["Digital Weekly Logbook & Dosen Feedback"]
        B5 --> B6["Ruang Unggah Monev Terpusat"]
        B6 --> B7["Digital Grading & Auto-Konversi Nilai"]
    end

    AS_IS ==> TRANSFORMASI ==> TO_BE

    style AS_IS fill:#fee2e2,stroke:#ef4444,stroke-width:2px,color:#991b1b
    style TRANSFORMASI fill:#fef3c7,stroke:#f59e0b,stroke-width:2px,color:#92400e
    style TO_BE fill:#dcfce7,stroke:#22c55e,stroke-width:2px,color:#166534
```

---

## ✨ Fitur Utama & Pemetaan BPMN To-Be

| Fase | Tahap To-Be & Solusi | Modul Aplikasi | Aktor Utama |
| :---: | :--- | :--- | :--- |
| **Fase 0** | Fondasi, Autentikasi & RBAC | Login NIM/NIP, Sesi Terenkripsi AES-256-GCM, Role Switcher | Seluruh Aktor (6 Peran) |
| **Fase 1** | Tahap 1 — Portal Lowongan Resmi (**PP1**) | Publikasi Hibah & Katalog Lowongan Riset Berkuota | Dosen Peneliti, Mahasiswa |
| **Fase 2** | Tahap 2 — Pendaftaran 1 Pintu (**PP2, PP4**) | Verifikasi IPK/MK Wajib SIAKAD (*Fail-Fast*), SLA Timer 7 Hari Kerja, Pelacak Status | Mahasiswa, Dosen Peneliti |
| **Fase 3** | Tahap 3 — *Parallel E-Approval* (**PP3**) | Fork-Join 3 Pihak Simultan, Lembar Pengesahan & Stempel QR Terverifikasi HMAC | Dosen Peneliti, Dosen Wali, Kaprodi |
| **Fase 4** | Tahap 4 — Validasi & Sync SIMPELMAS (**PP5**) | Validasi Akhir Prodi, *1-Click Sync* Adapter SIMPELMAS LPPM, Ekspor CSV SK Dekan | Koordinator MBKM |
| **Fase 5** | Tahap 5 — Logbook Mingguan (**PP7**) | Logbook 16 Pekan, Penandaan Keterlambatan Otomatis, *Inline Mentoring Notes* | Mahasiswa, Dosen Peneliti |
| **Fase 6** | Tahap 6 — Hub Monev Digital (**PP6**) | Unggah Laporan Kemajuan PDF & Evaluasi Penilaian Reviewer LPPM | Mahasiswa, Reviewer LPPM |
| **Fase 7** | Tahap 7 — Luaran & Rubrik Nilai (**PP8, PP9**) | Repositori Luaran, Rubrik Digital 4 Komponen, Konversi MB04 (20 SKS) & Berita Acara QR | Mahasiswa, Dosen Peneliti, Koordinator MBKM |
| **Fase 8** | Evaluasi Kinerja BPI & Analitik | Dasbor Analitik KPI (*As-Is* vs *To-Be*) & Quick Demo Bar | Koordinator MBKM, Kaprodi |

---

## 🛠️ Stack Teknologi & Infrastruktur Produksi

- **Framework & UI**: Next.js `15.5` (App Router, Server Actions, Middleware), React `19`, TypeScript `5.9`, Tailwind CSS `v4`
- **Basis Data & ORM**: **Neon Serverless PostgreSQL** (Vercel Marketplace, region `sin1`) + Prisma `6.19` (13 model relasional, 6 enum, pooled + unpooled)
- **Penyimpanan Berkas Privat**: **Vercel Blob Private Storage** (`@vercel/blob`, region `sin1`, opsional Supabase Storage) dengan validasi *magic bytes* dan otorisasi RBAC/anti-IDOR server-side
- **Hosting & Edge**: **Vercel Serverless** (Region Singapore `sin1`)
- **Validasi & Keamanan**: Zod `3.25`, `bcryptjs`, sesi cookie `HttpOnly` AES-256-GCM, stempel digital QR HMAC-SHA256, proteksi brute-force lintas serverless, header HSTS/CSP/Frame-Options
- **Visualisasi & Utilitas**: Recharts `2.15`, `qrcode` `1.5`, Lucide React `1.72`

---

## 🚀 Petunjuk Instalasi, Konfigurasi & Deployment

### 1. Setup Lokal / Staging dengan Vercel (Neon Postgres + Vercel Blob)

```bash
# 1. Pasang seluruh dependensi
npm install

# 2. Salin templat variabel lingkungan (atau jalankan `vercel env pull .env.local`)
cp .env.example .env

# 3. Terapkan skema PostgreSQL & semai data demo awal (+ unggah PDF demo ke private store)
npm run db:push
npm run db:seed

# 4. Jalankan server pengembang
npm run dev
```

*(Opsional jika memakai Supabase PostgreSQL)*: Jalankan [`prisma/rls-lockdown.sql`](prisma/rls-lockdown.sql) di **Supabase SQL Editor** setelah `npm run db:push` untuk mengaktifkan Row Level Security pada seluruh 13 tabel.

### 2. Variabel Lingkungan Wajib (Produksi Vercel)

Lihat rincian lengkap pada [`.env.example`](.env.example). Variabel utama yang wajib diset di **Vercel → Project Settings → Environment Variables**:

- `DATABASE_URL` & `DATABASE_URL_UNPOOLED` — koneksi pooled & direct Neon Postgres (otomatis disuntikkan integrasi Neon Vercel Marketplace)
- `BLOB_READ_WRITE_TOKEN` & `STORAGE_DRIVER="vercel-blob"` — otomatis terhubung dari Vercel Blob Private Store (`siriset-uploads`)
- `SESSION_SECRET` & `DOCUMENT_SIGNING_SECRET` — masing-masing ≥ 32 karakter acak (`openssl rand -hex 32`)
- `MAX_FILE_SIZE_MB="4"`, `APP_URL="https://<domain-anda>.vercel.app"`, `TRUST_PROXY="true"`
- `DEMO_MODE`, `SIAKAD_API_MOCK_ENABLED="true"`, `SIMPELMAS_API_MOCK_ENABLED="true"`

### 3. Daftar Skrip `package.json`

| Perintah | Fungsi |
| :--- | :--- |
| `npm run dev` | Menjalankan server pengembang Next.js (Turbopack) |
| `npm run build` | Menghasilkan Prisma Client dan mem-build aplikasi produksi |
| `npm run start` | Menjalankan hasil build produksi |
| `npm run lint` | Menjalankan pemeriksaan ESLint |
| `npm run typecheck` | Menjalankan pemeriksaan tipe TypeScript (`tsc --noEmit`) |
| `npm run db:push` | Menerapkan `prisma/schema.prisma` ke basis data PostgreSQL |
| `npm run db:seed` | Menyemai akun demo, lowongan, pendaftaran, logbook, dan berkas demo storage |
| `npm run db:reset` | Reset paksa basis data (`--force-reset`) lalu menyemai ulang seluruh data demo |
| `npm run db:studio` | Membuka antarmuka Prisma Studio |

### 4. Akun Demo Bawaan

Semua akun hasil seed menggunakan kata sandi default **`password123`** (atau nilai `SEED_DEFAULT_PASSWORD` jika diset saat seed):

| Nama | NIM / NIP | Peran | Keterangan Demo |
| :--- | :--- | :--- | :--- |
| **Reno Syaelendra** | `240411100020` | Mahasiswa | Pelamar baru (IPK 3.85, alur dari awal) |
| **Ilyas** | `220411100088` | Mahasiswa | Peserta riset aktif (16 logbook, tersinkron SIMPELMAS) |
| **Rifda Nahariyah** | `240411100019` | Mahasiswa | Akun mahasiswa tambahan |
| **Mahasiswa Uji Coba** | `230411100999` | Mahasiswa | IPK < 3.00 (uji validasi *fail-fast* SIAKAD) |
| **Dr. Mula'ab, S.Si., M.Kom.** | `197204152000031001` | Dosen Peneliti | Pemilik hibah riset, seleksi pelamar, E-Approval, penilaian |
| **Dr. Rika Yunitarini, ST., MT.** | `198306072006042001` | Dosen Wali, Dosen Peneliti | Multi-peran (*Role Switcher*), E-Approval |
| **Bain Khusnul Khotimah, S.T., M.Kom.** | `197905202005012002` | Kaprodi | Persetujuan E-Approval tingkat prodi |
| **Fifin Ayu Mufarroha, S.Kom., M.Kom.** | `198902122019032014` | Koordinator MBKM | Validasi prodi, sync SIMPELMAS, SK Dekan, Berita Acara, KPI |
| **Dr. Budi Santoso, MT.** | `196803121994031002` | Reviewer LPPM | Evaluasi laporan kemajuan monev digital |

---

## 🗺️ Struktur Direktori Aplikasi

```text
SiRiset/
├── .env.example                           # Templat konfigurasi variabel lingkungan
├── next.config.ts                         # Konfigurasi Next.js, security headers & batas unggah
├── vercel.json                            # Konfigurasi region Vercel Serverless (sin1 / Singapore)
├── package.json                           # Dependensi & skrip proyek
├── prisma/
│   ├── schema.prisma                      # Skema basis data PostgreSQL (13 model & 6 enum)
│   ├── seed.ts                            # Seeder akun sivitas akademika TI UTM & data demo
│   └── rls-lockdown.sql                   # Skrip penguncian RLS Supabase PostgREST
├── storage/
│   └── uploads/.gitkeep                   # Placeholder penyimpanan lokal (mode offline)
└── src/
    ├── middleware.ts                      # Proteksi sesi & matriks otorisasi RBAC
    ├── app/
    │   ├── actions/                       # Server Actions (auth, applications, approvals, coordinator, logbooks, monev, grading)
    │   ├── api/                           # Endpoint RESTful API, /api/health, & unduhan berkas terotorisasi
    │   ├── dashboard/
    │   │   ├── applications/[id]/pengesahan/  # Lembar pengesahan digital ber-QR
    │   │   ├── approvals/                 # Antrean E-Approval simultan 3 aktor
    │   │   ├── coordinator/               # Modul Koordinator MBKM (verification, sync-simpelmas, sk-dekan, grade-conversion, analytics-kpi)
    │   │   ├── lecturer/                  # Modul Dosen (vacancies, applicants, mentoring, grading)
    │   │   ├── lppm/monev-session/        # Modul Reviewer LPPM
    │   │   └── student/                   # Modul Mahasiswa (vacancies, tracker, logbook, monev, outputs)
    │   ├── login/                         # Halaman autentikasi NIM/NIP & demo quick-login
    │   ├── verify/                        # Portal publik verifikasi keaslian QR pengesahan & berita acara
    │   ├── error.tsx & not-found.tsx      # Halaman penanganan galat & 404 kustom
    │   └── robots.ts                      # Pengaturan noindex mesin pencari untuk lingkungan demo
    ├── components/                        # Komponen UI modular (charts, stepper, status badge, approval sheet, dll.)
    └── lib/                               # Logika domain, Supabase storage, adapter SIAKAD & SIMPELMAS, SLA, kriptografi QR, KPI
```
