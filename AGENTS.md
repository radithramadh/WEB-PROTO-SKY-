# AGENTS.md - Developer & AI Agent Guidelines

This document provides system context, technical architecture, operational commands, and coding guidelines for AI assistants and engineers working on the **Portal Usul Satyalancana Karya Satya 2026** codebase.

---

## 1. Project Overview

- **Repository**: `SISTEM-TRIAL`
- **Application**: Portal Usul Satyalancana Karya Satya (Kementerian ATR/BPN)
- **Domain**: Web application for submitting, validating, managing, and exporting Civil Servant Honor Proposals (*Satyalancana Karya Satya* 10, 20, and 30 years).
- **Key Capabilities**:
  - Applicant (*Pengaju*) submission flow with real-time draft auto-save and submission validation.
  - Official *Daftar Riwayat Hidup* (DRH) `.docx` document generation via server-side templating.
  - Administrative (*Admin*) review panel with real-time polling list view and audit logs.
  - MongoDB database integration for unified persistence across users, submissions, and audit logging.

---

## 2. Architecture & Directory Structure

```
SISTEM-TRIAL/
├── .github/
│   └── workflows/
│       └── ci.yml               # GitHub Actions CI (runs on Node 22)
├── backend/
│   ├── server.js                # Express 5 API, MongoDB integration, auth, RBAC, validators, docx generator
│   ├── package.json             # Backend dependencies & test scripts
│   ├── .env.example             # Example environment variables
│   └── test/
│       └── api.test.js          # Native Node.js test suite using supertest & in-memory Mongo adapter
├── frontend/
│   ├── index.html               # Vite HTML5 SPA entry point
│   ├── package.json             # React 18 & Vite configuration
│   ├── vite.config.js           # Vite dev server with proxy to backend
│   └── src/
│       ├── main.jsx             # React entry point
│       ├── App.jsx              # Role-based view router
│       ├── api/client.js        # Typed API client
│       ├── context/AuthContext.jsx # Auth session state
│       ├── components/          # Navbar, Footer, Modal, FormWizard, ScrollableTabList, DRHPreview
│       ├── utils/               # eligibility.js, scrollToSection.js
│       ├── pages/               # Login, PengajuPortal, AdminDashboard, pengaju/*
│       └── styles/              # index.css, palette.css, sky-sections.css
├── scripts/
│   └── dev.mjs                  # Combined backend + frontend dev runner
├── package.json                 # Root scripts (`npm.cmd run dev`)
├── DESIGN.md                    # Portal Pengaju dossier design system specification
├── README.md                    # Operational & deployment documentation
├── AGENTS.md                    # Agent & development guidelines (this file)
└── AGENTS.id.md                 # Indonesian summary of developer guidelines
```

---

## 3. Technology Stack

### Backend
- **Runtime**: Node.js (Node 22 LTS)
- **Framework**: Express 5 (`express: ^5.1.0`)
- **Security & Utilities**:
  - `helmet`: HTTP headers security
  - `multer`: Multipart PDF/image upload handling with a 10 MB limit
  - `cookie-parser`: Secure HTTP-only cookies (`satyalancana_session`)
  - `express-rate-limit`: Rate limiting (10 req / 15 min for login, 120 req / 15 min for mutations)
  - `jsonwebtoken`: 8-hour signed session JWTs
  - `bcryptjs`: Password hashing for seeded users
- **Database**:
  - **MongoDB** via official native driver (`mongodb: ^6.13.0`)
  - Collections: `users`, `submissions`, `audit_log`
  - Automated indexing and seed initialization
- **Document Generation**: `docx` library generating formatted `.docx` files
- **Attachment Storage**: Uploaded PDF/JPG/PNG files are stored in `backend/uploads/`; MongoDB stores attachment metadata and the generated storage filename. The uploads directory is excluded from Git.
- **Testing**: Node built-in test runner (`node --test`) with `supertest` & in-memory Mongo test adapter

### Frontend
- **Framework**: React 18 with Vite 6 (`@vitejs/plugin-react`)
- **Languages**: JavaScript (ESM, JSX), HTML5, Vanilla CSS Design System
- **Icons**: `lucide-react`
- **State & Routing**: Context-based authentication state (`AuthContext.jsx`) and dynamic view router (`App.jsx`)
- **Integration Layer**: `frontend/src/api/client.js` typed client communicating with Express 5 backend; Vite dev server proxies `/api` to `http://localhost:3001`.
- **File Upload UI**: `FormulirUsulan.jsx` sends attachments as `FormData`; `AdminDashboard.jsx` displays authenticated `Lihat` links for stored attachments.

---

## 4. Operational & CLI Commands

> [!IMPORTANT]
> **Windows PowerShell Execution Policy**:
> On Windows, running `npm` directly may trigger a security restriction on `npm.ps1`. **Always use `npm.cmd`** when running commands via shell.

### Full-Stack Development (Single Command)
```powershell
# From repository root: starts backend (http://localhost:3001) and frontend (http://localhost:8000) together
npm.cmd run dev
```

### Backend Development
```powershell
# Navigate to backend directory
cd backend

# Install dependencies
npm.cmd install

# Run automated tests
npm.cmd test

# Start the API server (runs on http://localhost:3001, connects to MongoDB)
npm.cmd start
```

### Frontend Development
```powershell
# Navigate to frontend directory
cd frontend

# Install dependencies
npm.cmd install

# Start Vite React dev server (runs on http://localhost:8000 with API proxy)
npm.cmd run dev

# Build production bundle
npm.cmd run build
```

### Environment Configuration (`backend/.env`)
```env
PORT=3001
NODE_ENV=development
JWT_SECRET=your-secure-random-secret
FRONTEND_ORIGIN=http://localhost:8000

# MongoDB settings
MONGODB_URI=mongodb://127.0.0.1:27017/satyalancana
MONGODB_DB_NAME=satyalancana
```

---

## 5. Coding Standards & Agent Constraints

When modifying code or creating new features, agents must adhere to the following rules:

### 1. Database & Persistence (MongoDB)
- Use the official MongoDB driver collection methods (`findOne`, `updateOne`, `find`, `insertOne`, `deleteOne`, `deleteMany`).
- Always maintain indexes on:
  - `users.nip` (unique) and `users.id` (unique)
  - `submissions.owner_user_id` (non-unique index; multiple records per pengaju are allowed) and `submissions.updated_at` (descending)
  - `audit_log.created_at` (descending)
- The pengaju `GET|PUT /api/submissions/me` flow should operate on the latest submission for the current user, while older records remain stored for history and admin review.
- Autosaves and uploads update one private draft per pengaju; only `status === 'submitted'` records are returned to admins. Final submission promotes the current draft, and later edits start a new private draft.
- Admins must not be able to view draft records or draft attachments; validate this behavior in the in-memory API tests.
- Admin CRUD endpoints for submissions must require the `admin` role and operate only on finalized submissions; writes and deletes must emit audit events.
- Preserve in-memory test compatibility (`createInMemoryMongo`) so tests pass without external dependencies in CI.
- Keep attachment metadata under `submissions.attachments`; do not store binary file contents in MongoDB.
- Startup migration must tolerate legacy unique indexes on `submissions.owner_user_id` and safely remove/replace them with a non-unique index when necessary.

### 2. Backend Constraints & Security
- **Server-Side Validation**: Never rely solely on frontend validation.
  - Field whitelist is strictly enforced via `FIELD_NAMES` in `backend/server.js`.
  - Strict submission validation is applied via `REQUIRED_FIELDS` when `status === 'submitted'`.
  - `f_nip` must be exactly 18 numeric digits.
  - Dates (`f_tgllahir`, `f_pangkat_tmt`, etc.) must follow `YYYY-MM-DD`.
  - Maximum field string length is constrained (`MAX_TEXT_LENGTH = 1000`).
- **Role-Based Access Control (RBAC)**:
  - Two roles: `'pengaju'` and `'admin'`.
  - Admin endpoints (e.g. `GET /api/submissions`, `POST /api/audit/export`) must be protected by `requireRole('admin')`.
  - Pengaju endpoints (e.g. `POST /api/documents/drh`, `GET|PUT|DELETE /api/submissions/me`) operate strictly on the caller's session `owner_user_id`.
  - `POST /api/submissions/me/files/:field` is Pengaju-only; `GET /api/submissions/:submissionId/files/:field` is restricted to Admin or the owning Pengaju.
- **File Upload Security**:
  - Accept only `application/pdf`, `image/jpeg`, and `image/png`.
  - Enforce a maximum upload size of 10 MB and validate attachment field names against `ATTACHMENT_FIELDS`.
  - Use generated storage names and `path.basename()` when resolving files; never trust the original filename as a filesystem path.
- **Audit Logging**: Any state change (login, logout, read, write, delete, export, doc generation) must invoke `audit(userId, action, resource, metadata)` to insert into `audit_log`.

### 3. Code Style & Indonesian Domain Terminology
- Preserve Indonesian civil service nomenclature throughout the codebase (e.g., `NIP`, `TMT`, `SK CPNS`, `SK Pangkat`, `SK Jabatan`, `Keppres`, `Golongan/Ruang`, `Satuan Kerja / Satker`, `Satyalancana Karya Satya`, `Daftar Riwayat Hidup / DRH`).
- Preserve existing comments and docstrings unless explicitly refactoring them.

---

## 6. Verification Checklist

Before completing any task, ensure the following checklist is satisfied:
- [ ] Backend tests pass: Execute `npm.cmd test` in `backend/` and confirm all suites pass.
- [ ] Frontend build succeeds: Execute `npm.cmd run build` in `frontend/` without errors.
- [ ] Code syntax and linting: Ensure no runtime or syntax errors in modified JavaScript files.
- [ ] Security review: Ensure sensitive keys or secrets are never committed into git.
- [ ] CI compatibility: Confirm changes do not break `.github/workflows/ci.yml`.
- [ ] Update AGENTS.md: Always record code, architecture, and UI changes in `AGENTS.md` (Section 7 Changelog, plus Section 2 when files are added/removed) immediately after making changes.

---

## 7. Changelog

> Format: **Major versions** (v1.0 → v2.0) = breaking changes or new major features.
> **Minor versions** (v1.1 → v1.2) = additive changes, fixes, or improvements.
> Catat setiap perubahan fitur atau perbaikan di changelog ini; gunakan versi minor untuk perubahan non-breaking dan versi major untuk perubahan breaking.

