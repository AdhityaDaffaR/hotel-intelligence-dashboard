<div align="center">

# Hotel Intelligence Dashboard

**Dashboard interaktif untuk mengeksplorasi data pemesanan hotel, pola pembatalan, harga, dan karakteristik tamu.**

<p>
  <a href="https://hotel-intelligence-dashboard-nine.vercel.app/"><strong>BUKA APLIKASI</strong></a>
  &nbsp; · &nbsp;
  <a href="https://github.com/AdhityaDaffaR/hotel-intelligence-dashboard"><strong>GITHUB REPOSITORY</strong></a>
</p>

<sub>Next.js · React · TypeScript · Supabase · Plotly.js</sub>

</div>

<p align="center">
  <img src="docs/images/dashboard-preview.png" alt="Preview Hotel Intelligence Dashboard" width="100%" />
</p>

---

## 1. Tentang Proyek

**Hotel Intelligence Dashboard** merupakan aplikasi web untuk menganalisis dan memvisualisasikan data historis pemesanan hotel. Dashboard dirancang agar pengguna dapat melihat informasi pemesanan dari beberapa sudut pandang, mulai dari ringkasan kinerja, perilaku reservasi, karakteristik harga, hingga profil tamu.

Aplikasi memiliki empat ruang analisis utama. Setiap halaman menyediakan indikator, grafik, dan filter yang membantu pengguna mengeksplorasi data berdasarkan kategori yang tersedia.

### Tujuan Pengembangan

- Menyajikan ringkasan data pemesanan hotel dalam bentuk indikator dan visualisasi.
- Mengidentifikasi pola pemesanan, pembatalan, dan ketidakhadiran tamu (*no-show*).
- Menganalisis tarif harian rata-rata (*Average Daily Rate/ADR*) dan estimasi nilai pemesanan.
- Mengeksplorasi asal, komposisi, dan karakteristik tamu.
- Menyediakan dashboard interaktif yang dapat diakses melalui browser.

## 2. Akses Aplikasi

Aplikasi telah dipublikasikan melalui Vercel dan dapat diakses secara publik menggunakan HTTPS tanpa perlu login.

