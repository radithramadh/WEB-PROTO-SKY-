# AGENTS.id.md - Panduan Pengembang

Panduan ringkas untuk mengembangkan **Portal Usul Satyalancana Karya Satya 2026**.

## 1. Tentang Proyek

Portal Kementerian ATR/BPN ini digunakan untuk mengajukan dan mengelola usulan Satyalancana Karya Satya masa kerja 10, 20, dan 30 tahun.

- **Pengaju** mengisi formulir, menyimpan draf otomatis, lalu mengirim usulan.
- **Admin** meninjau dan mengelola usulan yang sudah dikirim.
- Sistem membuat dokumen Daftar Riwayat Hidup (DRH).
- MongoDB menyimpan data pengguna, usulan, dan audit log.

## 2. Struktur Proyek

```text
SISTEM-TRIAL/
├── .github/workflows/ci.yml       # CI dengan Node 22
├── backend/
│   ├── server.js                  # API, autentikasi, validasi, dan MongoDB
│   ├── package.json               # Dependensi dan perintah backend
│   ├── .env.example               # Contoh konfigurasi
│   └── test/api.test.js           # Tes API dengan MongoDB in-memory
├── frontend/
│   ├── index.html                 # Halaman utama Vite
│   ├── package.json               # Dependensi dan perintah frontend
│   ├── vite.config.js             # Konfigurasi Vite dan proxy API
│   └── src/                       # Komponen, halaman, API, dan gaya
├── scripts/
│   └── dev.mjs                    # Menjalankan backend dan frontend sekaligus
├── package.json                   # Skrip root (`npm.cmd run dev`)
├── DESIGN.md                      # Spesifikasi sistem desain dossier Pengaju
├── README.md                      # Panduan penggunaan dan deployment
├── AGENTS.md                      # Panduan versi asli
└── AGENTS.id.md                   # Panduan bahasa Indonesia ini
```

## 3. Teknologi dan Layanan

| Bagian                    | Teknologi yang digunakan                          | Kegunaan                                                    |
| ------------------------- | ------------------------------------------------- | ----------------------------------------------------------- |
| Bahasa backend            | Node.js 22, JavaScript CommonJS                   | Menjalankan server API                                      |
| API                       | Express 5                                         | REST API, autentikasi, validasi, dan endpoint aplikasi      |
| Database                  | MongoDB dengan driver resmi `mongodb`             | Menyimpan pengguna, usulan, konfigurasi, dan audit log      |
| Frontend                  | React 18, Vite 6, JavaScript ESM, CSS             | Aplikasi web dan proses build                               |
| Klien API                 | `fetch` melalui `frontend/src/api/client.js`      | Mengirim permintaan ke endpoint `/api`                      |
| Autentikasi               | `jsonwebtoken`, cookie HTTP-only, `bcryptjs`      | Sesi pengguna dan hash kata sandi                           |
| Keamanan API              | `helmet`, `express-rate-limit`                    | Header keamanan dan pembatasan permintaan                   |
| Unggah berkas             | `multer`                                          | Menerima PDF/JPG/PNG maksimal 10 MB                         |
| Penyimpanan berkas        | Folder lokal `backend/uploads/`                   | Menyimpan berkas unggahan; MongoDB hanya menyimpan metadata |
| Pembuatan dokumen         | `docx`                                            | Membuat dokumen DRH                                         |
| Tes API                   | `node --test`, `supertest`, `createInMemoryMongo` | Menguji endpoint tanpa database eksternal                   |
| Hosting yang direncanakan | Vercel                                            | Target hosting frontend; belum dikonfigurasi                |

Database yang dipakai aplikasi adalah MongoDB. Penyedia MongoDB untuk deployment belum ditetapkan. API backend juga belum dikonfigurasi untuk hosting Vercel.

Saat pengembangan lokal, `frontend/vite.config.js` meneruskan `/api` dan `/healthz` ke backend di `http://localhost:3001`.

## 4. Perintah Pengembangan

Di Windows, gunakan `npm.cmd` agar tidak terkena pembatasan PowerShell pada `npm.ps1`.

### Pengembangan Full-Stack (Satu Perintah)

```powershell
# Dari direktori root: menjalankan backend (http://localhost:3001) dan frontend (http://localhost:8000) bersamaan
npm.cmd run dev
```

### Backend

```powershell
cd backend
npm.cmd install
npm.cmd test
npm.cmd start
```