---

### v1.0 — 2026-09-23 · Initial System Release
> Rilis awal sistem Portal Usul Satyalancana Karya Satya 2026.

- Pengaju submission flow: autosave draft, validasi sisi-server, submit ke admin.
- Generate dokumen DRH `.docx` via `POST /api/documents/drh`.
- Admin dashboard dengan polling 5 detik via `GET /api/submissions`.
- Autentikasi JWT (8 jam) dengan HTTP-only cookie `satyalancana_session`.
- MongoDB collections: `users`, `submissions`, `audit_log` dengan indexing otomatis.
- RBAC dua peran: `pengaju` dan `admin`; isolasi endpoint ketat.
- Rate limiting: 10 req/15 mnt (login), 120 req/15 mnt (mutasi).
- CI via GitHub Actions (Node 22) + test suite native Node dengan in-memory Mongo.

---

### v1.1 — 2026-09-23 · Admin DB & Attachment Flow
> Penyempurnaan alur unggah berkas dan persistensi admin.

- Admin dashboard membaca submission dari MongoDB (`GET /api/submissions`), polling setiap 5 detik.
- Inisialisasi collections MongoDB saat startup: `users`, `submissions`, `audit_log`.
- Normalisasi tipe usulan dari `f_jenis`, `f_jenis_usulan`, atau `jenis_usulan`.
- Detail submission admin menggunakan seksi terstruktur (data pegawai, pangkat, lampiran, rekam jejak).
- Upload berkas kini multipart binary — bukan nilai filename JSON.
- File tersimpan di `backend/uploads/`; rekod lama yang hanya berisi nama file harus diunggah ulang.
- Akses file admin diautentikasi melalui endpoint submission; tidak ada direktori upload publik.
- Index `submissions.owner_user_id` dibuat non-unique agar satu pengaju dapat menyimpan lebih dari satu submission.
- `GET /api/submissions/me` mengembalikan submission terbaru; riwayat lama tetap tersedia untuk admin.

```powershell
cd backend && npm.cmd test
cd ..\frontend && npm.cmd run build
```

---

### v1.2 — 2026-09-26 · Mobile Layout Optimisation (Pengaju Pages)
> Optimasi tampilan mobile (< 720 px) tanpa mengubah logika formulir, validasi, atau autosave.

- **Navigasi**: Pill "Ganti peran" disembunyikan di mobile; baris "Ganti peran" diinjeksi ke dalam hamburger dropdown via `mobile.js`.
- **Tab bar**: Dipaksa `flex-wrap:nowrap` sehingga tab selalu baris tunggal dengan scroll horizontal tersembunyi.
- **Form cards**: Kartu pertama default terbuka, kartu berikutnya default collapsed saat lebar ≤ 719 px; state disesuaikan ulang saat resize.
- **Sticky action bar**: `.form-actions` tetap sticky di bagian bawah viewport; `padding-bottom` tambahan pada `#formulir .container` mencegah kartu terakhir tertutup bar.
- **Touch targets**: Input/select/textarea → `font-size:16px` (mencegah zoom iOS) + `min-height:44px`; semua `.btn` → `min-height:44px`.
- **Grid satu kolom**: `.req-grid`, `.doc-grid`, `.letter-grid`, `.portal-grid`, `.form-card-body`, `.two-col` dipaksa `1fr` di bawah breakpoint.
- **File baru**: `mobile.css` dan `mobile.js` (hanya aditif, tidak menyentuh file section yang ada).

```powershell
cd frontend && npm.cmd run build
```

---

### v1.3 — 2026-09-28 · Responsive React Portal
> Penyempurnaan tampilan portal React agar nyaman digunakan melalui desktop maupun perangkat mobile.

- **Navigasi mobile**: Navbar React menampilkan tombol menu pada lebar ≤ 819 px; menu berisi tautan bagian portal dan aksi "Ganti peran".
- **Layout mobile**: Hero, kisi konten, dan form beralih ke satu kolom pada lebar ≤ 768 px.
- **Kontrol sentuh**: Tab dapat digulir horizontal, kontrol formulir memiliki target sentuh minimum 44 px, dan ukuran teks input 16 px mencegah zoom otomatis iOS.
- **Modal dan aksi formulir**: Modal menyesuaikan tinggi layar mobile dan tombol aksi disusun ulang agar tetap terbaca tanpa menutupi konten.
- **Cakupan**: Perubahan diterapkan pada React SPA melalui `Navbar.jsx` dan `styles/index.css`; halaman HTML lama beserta `mobile.css`-nya tetap terpisah.
- **Verifikasi**: `npm.cmd run build` di direktori `frontend/` berhasil.

---

### v1.4 — 2026-09-28 · Ringkasan Teks Portal Pengaju
> Penyederhanaan teks agar informasi portal lebih ringkas dan mudah dipindai.

- **Teks utama**: Memadatkan pengantar hero, syarat, dokumen, formulir, pratinjau surat, portal integrasi, dan pengiriman.
- **Persyaratan dipertahankan**: Ketentuan masa kerja, presensi, lampiran Kepolisian, alamat tujuan, dan tahap verifikasi tetap tercantum.
- **Cakupan**: Hanya mengubah teks antarmuka React; logika formulir dan validasi tidak berubah.
- **Verifikasi**: `npm.cmd run build` di direktori `frontend/` berhasil.

---

### v1.5 — 2026-09-28 · Pengiriman Final Usulan
> Draf pengaju disimpan privat dan hanya usulan final yang diterima admin.

- **Draf tunggal**: Autosave dan unggahan memperbarui draf aktif, bukan membuat rekod baru untuk setiap perubahan.
- **Kirim final**: Tombol "Kirim usulan ke admin" memvalidasi dan mengirim seluruh formulir sebagai satu usulan.
- **Visibilitas admin**: Daftar admin dan akses lampiran hanya menampilkan usulan berstatus terkirim; draf tetap dapat dipulihkan oleh pengaju.
- **Cakupan**: Mengubah penyimpanan submission, alur formulir, dan panel admin tanpa mengubah validasi wajib.
- **Verifikasi**: `npm.cmd --prefix backend test` dan `npm.cmd --prefix frontend run build` berhasil.

---

### v1.6 — 2026-09-28 · Admin Dashboard CRUD
> Admin dapat mengelola usulan final dan mengatur pembaruan otomatis daftar.

- **CRUD usulan**: Admin dapat membuat, membaca, mengubah, dan menghapus usulan final beserta lampirannya.
- **Kontrol timer**: Interval pembaruan otomatis dapat diatur, dijeda, dilanjutkan, atau dijalankan manual.
- **Keamanan**: Endpoint CRUD hanya untuk admin; draf tetap privat bagi pengaju dan setiap perubahan admin dicatat di audit log.
- **Cakupan**: Berlaku pada dashboard React dan API backend; timer hanya memengaruhi polling daftar.
- **Verifikasi**: `npm.cmd --prefix backend test` dan `npm.cmd --prefix frontend run build` berhasil.

---

### v1.7 — 2026-09-30 · Lampiran I Lengkap & Output PDF
> Menyamakan subjek tabel Lampiran I dengan seluruh isian formulir, dan mengubah output unduhan dari DOCX ke PDF.

- **Lampiran I (DRH) diperlengkap**: Tabel pratinjau dan ekspor kini mencakup semua subjek formulir — NIP Lama, Tempat Tanggal Lahir (gabungan), Jenis Kelamin, Pendidikan Terakhir, Jurusan, Pangkat, TMT Pangkat/Golongan, Jabatan Terakhir, TMT Jabatan, Unit Kerja/Satker, TMT SK CPNS, Tanda Kehormatan Sebelumnya, Hukuman Disiplin, dan CLTN.
- **Output PDF**: Tombol unduh Lampiran I kini membuka jendela baru dengan HTML berformat A4 dan memicu `window.print()` sehingga pengguna dapat menyimpan langsung sebagai PDF — tanpa dependensi library tambahan.
- **Backend sinkron**: Endpoint `POST /api/documents/drh` (DOCX) diperbarui dengan baris yang sama agar tetap konsisten jika digunakan sebagai fallback.
- **Cakupan**: `SuratSection.jsx` dan `backend/server.js`; tidak ada perubahan logika formulir atau validasi.
- **Verifikasi**: `npm.cmd --prefix frontend run build` berhasil.

---

### v1.14 — 2026-11-10 · Kontrol Formulir Desktop Lebih Ringkas
> Mengurangi tinggi kotak, padding, dan jarak antarbidang pada wizard desktop.

- **Responsif**: Target sentuh pada layar kecil tetap tidak berubah.
- **Cakupan**: `frontend/src/styles/palette.css`.
- **Verifikasi**: `npm.cmd --prefix frontend run build` berhasil.

---

### v1.13 — 2026-11-10 · Penyederhanaan Hitung Mundur
> Menghapus kontrol jeda/lanjutkan yang hanya menghentikan tampilan timer lokal.

- **Cakupan**: `frontend/src/pages/pengaju/HeroCountdown.jsx`, `frontend/src/styles/index.css`.
- **Verifikasi**: `npm.cmd --prefix frontend run build` berhasil.

---

### v1.8 — 2026-10-12 · Countdown Terkonfigurasi & Perbaikan Modal
> Menjadikan batas waktu hero dapat dikonfigurasi admin dan memperbaiki UX modal Lampiran.

- **Deadline terkonfigurasi**: Hero menghitung mundur dari `GET /api/config/deadline`; admin mengatur via `PUT /api/config/deadline` (audited, admin-only). Koleksi baru `app_config` di-seed default `2026-01-05T23:59:59+07:00`.
- **Panel admin**: `AdminDashboard.jsx` menampilkan deadline saat ini, input `datetime-local`, tombol simpan dengan feedback, dan handling error.
- **Perbaikan modal**: `modal-overlay` `z-index:1000` + `backdrop-filter: blur(8px)` dan `modal-box` `z-index:1001` agar pratinjau Lampiran selalu di depan dengan latar belakang blur; tombol Tutup/Cetak dapat diklik.
- **API client**: `api.getDeadline()` dan `api.setDeadline(deadline)` di `frontend/src/api/client.js`; `HeroCountdown.jsx` fallback ke tanggal hardcoded jika API gagal.
- **Cakupan**: `backend/server.js`, `frontend/src/pages/pengaju/HeroCountdown.jsx`, `frontend/src/pages/AdminDashboard.jsx`, `frontend/src/api/client.js`, `frontend/src/styles/index.css`.
- **Verifikasi**: `npm.cmd --prefix backend test` dan `npm.cmd --prefix frontend run build` berhasil.