**Aplikasi publik:** [https://hotel-intelligence-dashboard-nine.vercel.app/](https://hotel-intelligence-dashboard-nine.vercel.app/)

Tautan tersebut membuka halaman Ringkasan. Pengguna dapat berpindah ke tiga ruang analisis lainnya melalui menu navigasi di dalam aplikasi.

**Repository kode sumber:** [AdhityaDaffaR/hotel-intelligence-dashboard](https://github.com/AdhityaDaffaR/hotel-intelligence-dashboard)

## 3. Fitur dan Ruang Analisis

### 3.1 Ringkasan

Halaman Ringkasan memberikan gambaran umum mengenai kondisi data pemesanan hotel melalui indikator utama:

- Total pemesanan.
- Tingkat pembatalan.
- Jumlah pemesanan yang selesai (*Check-Out*).
- Rata-rata ADR.
- Rata-rata lama menginap (*Length of Stay*).
- Total tamu.

Visualisasi pendukung mencakup tren pemesanan bulanan, komposisi status reservasi, perbandingan jumlah pemesanan berdasarkan jenis hotel, dan distribusi *lead time*.

### 3.2 Analisis Pemesanan

Halaman ini berfokus pada volume dan perilaku reservasi, antara lain:

- Total pemesanan dan tingkat pembatalan.
- Jumlah pemesanan dibatalkan, selesai, dan *no-show*.
- Rata-rata *lead time* atau jarak waktu antara pemesanan dan tanggal kedatangan.
- Tren pemesanan berdasarkan bulan kedatangan.
- Distribusi pemesanan berdasarkan segmen pasar, tipe pelanggan, dan kanal distribusi.
- Komposisi status reservasi dan distribusi *lead time*.

### 3.3 Analisis Harga

Halaman Analisis Harga mengeksplorasi karakteristik tarif dan estimasi nilai pemesanan, meliputi:

- Rata-rata ADR dan median ADR.
- ADR tertinggi.
- Rata-rata lama menginap.
- Estimasi nilai pemesanan yang telah selesai.
- Tren ADR bulanan berdasarkan jenis hotel.
- Perbandingan ADR berdasarkan jenis hotel, segmen pasar, dan tipe pelanggan.
- Perkembangan estimasi nilai pemesanan berdasarkan periode.

Estimasi nilai pemesanan merupakan hasil perhitungan analitis dari data ADR dan lama menginap pada pemesanan yang telah selesai. Nilai ini bukan laporan transaksi keuangan aktual.

### 3.4 Analisis Tamu

Halaman Analisis Tamu berfokus pada asal dan komposisi tamu, dengan informasi seperti:

- Total tamu dan rata-rata jumlah tamu per pemesanan.
- Jumlah tamu dewasa, anak-anak, dan bayi.
- Jumlah serta proporsi pemesanan dari tamu berulang (*repeated guest*).
- Negara asal tamu berdasarkan jumlah pemesanan.
- Perkembangan jumlah tamu setiap bulan.
- Perbandingan tamu baru dan tamu berulang.
- Rata-rata jumlah tamu berdasarkan jenis hotel dan tipe pelanggan.

### 3.5 Fitur Umum

- **Filter interaktif:** pengguna dapat menyaring data berdasarkan kategori yang tersedia pada masing-masing halaman, seperti jenis hotel, tahun, segmen pasar, tipe pelanggan, dan status reservasi.
- **Visualisasi interaktif:** grafik dibuat menggunakan Plotly.js sehingga pengguna dapat berinteraksi dengan data pada grafik.
- **Ringkasan metrik:** setiap ruang analisis menyajikan indikator yang relevan dengan fokus analisisnya.
- **Pembaruan Realtime:** aplikasi mendengarkan peristiwa penambahan data (*INSERT*) pada tabel `public.bookings` di Supabase. Ketika data baru ditambahkan, dashboard mengambil kembali hasil analitik agar tampilan diperbarui.
- **Tampilan responsif:** antarmuka menyesuaikan ukuran layar desktop maupun perangkat yang lebih kecil.

## 4. Teknologi yang Digunakan

| Teknologi | Fungsi |
|---|---|
| Next.js 16.5.0 | Framework aplikasi web dan pengelolaan halaman menggunakan App Router |
| React 19 | Pembangunan antarmuka dan komponen interaktif |
| TypeScript | Pengetikan data dan struktur kode |
| Tailwind CSS 4 | Utilitas styling antarmuka |
| Plotly.js | Pembuatan grafik dan visualisasi interaktif |
| `react-plotly.js` | Integrasi Plotly.js dengan komponen React |
| Supabase / PostgreSQL | Penyimpanan data, pemrosesan kueri analitik melalui RPC, dan layanan Realtime |
| Python | Persiapan format file CSV untuk proses impor ke Supabase |
| Lucide React | Ikon antarmuka |
| Vercel | Hosting dan publikasi aplikasi web |

## 5. Arsitektur dan Alur Data

Aplikasi menggunakan Supabase sebagai sumber data utama. Dataset disiapkan dalam format CSV, dimasukkan ke tabel PostgreSQL, lalu diakses oleh aplikasi melalui fungsi Supabase RPC.

```text
Hotel Booking Demand Dataset
             |
             v
      Data hasil persiapan
             |
             v
       File CSV impor
             |
             v
          Supabase
          PostgreSQL
       public.bookings
             |
             v
        Supabase RPC
   Fungsi agregasi analitik
             |
             v
        Next.js + React
    Empat ruang analisis
             |
             v
          Plotly.js
   Grafik dan interaksi data
             |
             v
           Vercel
       Aplikasi HTTPS
```

Frontend tidak mengambil seluruh isi tabel untuk menghitung semua indikator di browser. Setiap halaman memanggil fungsi PostgreSQL melalui Supabase RPC, menerima hasil analitik, kemudian menampilkannya melalui komponen React dan Plotly.js.

Untuk pembaruan data, aplikasi menggunakan Supabase Realtime untuk mendengarkan peristiwa `INSERT` pada tabel `public.bookings`. Setelah menerima peristiwa tersebut, halaman analitik mengambil kembali data melalui fungsi RPC yang sesuai.

### Fungsi Supabase RPC

| Fungsi RPC | Digunakan oleh |
|---|---|
| `get_overview_dashboard` | Ringkasan |
| `get_booking_analytics_dashboard` | Analisis Pemesanan |
| `get_revenue_pricing_dashboard` | Analisis Harga |
| `get_guest_analytics_dashboard` | Analisis Tamu |

## 6. Struktur Repository

Berikut struktur direktori dan file utama yang digunakan dalam aplikasi dan tersedia pada repository:

```text
hotel-intelligence-dashboard/
│
├── app/
│   ├── (dashboard)/
│   │   ├── overview/
│   │   │   └── page.tsx
│   │   ├── booking-analytics/
│   │   │   └── page.tsx
│   │   ├── revenue-pricing/
│   │   │   └── page.tsx
│   │   ├── guest-analytics/
│   │   │   └── page.tsx
│   │   └── layout.tsx
│   ├── supabase-test/
│   │   └── page.tsx
│   ├── globals.css
│   ├── icon.svg
│   ├── layout.tsx
│   └── page.tsx
│
├── components/
│   ├── charts/
│   │   └── plotly-chart.tsx
│   ├── dashboard/
│   │   └── metric-card.tsx
│   └── layout/
│       └── dashboard-shell.tsx
│
├── data/
│   └── processed/
│       └── preprocessing_report.json
│
├── features/
│   ├── overview/
│   │   └── overview-dashboard.tsx
│   ├── booking-analytics/
│   │   └── booking-analytics-dashboard.tsx
│   ├── revenue-pricing/
│   │   └── revenue-pricing-dashboard.tsx
│   └── guest-analytics/
│       └── guest-analytics-dashboard.tsx
│
├── lib/
│   ├── analytics/
│   │   └── overview.ts
│   ├── data/
│   │   └── bookings.ts
│   └── supabase/
│       └── client.ts
│
├── public/
│
├── python/
│   └── prepare_supabase_import.py
│
├── types/
│   └── booking.ts
│
├── .gitignore
├── eslint.config.mjs
├── next-env.d.ts
├── next.config.ts
├── package.json
├── package-lock.json
├── tsconfig.json
└── README.md
```

### Penjelasan Bagian Kode

| Direktori / File | Kegunaan |
|---|---|
| `app/` | Mengatur routing, layout halaman, metadata aplikasi, dan stylesheet global. Folder `(dashboard)` mengelompokkan empat halaman analitik yang menggunakan layout dashboard yang sama. |
| `app/(dashboard)/*/page.tsx` | Entry point untuk masing-masing halaman. File ini memanggil komponen dashboard yang sesuai dari direktori `features/`. |
| `app/supabase-test/` | Halaman diagnostik untuk menguji apakah aplikasi berhasil menerima data dari fungsi Supabase RPC. |
| `components/layout/` | Komponen kerangka aplikasi, termasuk sidebar dan navigasi ant halaman. |
| `components/dashboard/` | Komponen kartu indikator atau metrik yang digunakan kembali pada halaman analitik. |
| `components/charts/` | Komponen pembungkus Plotly.js untuk menampilkan grafik secara responsif. |
| `features/` | Implementasi isi dan logika antarmuka untuk masing-masing ruang analisis. |
| `lib/data/bookings.ts` | Definisi tipe data analitik, pemanggilan empat fungsi RPC Supabase, serta subscription dan pengelolaan koneksi Realtime. |
| `lib/analytics/overview.ts` | Fungsi bantu perhitungan dan pemformatan nilai metrik. |
| `lib/supabase/client.ts` | Inisialisasi Supabase client menggunakan environment variables. |
| `types/booking.ts` | Definisi tipe data untuk record pemesanan hotel. |
| `python/prepare_supabase_import.py` | Menyiapkan kolom-kolom yang diperlukan aplikasi dari file CSV hasil pemrosesan untuk diimpor ke tabel Supabase. |
| `data/processed/preprocessing_report.json` | Ringkasan jumlah baris, rentang tanggal, pemeriksaan kualitas data, dan kebijakan pemrosesan dataset. |
| `public/` | Lokasi aset statis yang dapat disajikan oleh aplikasi Next.js. |
| `package.json` dan `package-lock.json` | Daftar dependensi JavaScript/TypeScript, versi paket, dan perintah yang tersedia untuk menjalankan proyek. |
| `next.config.ts`, `tsconfig.json`, dan `eslint.config.mjs` | Konfigurasi Next.js, TypeScript, dan ESLint. |
| `.gitignore` | Menentukan file dan direktori lokal yang tidak disertakan dalam Git, seperti file environment, dependensi, cache, dan CSV dataset. |

## 7. Sumber Dataset

Proyek ini menggunakan **Hotel Booking Demand Dataset**, yaitu data historis pemesanan dari dua jenis hotel: *City Hotel* dan *Resort Hotel*. Dataset yang digunakan mencakup periode kedatangan 1 Juli 2015 sampai 31 Agustus 2017. Ringkasan hasil pemeriksaan dataset juga tersedia pada file `data/processed/preprocessing_report.json` di repository.

Publikasi ilmiah yang mendeskripsikan dataset tersebut:

> Antonio, N., de Almeida, A., & Nunes, L. (2019). **Hotel booking demand datasets.** *Data in Brief, 22*, 41–49. https://doi.org/10.1016/j.dib.2018.11.126

Sumber untuk memperoleh dataset:

- **Artikel ilmiah:** [Hotel booking demand datasets — Data in Brief](https://doi.org/10.1016/j.dib.2018.11.126)
- **Distribusi dataset:** [Hotel Booking Demand — Kaggle](https://www.kaggle.com/datasets/jessemostipak/hotel-booking-demand)

File CSV mentah dan CSV hasil pemrosesan tidak disertakan dalam repository. File tersebut perlu diperoleh dan disiapkan secara terpisah sebelum melakukan impor data ke Supabase.

## 8. Persyaratan Sistem

Untuk menjalankan aplikasi web secara lokal, siapkan:

- Node.js 20.9 atau versi lebih baru.
- npm, yang tersedia bersama instalasi Node.js.
- Git untuk mengunduh repository.
- Project Supabase yang telah dikonfigurasi sesuai kebutuhan aplikasi.

Python 3 diperlukan apabila ingin menjalankan skrip persiapan CSV pada direktori `python/`. Skrip tersebut menggunakan modul bawaan Python sehingga tidak memerlukan instalasi paket Python tambahan.

## 9. Instalasi dan Konfigurasi Lokal

### 9.1 Unduh Repository

Jalankan perintah berikut pada terminal:

```bash
git clone https://github.com/AdhityaDaffaR/hotel-intelligence-dashboard.git
cd hotel-intelligence-dashboard
```

### 9.2 Instal Dependensi

```bash
npm ci
```

Perintah tersebut memasang dependensi sesuai versi yang tercatat pada `package-lock.json`.

### 9.3 Konfigurasi Environment Variables

Buat file `.env.local` pada direktori utama proyek, sejajar dengan `package.json`. Isi dengan kredensial dari project Supabase yang akan digunakan:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
```

Ganti nilai contoh tersebut dengan Project URL dan publishable key milik project Supabase. Jangan mengunggah `.env.local`, secret key, atau service-role key ke repository publik.

**Catatan keamanan:** variabel dengan awalan `NEXT_PUBLIC_` tersedia pada sisi browser. Gunakan publishable key untuk client-side dan atur Row Level Security (RLS), hak akses tabel, serta izin eksekusi fungsi RPC sesuai kebutuhan. Jangan pernah menaruh service-role key di frontend.

### 9.4 Persiapan Database Supabase

Aplikasi mengharapkan tabel `public.bookings` dan empat fungsi RPC berikut tersedia pada project Supabase:

```text
get_overview_dashboard
get_booking_analytics_dashboard
get_revenue_pricing_dashboard
get_guest_analytics_dashboard
```

Tabel `public.bookings` perlu memiliki kolom yang dibaca oleh aplikasi. File persiapan impor menggunakan kolom-kolom berikut:

```text
hotel
is_canceled
lead_time
arrival_date_year
arrival_month_number
arrival_date_month
arrival_date
total_nights
stays_in_weekend_nights
stays_in_week_nights
adults
children
babies
guest_count
country_display
market_segment_display
distribution_channel_display
customer_type_display
is_repeated_guest
adr
reservation_status
```

Aktifkan Supabase Realtime untuk tabel `public.bookings` agar aplikasi dapat menerima peristiwa `INSERT`.

**Informasi penting:** repository saat ini berisi kode frontend, pemanggilan RPC, dan skrip persiapan CSV. Definisi SQL untuk membuat tabel serta empat fungsi RPC tidak disertakan. Karena itu, pengguna yang memakai project Supabase baru perlu menyiapkan struktur tabel, fungsi RPC, dan izinnya terlebih dahulu agar seluruh halaman analitik dapat berjalan.

### 9.5 Menjalankan Aplikasi

Jalankan development server:

```bash
npm run dev
```

Kemudian buka [http://localhost:3000](http://localhost:3000) melalui browser. Halaman utama akan mengarahkan pengguna ke halaman Ringkasan.

### 9.6 Build untuk Production

Untuk memeriksa apakah aplikasi dapat dibangun:

```bash
npm run build
```

Untuk menjalankan hasil build production secara lokal:

```bash
npm run start
```

Untuk menjalankan pemeriksaan kode menggunakan ESLint:

```bash
npm run lint
```

## 10. Persiapan File CSV untuk Supabase

Repository tidak menyertakan file CSV dataset. Skrip `python/prepare_supabase_import.py` digunakan untuk memilih dan menyusun kolom dari file CSV hasil pemrosesan agar sesuai dengan kolom yang diperlukan pada tabel `public.bookings`.

Skrip membaca file masukan berikut:

```text
data/processed/hotel_bookings_processed.csv
```

Kemudian menghasilkan file:

```text
data/processed/hotel_bookings_supabase_import.csv
```

Setelah file masukan tersedia, jalankan perintah berikut dari direktori utama repository:

```bash
python python/prepare_supabase_import.py
```

Periksa hasil file impor sebelum memasukkannya ke tabel `public.bookings` melalui Supabase. Skrip ini berfungsi menyiapkan format CSV untuk impor; bukan skrip untuk membuat tabel atau fungsi RPC di database.

## 11. Deployment ke Vercel

Aplikasi dapat dipublikasikan dari repository GitHub menggunakan Vercel dengan langkah berikut:

1. Import repository GitHub ke Vercel.
2. Pilih framework **Next.js** dan gunakan root directory repository (`./`).
3. Tambahkan `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` pada Environment Variables Vercel.
4. Jalankan deployment.
5. Setelah deployment berstatus **Ready**, buka domain HTTPS dan periksa halaman dashboard serta koneksi Supabase.

---

## Referensi

1. Antonio, N., de Almeida, A., & Nunes, L. (2019). *Hotel booking demand datasets*. *Data in Brief, 22*, 41–49. https://doi.org/10.1016/j.dib.2018.11.126  
   **Artikel lengkap dan materi pendukung:** https://pmc.ncbi.nlm.nih.gov/articles/PMC6297060/

2. Mostipak, J. (n.d.). *Hotel Booking Demand* [Dataset]. Kaggle. https://www.kaggle.com/datasets/jessemostipak/hotel-booking-demand

---

<p align="center">
  <strong>Hotel Intelligence Dashboard</strong><br />
  Academic Data Visualization Project
</p>