Server berjalan di `http://localhost:3001` dan memerlukan koneksi MongoDB.

### Frontend

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
npm.cmd run build
```

Server pengembangan berjalan di `http://localhost:8000`. Vite meneruskan permintaan API ke backend lokal di port `3001`.

### Konfigurasi

Atur nilai berikut di `backend/.env`:

```env
PORT=3001
NODE_ENV=development
JWT_SECRET=your-secure-random-secret
FRONTEND_ORIGIN=http://localhost:8000
MONGODB_URI=mongodb://127.0.0.1:27017/satyalancana
MONGODB_DB_NAME=satyalancana
```

## 5. Aturan Perubahan Kode

### Data dan MongoDB

- Gunakan driver resmi MongoDB (`findOne`, `updateOne`, `find`, `insertOne`, `deleteOne`, `deleteMany`).
- Pertahankan indeks:
  - `users.nip` dan `users.id` harus unik.
  - `submissions.owner_user_id` tidak unik agar pengaju dapat memiliki beberapa usulan.
  - `submissions.updated_at` dan `audit_log.created_at` diurutkan menurun.
- `GET|PUT /api/submissions/me` harus menggunakan usulan terbaru pengaju. Jangan hapus usulan lama karena diperlukan untuk riwayat dan tinjauan admin.
- Autosave dan unggahan memperbarui satu draf privat. Admin hanya boleh melihat usulan dengan `status === 'submitted'`.
- Setelah usulan dikirim, perubahan berikutnya harus membuat draf privat baru.
- Admin tidak boleh melihat draf atau lampirannya. Uji aturan ini dengan tes API in-memory.
- Endpoint CRUD admin hanya boleh mengelola usulan yang sudah dikirim. Catat perubahan dan penghapusan di audit log.
- Pertahankan dukungan `createInMemoryMongo` agar tes CI tidak memerlukan layanan eksternal.
- Simpan metadata lampiran di `submissions.attachments`, bukan isi berkas.
- Migrasi saat startup harus bisa mengganti indeks unik lama pada `submissions.owner_user_id` dengan indeks tidak unik.

### Validasi dan keamanan

- Validasi data di backend; jangan hanya mengandalkan frontend.
- Gunakan daftar field `FIELD_NAMES` dan validasi `REQUIRED_FIELDS` saat `status === 'submitted'` di `backend/server.js`.
- `f_nip` harus tepat 18 angka.
- Tanggal seperti `f_tgllahir` dan `f_pangkat_tmt` harus berformat `YYYY-MM-DD`.
- Panjang teks maksimal 1.000 karakter (`MAX_TEXT_LENGTH = 1000`).
- Pertahankan dua peran: `'pengaju'` dan `'admin'`. Lindungi endpoint admin dengan `requireRole('admin')`.
- Endpoint pengaju hanya boleh mengakses data milik pengguna yang sedang masuk.
- Unggah berkas hanya menerima `application/pdf`, `image/jpeg`, dan `image/png`, maksimal 10 MB.
- Validasi nama field lampiran dengan `ATTACHMENT_FIELDS`.
- Gunakan nama penyimpanan buatan server dan `path.basename()` saat mencari berkas. Jangan gunakan nama berkas asli sebagai path.
- Catat login, logout, baca, tulis, hapus, ekspor, dan pembuatan dokumen dengan `audit(userId, action, resource, metadata)`.

### Istilah dan gaya

- Pertahankan istilah kepegawaian Indonesia, seperti NIP, TMT, SK CPNS, SK Pangkat, SK Jabatan, Keppres, Golongan/Ruang, Satker, Satyalancana Karya Satya, dan DRH.
- Jangan mengubah komentar atau dokumentasi kode yang sudah ada kecuali memang perlu.

## 6. Pemeriksaan Sebelum Selesai

- Jalankan `npm.cmd test` di `backend/`.
- Jalankan `npm.cmd run build` di `frontend/`.
- Pastikan berkas JavaScript yang diubah tidak memiliki kesalahan sintaks.
- Jangan memasukkan kunci atau rahasia ke Git.
- Pastikan perubahan tidak merusak `.github/workflows/ci.yml`.
- Catat setiap perubahan kode, arsitektur, dan UI di `AGENTS.md` (Section 7 Changelog, serta Section 2 bila ada file baru/dihapus) dan jaga agar `AGENTS.id.md` tetap selaras.