---

### v1.9 — 2026-11-03 · Aksesibilitas Form & Perbaikan Teks Upload
> Perbaikan aksesibilitas seluruh formulir (Web Interface Guidelines) dan penyederhanaan teks tombol unggah.

- **Form accessibility**: 24 kontrol formulir di `Login.jsx`, `AdminDashboard.jsx`, `FormWizard.jsx` kini memiliki atribut `name` dan `autocomplete` yang tepat; status autosave dengan `aria-live="polite"`; checkbox pilih-semua di tabel admin dengan `aria-label`.
- **Modal dialog**: Menambahkan `aria-labelledby` pada `Modal.jsx` agar dialog memiliki aksesibilitas nama.
- **File upload**: Area unggah file (FormFields.jsx) mendukung tombol Space keyboard selain Enter.
- **Teks upload**: Placeholder "Unggah Disini" disederhanakan menjadi "Unggah" di seluruh zona unggah `FormWizard.jsx`.
- **Cakupan**: `frontend/src/pages/Login.jsx`, `frontend/src/pages/AdminDashboard.jsx`, `frontend/src/components/FormWizard.jsx`, `frontend/src/components/FormFields.jsx`, `frontend/src/components/Modal.jsx`.

---

### v1.10 — 2026-11-09 · Keseimbangan Warna 60:30:10
> Menata ulang warna antarmuka dengan putih sebagai dasar, navy sebagai struktur, dan emas sebagai aksen.

- **Rasio warna**: Putih untuk sekitar 60% permukaan, navy/palet merek untuk 30% struktur, emas untuk 10% aksen.
- **Latar**: Latar utama dan latar login kini putih; permukaan sekunder memakai tint biru-abu yang sangat ringan.
- **Konsistensi**: Token warna portal React dan halaman login statis diselaraskan; warna status tetap memakai makna semantiknya.
- **Cakupan**: `frontend/src/styles/index.css`, `frontend/src/styles/palette.css`, `frontend/src/shared/base.css`, `frontend/src/login/login.css`.
- **Verifikasi**: `npm.cmd --prefix frontend run build` berhasil.

---

### v1.11 — 2026-11-09 · Aksesibilitas & Keterbacaan Portal Pengaju
> Memperbaiki navigasi keyboard, umpan balik validasi, dialog, dan kontras warna pada portal pengaju.

- **Formulir**: Label kontrol, fokus ke kesalahan pertama, pesan kesalahan inline, dan radio jenis kelamin yang dapat dijangkau keyboard.
- **Navigasi**: Tab persyaratan mendukung tombol panah/Home/End; langkah wizard tetap bernama pada layar kecil.
- **Dialog & timer**: Dialog modal memakai elemen dialog native; hitung mundur dapat dijeda dan dilanjutkan.
- **Warna & tipografi**: Menaikkan kontras teks sekunder dan batas kontrol; melembutkan callout dan memakai Plus Jakarta Sans sebagai sans utama portal.
- **Cakupan**: `frontend/index.html`, `frontend/src/components/FormWizard.jsx`, `frontend/src/components/Modal.jsx`, `frontend/src/pages/pengaju/SyaratSection.jsx`, `frontend/src/pages/pengaju/HeroCountdown.jsx`, `frontend/src/pages/pengaju/SuratSection.jsx`, `frontend/src/styles/index.css`, `frontend/src/styles/palette.css`.
- **Verifikasi**: `npm.cmd --prefix frontend run build` berhasil.

---

### v1.12 — 2026-11-10 · Pratinjau Bagian Layar Penuh
> Menampilkan setiap bagian portal pengaju setinggi area layar dan menghubungkannya dengan navigasi gulir yang halus.

- **Tata letak**: Bagian landing portal mengisi tinggi layar yang tersedia setelah navigasi; konten panjang tetap dapat digulir.
- **Transisi**: Memakai scroll snap proximity dan animasi masuk bagian yang sudah ada; scroll snap dimatikan untuk preferensi reduced motion.
- **Cakupan**: `frontend/src/pages/PengajuPortal.jsx`, `frontend/src/styles/index.css`.
- **Verifikasi**: `npm.cmd --prefix frontend run build` berhasil.

---

### v1.13 — 2026-11-10 · Formulir Ringkas Setinggi Layar
> Memaksimalkan ruang formulir desktop tanpa menambahkan area gulir di dalam wizard.

- **Tata letak**: Memperluas lebar formulir, menyusun bidang menjadi tiga kolom pada layar desktop, dan memperkecil indikator langkah.
- **Konten**: Seluruh bidang dan aksi tetap berada dalam alur dokumen tanpa scrollbar di dalam wizard.
- **Responsif**: Pada layar kecil formulir tetap mengalir alami agar kontrol dan teks mudah dibaca.
- **Cakupan**: `frontend/src/pages/PengajuPortal.jsx`, `frontend/src/styles/index.css`, `frontend/src/styles/palette.css`.
- **Verifikasi**: `npm.cmd --prefix frontend run build` berhasil.

---

### v1.15 — 2026-11-10 · Arah Visual Dossier Usulan
> Memperjelas hierarki visual portal pengaju dengan metafora dossier resmi tanpa mengubah alur pengajuan.

- **Art direction**: Menambahkan `DESIGN.md` dengan konsep, palet, tipografi, ritme, dan peta komposisi tiap bagian.
- **Hero**: Mengubah bidang awal menjadi komposisi editorial putih dan navy dengan tenggat yang lebih mudah dipindai.
- **Dokumen**: Menata empat lampiran sebagai indeks bernomor dengan aturan halus, bukan empat kartu identik.
- **Tipografi**: Menggunakan Newsreader untuk judul dan IBM Plex Sans untuk UI.
- **Aksesibilitas**: Menambahkan tautan lewati ke konten utama dan mempertahankan reduced motion.
- **Transisi**: Panel menggeser tipis ke posisi baca, dan tetap terlihat jika JavaScript atau motion dimatikan.
- **Cakupan**: `DESIGN.md`, `AGENTS.md`, `frontend/index.html`, `frontend/src/pages/PengajuPortal.jsx`, `frontend/src/pages/pengaju/SuratSection.jsx`, `frontend/src/styles/index.css`, `frontend/src/styles/palette.css`, serta halaman login dan halaman statis terkait.
- **Verifikasi**: `npm.cmd --prefix frontend run build`.

---

### v1.16 — 2026-11-10 · Penyelarasan Halaman Pengaju Statis
> Menerapkan sistem visual dossier dan panduan UI/UX Pro Max pada halaman pengaju statis.

- **Visual**: Menyelaraskan palet putih, navy, emas, tipografi, kontras, dan hierarki lampiran.
- **Interaksi**: Menambah state aksesibel untuk tab, menu mobile, panel formulir, dan dialog pratinjau.
- **Status draf**: Tidak lagi memberi kesan usulan terkirim jika penyimpanan bersama tidak tersedia.
- **Responsif**: Merapikan kontrol sentuh dan panel formulir ringkas untuk layar kecil.
- **Cakupan**: `DESIGN.md` dan `frontend/src/pengaju/`.
- **Verifikasi**: `npm.cmd --prefix frontend run build`.

---

### v1.17 — 2026-11-10 · Formulir Menyatu dengan Halaman
> Menghapus tampilan formulir mengambang agar wizard mengikuti alur halaman.

- **Tata letak**: Menghapus bayangan, bingkai, latar kartu, dan overlap formulir.
- **Cakupan**: `frontend/src/styles/palette.css`.
- **Verifikasi**: `npm.cmd --prefix frontend run build`.

---

### v1.18 — 2026-11-10 · Judul Dokumen Tanpa Nomor
> Menyederhanakan kartu dokumen dengan menampilkan nama dokumen saja.

- **Tampilan**: Menghapus nomor urut dan label Lampiran I–IV dari panduan dokumen.
- **Cakupan**: `frontend/src/pages/pengaju/DokumenGuide.jsx`, stylesheet portal, dan halaman statis pengaju.
- **Verifikasi**: `npm.cmd --prefix frontend run build`.

---

### v1.19 — 2026-11-10 · Kartu Dokumen Sejajar
> Menyusun empat jenis dokumen sejajar pada layar desktop.

- **Tata letak**: Empat kolom pada desktop lebar, dua kolom pada tablet, dan satu kolom pada ponsel.
- **Cakupan**: `frontend/src/styles/index.css`.
- **Verifikasi**: `npm.cmd --prefix frontend run build`.

---

### v1.20 — 2026-11-10 · Kartu Dokumen Lebih Rapat
> Mengurangi ruang kosong di dalam kartu panduan dokumen.

- **Tata letak**: Menghapus tinggi minimum kartu dan peregangan deskripsi yang menjauhkan tombol.
- **Cakupan**: `frontend/src/styles/index.css`.
- **Verifikasi**: `npm.cmd --prefix frontend run build`.

---

### v1.21 — 2026-11-10 · Palet Warna Logo ATR/BPN
> Menyelaraskan palet portal dengan warna logo sambil mempertahankan bidang putih sebagai permukaan utama.

- **Warna utama**: Menggunakan navy `#081A4C` dan emas `#FDC115` dari logo.
- **Aksen status**: Memetakan hijau, karat, dan biru logo ke indikator status dan fokus; teks memakai langkah gelap untuk keterbacaan.
- **Token**: Alias palet wizard merujuk ke token bersama agar halaman React dan statis tetap selaras.
- **Cakupan**: `DESIGN.md`, `frontend/src/styles/`, `frontend/src/shared/base.css`, `frontend/src/components/FormWizard.jsx`, dan stylesheet pengaju.
- **Verifikasi**: `npm.cmd --prefix frontend run build` dan pengukuran kontras pasangan token utama.

---

### v1.22 — 2026-11-10 · Hero Navy ATR/BPN
> Menggunakan navy logo pada bidang hero dengan teks putih dan aksen emas.

- **Hero**: Mengubah latar hero menjadi navy dan kartu tenggat menjadi putih agar tetap mudah dibaca.
- **Dokumentasi desain**: Memperbarui screenshot konsep.
- **Cakupan**: `frontend/src/styles/index.css`, `DESIGN.md`, `AGENTS.md`.
- **Verifikasi**: `npm.cmd --prefix frontend run build`.

---

### v1.23 — 2026-11-11 · Panduan Kelayakan Pengaju
> Melengkapi panduan persyaratan penghargaan berdasarkan surat usulan 2026.

- **Syarat umum**: Menambahkan ketentuan kewarganegaraan, integritas, kesetiaan, dan riwayat pidana.
- **Masa kerja dan disiplin**: Menjelaskan urutan tingkat penghargaan, periode hitung, aturan hukuman disiplin, CLTN, audit, dan tugas belajar.
- **Presensi**: Menambahkan ambang penilaian prestasi kerja minimal Baik.
- **Akurasi**: Menyamakan penjelasan CLTN dan tugas belajar dengan ketentuan surat 2026.
- **Cakupan**: `frontend/src/pages/pengaju/SyaratSection.jsx`, `frontend/src/pengaju/index.html`.
- **Verifikasi**: `npm.cmd --prefix frontend run build`.

---

### v1.24 — 2026-11-11 · Penyelarasan Tipografi & Gerak
> Menata skala tipografi portal dan menyempurnakan preferensi gerak serta transparansi.

- **Tipografi**: Menambahkan token ukuran teks, memperbaiki leading judul, tracking sesuai ukuran, optical sizing, dan pembungkusan paragraf.
- **Keterbacaan**: Menaikkan teks ringkas dan tabel pratinjau DRH agar lebih mudah dibaca.
- **Gerak**: Membatasi properti transisi, menyamakan umpan balik tekan tombol, dan memberi latar solid saat pengguna mengurangi transparansi.
- **Aksesibilitas**: Menghormati reduced motion di halaman statis maupun React.
- **Cakupan**: `frontend/src/styles/index.css`, `frontend/src/styles/palette.css`, `frontend/src/shared/base.css`.
- **Verifikasi**: `npm.cmd --prefix frontend run build`.

---

### v1.25 — 2026-11-11 · Awal Pengisian Formulir
> Menyatukan ajakan pengisian dokumen dan memberi pengantar sebelum wizard dimulai.

- **Panduan dokumen**: Judul satu baris pada layar lebar dan satu tombol menuju formulir yang sama.
- **Formulir**: Menambahkan judul dan pengantar tentang pengisian bertahap serta penyimpanan draf.
- **Cakupan**: `frontend/src/pages/pengaju/DokumenGuide.jsx`, `frontend/src/pages/PengajuPortal.jsx`, stylesheet portal, dan halaman statis pengaju.
- **Verifikasi**: `npm.cmd --prefix frontend run build`.

---

### v1.26 — 2026-11-11 · Pengantar Form Tanpa Judul
> Menghapus judul pengantar agar formulir langsung lebih dekat ke area pengisian.

- **Tampilan**: Mempertahankan petunjuk urutan langkah dan penyimpanan draf tanpa heading tambahan.
- **Cakupan**: React dan halaman statis pengaju.
- **Verifikasi**: `npm.cmd --prefix frontend run build`.

---

### v1.27 — 2026-11-11 · Keppres Sebelumnya Dilegalisasi
> Meminta salinan Keppres yang dilegalisasi bila pengaju mencatat tanda kehormatan sebelumnya.

- **Formulir pengaju**: Menampilkan unggahan PDF/JPG/PNG dan data Keppres sebelumnya pada langkah Rekam Jejak jika piagam dinyatakan hilang; salinan legalisasi wajib saat pengiriman final.
- **Penyimpanan dan admin**: Menyimpan metadata lampiran, memvalidasi berkas pada API, dan menampilkan unggahan bersyarat pada formulir admin.
- **Cakupan**: `frontend/src/components/FormWizard.jsx`, `frontend/src/pages/AdminDashboard.jsx`, `backend/server.js`.
- **Verifikasi**: `npm.cmd --prefix frontend run build`.

---

### v1.28 — 2026-11-11 · Sinkronisasi Tenggat Hitung Mundur
> Menampilkan tenggat yang dikelola admin secara konsisten pada hitung mundur.

- **Tanggal admin**: Mengonversi waktu ISO API ke format `datetime-local` zona waktu browser agar nilai tidak bergeser saat diedit.
- **Hitung mundur**: Halaman Pengaju statis mengambil tenggat dari API dan menampilkan tanggal sesuai zona waktu Jakarta; React juga memformat tanggal pada zona waktu yang sama.
- **Cakupan**: `frontend/src/pages/AdminDashboard.jsx`, `frontend/src/pages/pengaju/HeroCountdown.jsx`, `frontend/src/pengaju/hero/hero.js`, `frontend/src/pengaju/index.html`.
- **Verifikasi**: `npm.cmd --prefix frontend run build`.

---

### v1.29 — 2026-11-11 · Label Tingkat Masa Kerja
> Memperjelas satuan tahun dan tingkat Satyalancana pada kartu syarat umum.

- **Kartu masa kerja**: Memperbesar label “tahun” dan menambahkan penanda X, XX, serta XXX untuk kategori 10, 20, dan 30 tahun.
- **Cakupan**: Tampilan React dan halaman Pengaju statis.
- **Verifikasi**: `npm.cmd --prefix frontend run build`.

---

### v1.30 — 2026-11-18 · 30 Data Contoh Pengaju
> Menyediakan dataset lokal untuk mencoba daftar dan detail usulan di panel admin.

- **Dataset contoh**: Menambahkan 30 usulan terkirim dengan NIP unik, seluruh data wajib, dan PDF simulasi untuk empat lampiran wajib.
- **Penanda**: Baris contoh diberi label “Data contoh” agar tidak tertukar dengan pengajuan asli.
- **Lingkungan**: Dataset dibuat otomatis saat backend terkoneksi ke MongoDB di luar production, satu kali, tanpa menghapus data tersimpan.
- **Cakupan**: `backend/server.js`, `frontend/src/pages/AdminDashboard.jsx`, `frontend/src/styles/index.css`.
- **Verifikasi**: `npm.cmd --prefix frontend run build` dan pemeriksaan sintaks backend.

---

### v1.31 — 2026-11-18 · Status Review Usulan
> Memisahkan status alur review dari status penyimpanan final usulan.

- **Status**: Menambahkan Terkirim, Pending, dan Ditolak; alasan wajib disimpan saat usulan ditolak.
- **Panel admin**: Menampilkan hitungan, filter, kontrol perubahan status, catatan review, dan status pada ekspor CSV.
- **Pengaju**: Menampilkan status review terbaru dan catatan penolakan, diperbarui otomatis saat halaman terbuka.
- **Data contoh**: Membagi 30 usulan contoh menjadi 10 Terkirim, 10 Pending, dan 10 Ditolak lewat migrasi satu kali.
- **Audit**: Mencatat perubahan status review beserta catatannya.
- **Cakupan**: `backend/server.js`, `frontend/src/api/client.js`, `frontend/src/pages/AdminDashboard.jsx`, `frontend/src/components/FormWizard.jsx`, `frontend/src/styles/index.css`.
- **Verifikasi**: Build frontend dan pemeriksaan sintaks backend.

---

### v1.32 — 2026-11-18 · Login Demo per Pengaju & Status per Surat
> Menyediakan akses demo bernama dan memperlihatkan status review setiap surat milik akun pengaju.

- **Login demo**: Menambahkan akun Aisyah Putri (Terkirim), Budi Santoso (Pending), dan Citra Lestari (Ditolak).
- **Usulan berulang**: Akun Budi memiliki dua surat terpisah, masing-masing dengan status Pending dan Ditolak.
- **Status di formulir**: Daftar surat terkirim menampilkan nama, NIP, jenis usulan, status, dan catatan review; pembaruan terlihat otomatis.
- **Riwayat aman**: Tombol mulai usulan baru membuat draf baru dan mempertahankan surat terkirim sebelumnya beserta statusnya.
- **Akses**: Endpoint daftar surat hanya mengembalikan usulan milik akun pengaju yang sedang login; akun bernama hanya dapat dipilih pada backend development.
- **Cakupan**: `backend/server.js`, `frontend/src/api/client.js`, `frontend/src/pages/Login.jsx`, `frontend/src/pages/PengajuPortal.jsx`, `frontend/src/components/FormWizard.jsx`, `frontend/src/styles/index.css`.
- **Verifikasi**: Build frontend dan pemeriksaan sintaks backend.

---

### v1.33 — 2026-11-18 · Tombol Mulai Ulang Pengajuan
> Memperjelas aksi untuk mengosongkan formulir dan memulai surat baru.

- **Tombol**: Menampilkan aksi berlabel “Kosongkan & mulai ulang” pada formulir dan “Kosongkan formulir & mulai usulan baru” pada layar status terkirim.
- **Riwayat**: Konfirmasi menjelaskan bahwa surat yang sudah dikirim dan statusnya tetap tersimpan.
- **Cakupan**: `frontend/src/components/FormWizard.jsx`.
- **Verifikasi**: `npm.cmd --prefix frontend run build`.

---

### v1.34 — 2026-11-18 · Penyempurnaan Alur Tugas Portal
> Mengurangi hambatan saat memilih berkas dan menangani kegagalan pengajuan.

- **Unggah berkas**: Menggunakan tombol native untuk pemilih berkas, dengan hint format yang terhubung dan fokus keyboard yang terlihat.
- **Pengiriman Pengaju**: Kegagalan unggah, kirim, atau mulai ulang tampil sebagai pesan di formulir dan diumumkan ke pembaca layar.
- **Panel Admin**: Menjadikan Tambah usulan satu-satunya aksi utama di toolbar; Generate Lampiran II menjadi aksi sekunder.
- **Cakupan**: `frontend/src/components/FormFields.jsx`, `frontend/src/components/FormWizard.jsx`, `frontend/src/pages/AdminDashboard.jsx`, `frontend/src/styles/index.css`.
- **Verifikasi**: `npm.cmd --prefix frontend run build`.

---

### v1.35 — 2026-11-19 · Navigasi Portal Lebih Rapi
> Menata urutan navigasi dan memastikan menu tetap mudah digunakan pada layar sedang hingga kecil.

- **Navigasi desktop**: Mengelompokkan identitas portal, tautan bagian, dan aksi pada satu baris dengan target interaksi yang lebih nyaman.
- **Navigasi responsif**: Beralih ke menu dua kolom sebelum tautan desktop terlalu rapat; aksi ganti peran tersedia di menu.
- **Aksesibilitas**: Menambahkan fokus keyboard yang terlihat dan menutup menu dengan Escape sambil mengembalikan fokus ke tombol menu.
- **Cakupan**: Navbar React serta halaman Pengaju statis dan stylesheet terkait.
- **Verifikasi**: `npm.cmd --prefix frontend run build`.

---

### v1.36 — 2026-11-19 · Penyempurnaan Pengalaman Pengaju
> Memperkuat pemulihan draf, umpan balik aksesibel, keterbacaan, dan fokus keyboard.

- **Draf**: Nilai yang mulai diedit pengaju dipertahankan saat data server atau unggahan selesai dimuat.
- **Aksesibilitas**: Kemajuan formulir memiliki nilai progres yang dapat dibaca; pesan status dan kesalahan memakai live region stabil; fokus keyboard lebih jelas dengan warna yang kontras.
- **Tipografi dan gerak**: Teks isi mengikuti skala 17 px pada DESIGN.md; transisi antarbagian menjadi lebih singkat dan ringan.
- **Cakupan**: `frontend/src/components/FormWizard.jsx`, `frontend/src/components/AnimatedSection.jsx`, `frontend/src/styles/index.css`, `AGENTS.md`.
- **Verifikasi**: Build frontend dan pengujian backend.

---

### v1.37 — 2026-11-19 · Navigasi Aktif & Formulir Keyboard
> Memperjelas lokasi pengguna di portal dan mendukung pengisian formulir dengan keyboard.

- **Navigasi**: Menandai bagian yang sedang dibaca pada tautan desktop dan menu mobile, termasuk lewat atribut `aria-current`.
- **Formulir**: Membungkus wizard dengan elemen form; Enter menjalankan validasi lalu melanjutkan langkah, atau mengirim dari Ringkasan.
- **Gaya**: Mengganti garis hover dekoratif pada navigasi dengan bidang hover terisi sesuai sistem desain.
- **Gulir**: Menghapus snap halaman yang membuat tautan bagian mendarat jauh dari tujuan; tinggi panel dan animasi masuk tetap dipakai.
- **Tata letak**: Mencegah judul Syarat melampaui kolomnya dan mengecilkan judul pratinjau agar pas di kolom pilihan.
- **Cakupan**: `frontend/src/components/Navbar.jsx`, `frontend/src/components/FormWizard.jsx`, `frontend/src/styles/index.css`, `DESIGN.md`.
- **Verifikasi**: `npm.cmd --prefix frontend run build`.

---

### v1.38 — 2026-11-19 · Pengantar dan Langkah Form Menyatu
> Merapikan area awal formulir agar pengantar langsung terhubung dengan navigasi langkah.

- **Tata letak**: Memindahkan judul dan pengantar ke dalam form, menghapus kartu terpisah, serta merapatkan jarak ke tab langkah.
- **Aksesibilitas**: Menamai form dari judul yang terlihat.
- **Cakupan**: `frontend/src/pages/PengajuPortal.jsx`, `frontend/src/components/FormWizard.jsx`, `frontend/src/styles/index.css`, `frontend/src/styles/palette.css`, `DESIGN.md`.
- **Verifikasi**: Build frontend dan pemeriksaan spacing pada lebar ponsel, desktop 1440px, dan desktop 1728px.

---

### v1.39 — 2026-11-19 · Tombol Form Lebih Ringkas
> Memakai ikon untuk aksi sekunder sambil mempertahankan label pada tindakan utama dan berisiko.

- **Tombol**: Simpan draf dan pratinjau penuh menjadi tombol ikon 44px pada desktop dan ponsel; Sebelumnya menjadi ikon saja pada ponsel.
- **Kejelasan**: Reset, Selanjutnya, dan Kirim usulan tetap berlabel teks; tombol ikon memiliki nama aksesibel dan tooltip.
- **Cakupan**: `frontend/src/components/FormWizard.jsx`, `frontend/src/styles/palette.css`, `DESIGN.md`.
- **Verifikasi**: Build frontend dan pemeriksaan target tombol desktop serta ponsel.

---

### v1.40 — 2026-11-19 · Tata Letak Aksi Formulir Mobile
> Menata ulang tombol formulir agar urutan aksi mudah dipindai dan disentuh di ponsel.

- **Utilitas**: Tombol kembali, simpan draf, dan pratinjau berada dalam satu baris.
- **Hierarki**: Tombol lanjut/kirim memakai baris utama lebar penuh; reset dipisah pada baris sendiri; status draf berada terakhir.
- **Aksesibilitas**: Target sentuh minimum 44px dipertahankan.
- **Cakupan**: `frontend/src/components/FormWizard.jsx`, `frontend/src/styles/palette.css`, `DESIGN.md`.
- **Verifikasi**: Build frontend dan pemeriksaan layout mobile.

---

### v1.41 — 2026-11-19 · Panel Admin Lebih Mudah Diakses
> Memperjelas kontrol daftar dan menaikkan target sentuh pada layar kecil.

- **Daftar**: Pencarian memiliki nama aksesibel; tombol Detail mengumumkan status buka/tutup; status muat, kosong, dan gagal diumumkan dengan peran yang sesuai.
- **Mobile**: Kontrol toolbar, tenggat, dan aksi baris memiliki target minimal 44px.
- **Cakupan**: `frontend/src/pages/AdminDashboard.jsx`, `frontend/src/styles/index.css`.
- **Verifikasi**: Build frontend dan pemeriksaan ukuran target ponsel.

---

### v1.42 — 2026-11-22 · Implementasi UI SKY-(v0) pada Formulir, Pratinjau Surat, dan Pengiriman
> Menerapkan tata letak dan interaksi SKY-(v0) pada bagian `#formulir`, `#surat`, dan `#kontak` tanpa mengubah backend, autentikasi, klien API, maupun panel Admin.

- **Formulir & Status Surat (`#formulir`)**: Membungkus formulir dalam band navy `#081A4C` dengan working folio putih (`.sky-folio`), strip `SubmissionStatusList` bergaya `.sky-status-strip` (mempertahankan polling 15 detik dan tombol muat ulang), tab langkah horizontal `ScrollableTabList` dengan mask tepi, indikator kemajuan `scaleX`, radio pill, kontrol unggah `SkyUploadField` yang memfokuskan `#upload-btn-*`, bilah aksi sticky frosted (`.sky-folio-actions`) dengan pertukaran ikon `Save → Check` serta tooltip, konfirmasi reset via `<Modal>`, dan perbaikan key radio `type === 'radio' ? (name || id) : (id || name)` di `FormWizard.jsx`.
- **Pratinjau Surat & DRH (`#surat`)**: Menata ulang area pratinjau di atas permukaan kertas `#F2F5F9` dengan toolbar aksi (`Pratinjau penuh` + tombol ekspor PDF/HTML), tab Lampiran I–IV horizontal (`ScrollableTabList`), lembaran surat terpusat `.sky-letter-sheet` (820 px) dengan wrapper tabel gulir responsif, serta dialog pratinjau penuh lewat `<Modal>`, sambil mempertahankan KOP serta format Lampiran I–IV eksisting secara utuh.
- **Struktur Arsip & Verifikasi (`#kontak`)**: Mengubah bagian pengiriman menjadi band gelap `#081A4C` (`.sky-surface-dark`) dengan dua kartu kaca berbatasan halus (struktur folder dinamis berdasarkan `formData` dengan tombol `Salin nama folder` `Copy → Check` dan live region `aria-live="polite"`, serta alamat pengiriman fisik dan digital `kinerja.atrbpn@gmail.com`) dan rel verifikasi berjenjang 3 tahap bernode emas (`01`, `02`, `03`).
- **Aksesibilitas & CSS Terisolasi**: Menambahkan fokus kembali ke pemicu serta ID judul unik di `Modal.jsx`, scroll halus ramah `prefers-reduced-motion` di `scrollToSection.js`, dan seluruh gaya terisolasi di Vanilla CSS `sky-sections.css` tanpa mengubah logika `backend/`, `api/client.js`, `AuthContext.jsx`, maupun `AdminDashboard.jsx`.
- **Cakupan**: `frontend/src/utils/scrollToSection.js`, `frontend/src/components/ScrollableTabList.jsx`, `frontend/src/styles/sky-sections.css`, `frontend/src/main.jsx`, `frontend/src/components/Modal.jsx`, `frontend/src/pages/PengajuPortal.jsx`, `frontend/src/components/FormWizard.jsx`, `frontend/src/pages/pengaju/SuratSection.jsx`, `frontend/src/pages/pengaju/KontakAlur.jsx`.
- **Verifikasi**: `npm.cmd run build` di `frontend/`, `npm.cmd test` di `backend/` (`11/11` lulus), serta pemeriksaan langsung di browser pada `1440×900`, `390×844`, dan `320×667` (termasuk verifikasi ulang `<select class="sky-select">` satu baris tinggi 44 px tanpa panah terlipat).

---

### v1.43 — 2026-11-22 · Switcher Medali Kontras & Pemeriksa Kelayakan Jenjang
> Memindahkan `#syarat` ke switcher jenjang medali ber-kontras tinggi disertai kalkulator masa kerja efektif `Pemeriksa kelayakan jenjang`.

- **Switcher Medali Kontras (`#syarat`)**: Mengimplementasikan `ScrollableTabList` untuk tingkat `10 Tahun · X` (`Medali Perunggu`, tema `#7A3E12`), `20 Tahun · XX` (`Medali Perak`, tema `#334155`), dan `30 Tahun · XXX` (`Medali Emas`, tema `#FDC115`) lengkap dengan emblem angka Romawi kontras, banner ringkas, serta kartu syarat per jenjang; penulisan kata `Medali` beserta warnanya diringkas sekali per jenjang dan blok duplikat `Syarat umum / aturan khusus` dihapus dari `#syarat`.
- **Pemeriksa Kelayakan Jenjang (`#pemeriksa-kelayakan`)**: Menambahkan `frontend/src/utils/eligibility.js` (`evaluateEligibility`, acuan periode `17 Agustus 2026`, pengurangan durasi CLTN, pemeriksaan hukuman disiplin sedang/berat serta SKP minimal Baik) yang terhubung ke formulir kalkulator dan tombol `Terapkan ke formulir (X/XX/XXX)`.
- **Sinkronisasi ke Formulir**: `PengajuPortal.jsx` menyediakan `handleApplyEligibility` untuk menerapkan `f_jenis` dan `f_sk_cpns_tmt` ke state formulir, `localStorage`, serta penyimpanan draf lalu menggulir ke `#formulir`.
- **Cakupan**: `frontend/src/utils/eligibility.js`, `frontend/src/pages/pengaju/SyaratSection.jsx`, `frontend/src/pages/PengajuPortal.jsx`, `frontend/src/styles/sky-sections.css`.
- **Verifikasi**: `npm.cmd run build` di `frontend/` dan `npm.cmd test` di `backend/` (`11/11` lulus), ditambah QA browser pada `1440×900`, `390×844`, dan `320×667` untuk switcher medali dan kalkulator kelayakan sebelum perapian salinan akhir (build & backend test dijalankan kembali sesudah perapian akhir).

---

### v1.44 — 2026-11-23 · Skrip Dev Terpadu Frontend & Backend
> Memperbaiki `package.json` root dan menambahkan skrip Node tanpa dependensi agar frontend dan backend dapat dijalankan dengan satu perintah.

- **Launcher terpadu**: Menambahkan `scripts/dev.mjs` (menggunakan `node:child_process`) untuk menjalankan `backend/server.js` dan Vite (`frontend`) secara paralel dengan awalan log `[backend]` / `[frontend]` serta penghentian bersih saat `SIGINT`/`SIGTERM` atau salah satu proses berhenti.
- **Perintah root**: Memperbaiki `package.json` root dan menambahkan skrip `"dev": "node scripts/dev.mjs"` (`npm.cmd run dev`).
- **Cakupan**: `package.json`, `scripts/dev.mjs`, `AGENTS.md`.
- **Verifikasi**: Validasi JSON & sintaks (`node --check`), uji asap start & shutdown `scripts/dev.mjs`, `npm.cmd --prefix backend test`, dan `npm.cmd --prefix frontend run build`.

---

### v1.45 — 2026-11-23 · Pemisahan Tab Formulir Usulan & Status Surat Terkirim (Opsi 2)
> Memisahkan `Formulir Usulan` dan `Status Surat yang Sudah Dikirim` ke dalam dua tampilan tab terpisah di `#formulir` (`.sky-folio`) tanpa mengubah bagian landing page lainnya.

- **Switcher mode folio (`#formulir`)**: Menambahkan bilah tab aksesibel `.sky-folio-mode-bar` (`role="tablist"` dengan dukungan tombol panah `Left`/`Right`/`Home`/`End`, ikon `FileText` & `Inbox`, lencana jumlah surat tabular, dan titik status untuk berkas `Pending`/`Ditolak`) guna berpindah antara `Formulir Usulan` dan `Status Surat Terkirim`.
- **Formulir lapang & ringkas status satu baris**: `FormWizard` tetap ter-mount di panelnya agar progres langkah, catatan kesalahan, dan autosave draf tidak hilang saat memeriksa status; ringkasan status kompak (`.sky-folio-status-pill`) tampil satu baris di sisi kanan bilah switcher.
- **Panel status & polling terangkat**: Polling 15 detik `api.getMySubmissions()` serta listener `submission:updated` diangkat ke `PengajuPortal` agar jumlah surat dan status verifikasi selalu terkini, dilengkapi state kosong `.sky-status-empty-box` dan tombol kembali ke formulir pada `SubmissionStatusPanel`.
- **Cakupan**: `frontend/src/pages/PengajuPortal.jsx`, `frontend/src/styles/sky-sections.css`, `AGENTS.md`.
- **Verifikasi**: `npm.cmd --prefix frontend run build` dan `npm.cmd --prefix backend test`.

---

### v1.46 — 2026-11-23 · Pembaruan UI Pratinjau Surat Gaya Opsi 2 di Bawah `#formulir`
> Memperbarui seksi `#surat` menggunakan tata letak studio A4 gaya Opsi 2 (tab pill ringkas, indikator `Sinkron Langsung`, panggung `#E6ECF4`, dan bilah aksi bawah) tepat di bawah bagian `#formulir`.

- **Tata letak penuh di bawah formulir**: Menjaga `#formulir` tetap lebar penuh (tanpa split-view berdampingan) dan menempatkan `<SuratSection />` tepat setelah `#formulir` agar ruang formulir dan lembaran surat A4 tetap lega.
- **Studio Pratinjau A4 (`SuratSection.jsx`)**: Menggunakan pembungkus panggung `.sky-a4-workbench-card` (`#E6ECF4`), switcher tab pill (`I · DRH`, `II · Usulan`, `III · BA`, `IV · Kedua`) dengan navigasi keyboard panah, label lampiran aktif serta lencana status `Sinkron Langsung`, lembaran A4 penuh `.sky-letter-sheet`, serta tombol `Pratinjau penuh`, `Cetak / Simpan PDF Lampiran I`, dan `Unduh Versi Cetak (.html)`.
- **Cakupan**: `frontend/src/pages/pengaju/SuratSection.jsx`, `frontend/src/pages/PengajuPortal.jsx`, `frontend/src/styles/sky-sections.css`, `AGENTS.md`.
- **Verifikasi**: `npm.cmd --prefix frontend run build` dan `npm.cmd --prefix backend test`.

---

### v1.47 — 2026-11-23 · Penggabungan Panduan Dokumen & Pratinjau Surat (Switcher Ringkas Opsi 1)
> Menghapus duplikasi antara `#dokumen` (`DokumenGuide.jsx`) dan `#surat` (`SuratSection.jsx`), lalu menyatukannya sebagai satu seksi terpadu tepat di bawah `#formulir` dengan switcher dokumen yang lebih ringkas.

- **Penghapusan seksi duplikat**: Menghapus `<DokumenGuide />` terpisah di atas `#formulir` (`PengajuPortal.jsx`) serta memperbarui urutan navigasi `Navbar.jsx` menjadi `Syarat`, `Formulir`, `Dokumen & Surat`, `Portal integrasi`, dan `Pengiriman`.
- **Switcher ringkas 2 baris (`SuratSection.jsx`)**: Mengubah pemilih Lampiran I–IV di sebelah kiri (`.sky-a4-compact-rail`, `320px` sticky di desktop `960px+` dan grid 2×2 di tablet) menjadi 4 tombol ringkas bernomor `01`–`04` (`Daftar Riwayat Hidup (DRH)`, `Format Usulan & Rekapitulasi`, `Berita Acara Rapat Tim Peneliti`, `Permohonan Penerbitan Kedua`) dengan aksen garis kiri emas saat aktif serta navigasi keyboard panah lengkap (`ArrowUp`/`ArrowDown`/`ArrowLeft`/`ArrowRight`/`Home`/`End`).
- **Panggung A4 terpadu**: Panggung `#E6ECF4` di kanan menempatkan judul lampiran aktif, lencana `Sinkron Langsung`, serta tombol `Pratinjau penuh` dan ekspor PDF/HTML di bilah atas agar langsung terjangkau di atas lembaran kertas A4.
- **Cakupan**: `frontend/src/pages/pengaju/SuratSection.jsx`, `frontend/src/pages/PengajuPortal.jsx`, `frontend/src/components/Navbar.jsx`, `frontend/src/styles/sky-sections.css`, `AGENTS.md`.
- **Verifikasi**: `npm.cmd --prefix frontend run build` dan `npm.cmd --prefix backend test`.

---

### v1.48 — 2026-11-23 · Poles Copywriting (`/better-writing`) & Dossier Pratinjau Surat (`/awwwards`)
> Merapikan konsistensi bahasa antarmuka, pesan kesalahan yang dapat langsung ditindaklanjuti, penanda isian dossier pada pratinjau surat, dan keandalan format tanggal.

- **Copywriting & pesan kesalahan (`FormWizard.jsx`, `PengajuPortal.jsx`, `Navbar.jsx`, `SyaratSection.jsx`, `Footer.jsx`)**: Menyeragamkan sentence case, menyederhanakan istilah (`Berkas` menggantikan `File`, memotong kata `berhasil` dan tanda seru pada pesan status, mengubah CTA modal destruktif menjadi `Kosongkan draf`, dan mengubah tombol loncat `#syarat` menjadi `Hitung masa kerja`), mengganti placeholder instruktif dengan contoh nyata, serta menulis pesan validasi spesifik per kolom cara memperbaikinya.
- **Penanda dossier A4 & pengaman cetak (`SuratSection.jsx`, `DRHPreview.jsx`, `sky-sections.css`)**: Menambahkan komponen `DocFieldValue` (sorotan kertas emas pucat `--sky-gold-wash` untuk data terisi dan teks rust `[Nama kolom]` untuk kolom kosong yang dinormalkan saat cetak), indikator progres langsung `{filledCount}/{totalCount} data terisi` pada bilah pratinjau, menghapus em-dash pada teks antarmuka, dan memperbaiki kasus `month: 'long'` di `HeroCountdown.jsx`.
- **Cakupan**: `frontend/src/components/FormWizard.jsx`, `frontend/src/pages/PengajuPortal.jsx`, `frontend/src/pages/pengaju/SuratSection.jsx`, `frontend/src/components/DRHPreview.jsx`, `frontend/src/pages/pengaju/HeroCountdown.jsx`, `frontend/src/pages/pengaju/SyaratSection.jsx`, `frontend/src/components/Navbar.jsx`, `frontend/src/components/Footer.jsx`, `frontend/src/styles/sky-sections.css`, `AGENTS.md`.
- **Verifikasi**: `npm.cmd --prefix frontend run build` dan `npm.cmd --prefix backend test`.

---

### v1.49 — 2026-11-23 · Perbaikan Temuan QA Browser (Sticky Bar Solid, State Kosong, Sentuh 44px, Favicon)
> Menindaklanjuti temuan inspeksi visual & interaksi browser pada `1440×900`, `390×844`, dan `320×667`.

- **Bilah aksi sticky solid (`sky-sections.css`)**: Mengubah latar `.sky-folio-actions` dari `rgba(242, 245, 249, 0.88)` semi-transparan menjadi `var(--sky-paper)` solid agar label/error kolom formulir di belakangnya tidak tembus saat menggulir.
- **State kosong tanpa tombol ganda (`PengajuPortal.jsx`)**: Menyembunyikan `.sky-status-panel-foot` ketika daftar usulan terkirim kosong karena `.sky-status-empty-box` sudah menyediakan tombol utama `Buka formulir usulan`.
- **Target sentuh & aset (`index.css`, `index.html`)**: Memastikan `.header-form-cta` di layar sempit (`<= 380px`) memiliki `min-height: 44px` serta menambahkan favicon SVG inline `ATR` untuk menghindari error `404 /favicon.ico`.
- **Cakupan**: `frontend/src/styles/sky-sections.css`, `frontend/src/pages/PengajuPortal.jsx`, `frontend/src/styles/index.css`, `frontend/index.html`, `AGENTS.md`.
- **Verifikasi**: `npm.cmd --prefix frontend run build`, `npm.cmd --prefix backend test`, dan verifikasi ulang Chrome pada layar `1440×900` dan `320×667`.

---

### v1.50 — 2026-11-23 · Tata Letak Split-View Satu Layar Penuh pada Seksi Syarat & Kelayakan (`#syarat`)
> Menata ulang seksi `#syarat` menggunakan Split-View 2 kolom (`6.5:5.5` pada kontainer lebar `1360px`) yang mengisi penuh tinggi viewport desktop serta menyamakan tinggi kedua kolom.

- **Grid Split-View (`SyaratSection.jsx`)**: Membungkus switcher medali (`10 Tahun · X`, `20 Tahun · XX`, `30 Tahun · XXX`) serta daftar syarat di kolom kiri dan kartu `#pemeriksa-kelayakan` di kolom kanan ke dalam `.sky-syarat-split-grid`, menghapus tombol loncat `Hitung masa kerja`, serta menambahkan slot status awal (`.sky-checker-result.is-idle`) agar kolom kanan memiliki tinggi seimbang sebelum maupun sesudah tombol `Cek jenjang` ditekan.
- **Satu layar penuh & sejajar (`sky-sections.css`)**: Mengatur `#syarat` agar memenuhi `min-height: calc(100svh - var(--portal-header-height, 64px))` pada layar `>= 960px` dengan `#syarat .sky-container` berlebar maks `1360px`, `align-items: stretch` untuk kedua kolom, pemerataan tinggi 3 baris syarat (`repeat(3, minmax(0, 1fr))`), dan perataan dasar input (`justify-content: flex-end`) di `.sky-checker-grid > div` supaya label/kotak isian tetap rapi tanpa terpotong.
- **Cakupan**: `frontend/src/pages/pengaju/SyaratSection.jsx`, `frontend/src/styles/sky-sections.css`, `AGENTS.md`.
- **Verifikasi**: `npm.cmd --prefix frontend run build`, `npm.cmd --prefix backend test`, dan pemeriksaan visual Chrome pada `1440×900`.

---

### v1.51 — 2026-11-23 · Poles Presisi UI/UX Pro Max (Scroll Offset, Proporsi Layar Penuh & Target Sentuh)
> Menindaklanjuti audit `/ui-ux-pro-max` dengan memperbaiki tumpukan offset gulir navigasi, memastikan `#syarat` muat satu layar pada `1366×768` dan `1440×900`, serta melengkapi aksesibilitas kontrol.

- **Perbaikan offset gulir (`index.css`, `sky-sections.css`)**: Mengubah `html` `scroll-padding-top` agar memakai `var(--portal-header-height, 58px)` dan menghapus aturan `scroll-margin-top` ganda pada `#syarat` dan `#dokumen, #surat, #pratinjau` sehingga pendaratan tautan navbar sejajar tepat di bawah bilah navigasi tanpa pita sisa seksi sebelumnya.
- **Kepadatan layar penuh `#syarat` (`sky-sections.css`)**: Menyesuaikan `padding-block`, jarak antarbaris kartu syarat, dan padding kartu `#pemeriksa-kelayakan` agar seluruh seksi `#syarat` muat satu layar penuh (`1366×768` dan `1440×900`) bahkan saat hasil `Cek jenjang` terbuka.
- **Target sentuh, label wizard, & autofill (`index.css`, `FormWizard.jsx`, `Login.jsx`)**: Menambahkan `min-height: 44px` pada `.brand` di header, menambahkan `aria-label` lengkap dan `title` pada tombol tab langkah `FormWizard`, serta menghapus atribut `autoComplete="off"` non-standar pada `<select id="loginAccount">`.
- **Cakupan**: `frontend/src/styles/index.css`, `frontend/src/styles/sky-sections.css`, `frontend/src/components/FormWizard.jsx`, `frontend/src/pages/Login.jsx`, `AGENTS.md`.
- **Verifikasi**: `npm.cmd --prefix frontend run build` dan `npm.cmd --prefix backend test`.

---

### v1.52 — 2026-11-23 · Audit & Perbaikan Sistem Warna (`/better-colors`)
> Menindaklanjuti audit sistem warna `/better-colors` untuk memperbaiki pasangan kontras yang gagal, penekanan tombol utama, penyalahgunaan peran token, dan literal warna inline.

- **Perbaikan kontras (`index.css`, `sky-sections.css`)**: Menggelapkan `--red` (`#C24A3B` → `#B43B2D`, `5.04:1` di atas `--red-light`), mengganti titik status pending ke `var(--sky-gold-rim)` (`5.33:1` di `#FFFFFF` dan `4.96:1` di `#FEF7DC`), serta menambahkan `--control-border: #7987A3` (`3.62:1` di `#FFFFFF`) menggantikan `#CBD5E1` (`1.48:1`) pada batas input/select/tombol baris Admin dan Login.
- **Satu aksi utama per tampilan (`PortalLinks.jsx`)**: Mengubah tombol kartu `Buka SIMPEG` dan `Buka SIASN` dari `btn-gold` menjadi `btn-outline` agar kartu utilitas sejajar tidak bersaing sebagai tombol isi emas ganda.
- **Peran token & tokenisasi (`sky-sections.css`, `FormWizard.jsx`, `KontakAlur.jsx`, `SyaratSection.jsx`, `SuratSection.jsx`)**: Mengganti `.sky-status-dot` dari `--sky-hairline` ke `--sky-ink-muted` dan `.sky-upload-box:hover` ke `--sky-gold-rim`; menambahkan token `--sky-surface-hover`, `--sky-workbench`, dan `--sky-error-on-dark` di `:root`; serta mengganti literal warna/font inline pada komponen JSX dan aturan CSS ke token semantik.
- **Cakupan**: `frontend/src/styles/index.css`, `frontend/src/styles/sky-sections.css`, `frontend/src/pages/pengaju/PortalLinks.jsx`, `frontend/src/components/FormWizard.jsx`, `frontend/src/pages/pengaju/KontakAlur.jsx`, `frontend/src/pages/pengaju/SyaratSection.jsx`, `frontend/src/pages/pengaju/SuratSection.jsx`, `AGENTS.md`.
- **Verifikasi**: Pengukuran ulang rasio kontras WCAG 2, `npm.cmd --prefix frontend run build`, dan `npm.cmd --prefix backend test`.

---

### v1.53 — 2026-11-23 · Implementasi UI SKY-(v0) pada Panel Admin
> Menerapkan tata letak dan interaksi SKY-(v0) ke `AdminDashboard.jsx` dengan seluruh fitur admin original tetap dipertahankan tanpa mengubah backend, klien API, maupun autentikasi.

- **Header Topbar & Hero Ringkasan (`.sky-admin-page`)**: Menambahkan bilah atas `#06143B` (`ATR Satyalancana ATR/BPN`, `Panel Verifikasi Biro SDM`, tombol `Ganti peran`), hero navy `#081A4C` dengan 4 metrik status (`Usulan Final`, `Terkirim`, `Pending`, `Ditolak`), dan strip chip interaktif jenjang medali (`10 Tahun (X)` Perunggu, `20 Tahun (XX)` Perak, `30 Tahun (XXX)` Emas) sebagai filter cepat `filterJenis`.
- **Strip Operasional Tenggat & Auto-Refresh (`.sky-admin-ops`)**: Menyusun pengatur batas waktu pengiriman (`GET/PUT /api/config/deadline`) dan kontrol pembaruan otomatis (`refreshSeconds` `<select>` tinggi 44 px, tombol `Jeda`/`Lanjutkan`, serta tombol ikon muat ulang manual) dalam grid dua kolom `#F2F5F9`.
- **Toolbar, Pencarian, Tabel & Panel Detail (`.sky-admin-table-wrap`)**: Mempertahankan seluruh aksi admin asli (`Semua`/`Terkirim`/`Pending`/`Ditolak`, pencarian, `filterJenis`, seleksi kotak centang + generator cetak `Generate Lampiran II`, `Unduh spreadsheet` CSV + audit log, serta `Tambah usulan`), dilengkapi penanda medali pada kolom jenjang, badge `Data contoh`, pembesaran detail 2 kolom (`.sky-admin-detail-grid` dengan `Data Pegawai`, `Pangkat, Jabatan & Rekam Jejak`, daftar `Berkas Lampiran` dengan tautan `Lihat`, serta kartu `Keputusan Verifikasi Admin` dengan `noValidate` untuk pesan validasi penolakan inline), serta dialog SKY `<Modal>` untuk tambah/ubah usulan dan konfirmasi hapus final menggantikan `window.confirm`.
- **Gaya Terisolasi & Responsif**: Menambahkan aturan CSS `.sky-admin-*` ke `frontend/src/styles/sky-sections.css` termasuk `min-width: 0` pada grid detail serta batas tabel horizontal agar tidak terpotong pada desktop maupun viewport `390×844` / `320×667`.
- **Cakupan**: `frontend/src/pages/AdminDashboard.jsx`, `frontend/src/styles/sky-sections.css`, `AGENTS.md`.
- **Verifikasi**: `npm.cmd --prefix frontend run build`, `npm.cmd --prefix backend test` (`11/11` lulus), dan QA browser langsung pada `http://localhost:8000` (`1440×900`, `1004.8px`, `390×844`, `320×667`).

---

### v1.54 — 2026-11-23 · Pemulihan & Optimasi Lebar Penuh Panel Admin (`/apple-design`)
> Memulihkan seluruh blok gaya `.sky-admin-*` pada `sky-sections.css` dan mengoptimalkan pemanfaatan lebar layar desktop panel Admin dengan prinsip material, tipografi optis, dan tata letak Master-Detail Apple.

- **Jalur lebar penuh & bar atas frosted (`sky-sections.css`)**: Memperluas `.sky-admin-page .sky-container` menjadi `min(1600px, 100%)` dengan gutter responsif `clamp(16px, 3vw, 48px)`, serta menjadikan `.sky-admin-topbar` sticky dengan efek frosted navy (`backdrop-filter: saturate(180%) blur(20px)`) disertai fallback `@media (prefers-reduced-transparency: reduce)` dan target sentuh `44px`.
- **Hero KPI, operasional, kontrol tersegmentasi & tabel (`sky-sections.css`)**: Memadatkan tinggi `.sky-admin-hero`, mengelompokkan chip filter status dalam kontrol tersegmentasi rapi, memperlebar input pencarian di desktop (`minmax(0, 1fr) 270px`), memberi padding tabel lebih lega (`min-width: 820px`), dan memakai `var(--sky-control-border)` pada tombol aksi baris.
- **Inspektor Master-Detail & modal 3 kolom (`sky-sections.css`)**: Menampilkan rincian pegawai (`.sky-admin-dl`) dalam 3 kolom pada `>= 1200px`, daftar berkas lampiran dalam grid 2 kolom pada `>= 1120px`, kartu keputusan review sticky di kolom kanan, serta memperlebar modal editor `.sky-dialog-box--wide` hingga `min(1140px, 94vw)` dengan grid formulir 3 kolom pada `>= 960px`.
- **Pembersihan token (`AdminDashboard.jsx`)**: Mengganti literal hex `CalendarClock` (`#8a6500`) dan `FileText` (`#081A4C`) menjadi token `var(--sky-gold-text)` dan `var(--sky-navy)`.
- **Cakupan**: `frontend/src/styles/sky-sections.css`, `frontend/src/pages/AdminDashboard.jsx`, `AGENTS.md`.
- **Verifikasi**: `npm.cmd --prefix frontend run build`, `npm.cmd --prefix backend test`, dan verifikasi kelengkapan kelas `.sky-admin-*`.

---

### v1.55 — 2026-11-23 · Sinkronisasi Dokumentasi `AGENTS.md` & `AGENTS.id.md`
> Merapikan urutan changelog `v1.53`–`v1.54` serta menyelaraskan struktur proyek, port backend `3001`, dan daftar periksa antara `AGENTS.md` dan `AGENTS.id.md`.

- **Penomoran & urutan changelog (`AGENTS.md`)**: Mengurutkan entri `v1.53` (`Implementasi UI SKY-(v0) pada Panel Admin`) secara kronologis, memberi nomor ulang entri optimasi lebar Admin `/apple-design` menjadi `v1.54`, dan mencatat penyelarasan ini sebagai `v1.55`.
- **Penyelarasan direktori, port & perintah (`AGENTS.md`, `AGENTS.id.md`)**: Menambahkan `DESIGN.md` dan `AGENTS.id.md` ke pohon direktori `AGENTS.md`, menyelaraskan port backend lokal menjadi `3001` (sesuai `frontend/vite.config.js` dan `scripts/dev.mjs`), serta menambahkan `scripts/dev.mjs`, `package.json`, `DESIGN.md`, perintah `npm.cmd run dev`, dan butir pembaruan changelog ke `AGENTS.id.md`.
- **Cakupan**: `AGENTS.md`, `AGENTS.id.md`.
- **Verifikasi**: Pemeriksaan isi dokumen dan keunikan judul versi changelog di `AGENTS.md`.

---

### v1.56 — 2026-11-23 · Pemolesan Detail UI & Pembersihan Temuan Detektor (`/impeccable polish`)
> Menyelesaikan seluruh temuan `side-tab` pada `sky-sections.css`, membersihkan duplikasi deklarasi CSS, serta menyelaraskan detail permukaan browser dan fallback tinggi header.

- **Penghapusan pola `side-tab` (`sky-sections.css`)**: Mengganti batas satu sisi tebal (`border-inline-start` / `border-left`) pada `.sky-medal-banner`, `.sky-tier-fact`, dan `.sky-a4-compact-tab[aria-selected="true"]` menjadi batas penuh seragam dan warna tint/emblem medali sehingga menghilangkan pergeseran teks 3 px dan temuan `side-tab` di detektor Impeccable.
- **Pembersihan duplikasi & konsistensi token (`sky-sections.css`)**: Menghapus 9 deklarasi properti ganda berurutan hasil penyuntingan sebelumnya, menambahkan `--sky-navy-deep` untuk mode `prefers-reduced-transparency: reduce` pada `.sky-admin-topbar`, serta menyelaraskan fallback `.sky-a4-compact-rail` ke `var(--portal-header-height, 58px)`.
- **Poles permukaan browser (`sky-sections.css`)**: Menambahkan tema seleksi teks (`::selection`), warna kursor input (`caret-color`), offset garis bawah tautan (`text-underline-offset: 0.16em`), dan `scrollbar-color` pada tabel Admin serta badan dialog.
- **Cakupan**: `frontend/src/styles/sky-sections.css`, `AGENTS.md`.
- **Verifikasi**: `impeccable detect --json frontend/src/styles/sky-sections.css` (`0` temuan), pemeriksaan duplikat deklarasi CSS, `npm.cmd --prefix frontend run build`, dan `npm.cmd --prefix backend test`.

---

### v1.57 — 2026-11-24 · Penyempurnaan Animasi Web Halaman Pengaju (`/animate`)
> Menerapkan disiplin gerak web (`/animate`, kurva `cubic-bezier(0.23, 1, 0.32, 1)`, properti `transform`/`opacity` saja, hover-gating perangkat pointer halus, dan degradasi `prefers-reduced-motion`) pada halaman Pengaju.

- **Navigasi & penekanan tombol (`index.css`, `sky-sections.css`)**: Memperbaiki kurva `.btn` dari `ease-out` bawaan menjadi `var(--ease-out)` dengan penekanan aktif `scale(0.96)` ber-guard `prefers-reduced-motion: no-preference`; menambahkan umpan balik tekan & hover-gate pada `.header-form-cta`, `.sky-retry-btn`, dan `.sky-copy-btn`; serta menghapus efek lompat `-3px` tanpa transisi pada kartu statis `.portal-card` / `.letter-card`.
- **Drawer menu mobile (`index.css`)**: Mengganti transisi `max-height` dan `padding` pada `.mobile-menu` menjadi `transform: translateY(-8px) → 0` dan `opacity` (`200ms var(--ease-out)`), bebas reflow layout dan berubah menjadi cross-fade `150ms ease` pada `prefers-reduced-motion: reduce`.
- **Transisi bersyarat Pengaju (`SyaratSection.jsx`, `sky-sections.css`)**: Menambahkan settle hasil kelayakan (`sky-checker-result--entered` 180 ms hanya setelah tombol `Cek jenjang` ditekan) dan animasi mount CSS `@starting-style` (`200ms var(--sky-ease-out)`) pada `.sky-keppres-panel` saat permohonan piagam hilang dibuka, disertai pembatasan hover (`@media (hover: hover) and (pointer: fine)`) untuk radio pill serta tombol Pengaju dan paritas `prefers-reduced-motion: reduce`.
- **Cakupan**: `frontend/src/styles/index.css`, `frontend/src/styles/sky-sections.css`, `frontend/src/pages/pengaju/SyaratSection.jsx`, `AGENTS.md`.
- **Verifikasi**: `npm.cmd --prefix frontend run build`, `npm.cmd --prefix backend test`, dan pemeriksaan `impeccable detect`.

---

### v1.58 — 2026-11-25 · Penyederhanaan Permukaan Seksi Syarat (Opsi 1 / Apple Sheet)
> Mengurangi kepadatan kotak pada seksi `#syarat` sesuai prinsip `/apple-design` (Opsi 1: nol kotak pada kolom kiri, satu lembar lunak tanpa bingkai pada kolom kanan) sambil mempertahankan tipografi `Newsreader` + `IBM Plex Sans` dan pembedaan warna aktif medali pada switcher tahun.

- **Kolom kiri tanpa kotak (`sky-sections.css`)**: Mengubah `.sky-medal-banner` dan `.sky-tier-fact` menjadi daftar editorial langsung di atas kanvas `#FFFFFF` yang hanya dipisahkan garis tipis `--sky-hairline` (`border-radius: 0`, tanpa bingkai maupun latar kartu), dengan warna paragraf `--sky-ink-muted` untuk hierarki visual yang lebih tenang.
- **Switcher segmented medali (`sky-sections.css`)**: Mengubah bilah tab `.sky-syarat-tabs-wrap .sky-tabs` menjadi kontrol tersegmentasi ala Apple dengan perbedaan warna aktif saat dipilih (`10 Tahun · X` Perunggu `--sky-bronze-deep`, `20 Tahun · XX` Perak `--sky-silver-deep`, `30 Tahun · XXX` Emas `--sky-gold`), target sentuh 44 px di perangkat sentuh (`38px` di desktop `pointer: fine`), umpan balik tekan `:active` ber-guard `prefers-reduced-motion`, dan hover-gating `@media (hover: hover) and (pointer: fine)`.
- **Satu lembar kalkulator & hasil inline (`sky-sections.css`)**: Mengubah `#pemeriksa-kelayakan` (`.sky-checker-card`) menjadi satu permukaan lunak tanpa bingkai (`border: 0; border-radius: 20px; background: var(--sky-paper);`) dan mengganti kotak putus-putus/berbingkai `.sky-checker-result` menjadi footer inline berpemisah garis tipis (`border-top: 1px solid var(--sky-hairline)`).
- **Tipografi dipertahankan**: `Newsreader` + `IBM Plex Sans` pada `frontend/index.html` dan `:root` tidak diubah.
- **Cakupan**: `frontend/src/styles/sky-sections.css`, `AGENTS.md`.
- **Verifikasi**: `impeccable detect --json frontend/src/styles/sky-sections.css` (`0` temuan), `npm.cmd --prefix frontend run build`, dan `npm.cmd --prefix backend test`.
