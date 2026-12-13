# Dokumen Kebutuhan Produk (PRD): Portal Usul Satyalancana Karya Satya 2026

## Informasi Dokumen
| Atribut | Detail |
|---|---|
| **Status** | Draft |
| **Penulis** | Tim Arsitektur Sistem & Produk |
| **Sasaran Pembaca** | Tim Engineering, Frontend/Backend Developer, Product Manager, QA |
| **Referensi Proyek** | `SISTEM-TRIAL` (Kementerian ATR/BPN) |
| **Versi PRD** | v1.2 — 2026-09-26 |

---

## 1. Pendahuluan

**Portal Usul Satyalancana Karya Satya 2026** adalah portal web Kementerian ATR/BPN untuk mengelola usulan Tanda Kehormatan *Satyalancana Karya Satya* (10, 20, dan 30 tahun) bagi PNS.

Portal ini menggantikan proses manual yang rentan terhadap kehilangan data, keterlambatan verifikasi, dan kesalahan format dokumen. Solusi yang ditawarkan mencakup:
- Alur pengajuan (*Pengaju*) dengan autosave draft dan validasi sisi-server
- Generasi dokumen DRH `.docx` otomatis
- Panel admin dengan polling real-time dan audit trail

**Tujuan**: Menyediakan solusi web yang aman, andal, dan terbatas-peran untuk mengotomasi siklus hidup usulan tanda kehormatan PNS.

---

## 2. Sasaran

1. **0% kehilangan data** — draft tersimpan otomatis di klien dan server.
2. **100% format DRH standar** — dokumen `.docx` digenerate langsung dari data tervalidasi.
3. **Integritas data 100%** — NIP 18 digit dan format tanggal `YYYY-MM-DD` wajib valid sebelum submit.
4. **Efisiensi admin** — dashboard polling real-time + log audit lengkap mengurangi beban review manual.
5. **Isolasi peran total** — pengaju hanya dapat mengakses data milik sendiri; admin terisolasi di endpoint terpisah.

---

## 3. Kebutuhan Pengguna (User Stories)

**Pengaju (PNS yang mengajukan):**
- Login dengan NIP dan kata sandi untuk mengelola usulan.
- Draft tersimpan otomatis saat mengisi formulir, tanpa kehilangan data jika sesi terputus.
- Sistem memvalidasi kelengkapan data sebelum submit.
- Unduh file DRH `.docx` resmi untuk keperluan cetak.

**Admin (Petugas Kepegawaian):**
- Dashboard terpusat yang memperbarui daftar usulan secara real-time (polling 5 detik).
- Akses log audit untuk setiap aksi: login, edit, submit, ekspor.
- Tinjau, setujui, atau tolak usulan; unduh file DRH terkait.

---

## 4. Kebutuhan Fungsional

### 4.1 Autentikasi & Sesi
| Kode | Kebutuhan |
|---|---|
| FR-1 | Login via `POST /api/auth/login` — JWT 8 jam, cookie HTTP-only `satyalancana_session`. |
| FR-2 | Logout via `POST /api/auth/logout` — hapus cookie + catat audit log. |
| FR-3 | `GET /api/me` mengembalikan profil dan peran pengguna aktif. |

### 4.2 Manajemen Submission (Pengaju)
| Kode | Kebutuhan |
|---|---|
| FR-4 | Autosave draft `PUT /api/submissions/me` tanpa validasi ketat. |
| FR-5 | Submit final `status: 'submitted'` — validasi ketat sisi-server semua field wajib. |
| FR-6 | `f_nip` harus tepat 18 digit angka. |
| FR-7 | Semua field tanggal harus berformat `YYYY-MM-DD`. |
| FR-8 | Panjang teks maksimal 1.000 karakter; whitelist field wajib diterapkan. |
| FR-9 | Hapus draft sendiri via `DELETE /api/submissions/me`. |

### 4.3 Panel Admin
| Kode | Kebutuhan |
|---|---|
| FR-10 | `GET /api/submissions` hanya dapat diakses peran `admin`. |
| FR-11 | Frontend admin polling setiap 5 detik untuk update status langsung. |
| FR-12 | Setiap aksi signifikan (login, simpan, submit, ekspor, hapus) dicatat di `audit_log`. |

### 4.4 Generasi Dokumen
| Kode | Kebutuhan |
|---|---|
| FR-13 | `POST /api/documents/drh` menghasilkan file `.docx` DRH dari data submission tervalidasi. |

---

## 5. Di Luar Ruang Lingkup

- Tanda tangan digital (BSrE / e-Sign) — tidak dicakup fase ini.
- Sinkronisasi real-time dengan SIMPEG/SIASN — data diisi manual via formulir.
- Aplikasi mobile native (iOS/Android) — hanya web responsif.
- Cetak jaringan otomatis — pengguna mengunduh `.docx` dan mencetak manual.

---

## 6. Pertimbangan Desain

- **UI**: React 18 + Vite 6 + Vanilla CSS Design System; ikon `lucide-react`.
- **UX Formulir**: Tata letak satu halaman dengan seksi sesuai dokumen resmi ATR/BPN; indikator visual status autosave.
- **Routing**: `AuthContext.jsx` + `App.jsx` memisahkan tampilan `PengajuPortal` dan `AdminDashboard` berdasarkan peran.
- **Terminologi**: Seluruh label dan heading menggunakan istilah kepegawaian Indonesia (NIP, TMT, Golongan/Ruang, Satker, Keppres, DRH).

---

## 7. Pertimbangan Teknis

### Stack Teknologi
| Lapisan | Teknologi |
|---|---|
| Backend | Node.js 22 LTS, Express 5 |
| Database | MongoDB 6 — collections: `users`, `submissions`, `audit_log` |
| Frontend | React 18, Vite 6, Context API |
| Dokumen | NPM `docx` — generasi `.docx` sisi-server |
| Testing | `node --test`, `supertest`, in-memory Mongo adapter |

### Indexing Database
- `users.nip` (unique), `users.id` (unique)
- `submissions.owner_user_id` (non-unique), `submissions.updated_at` (descending)
- `audit_log.created_at` (descending)

### Keamanan & Middleware
- `helmet` — HTTP security headers.
- `express-rate-limit` — 10 req/15 mnt (login), 120 req/15 mnt (mutasi).
- Middleware `requireRole('admin')` wajib di semua endpoint admin.
- Cookie JWT bersifat `HttpOnly` dan `Secure` di production.

---

## 8. Metrik Keberhasilan

| Metrik | Target |
|---|---|
| Error validasi server saat submit | < 1% |
| Uptime sistem pada periode pengajuan | ≥ 99,5% |
| Keberhasilan generasi `.docx` | 100% tanpa korupsi format |
| Insiden akses lintas-peran | 0 (diverifikasi via respons `403`) |
| Waktu respons polling admin | < 200 ms (dataset standar) |

---

## 9. Pertanyaan Terbuka

1. **Lampiran PDF** — apakah fase berikutnya perlu menyimpan file scan SK di cloud storage / MongoDB GridFS?
2. **Notifikasi** — apakah perlu notifikasi email/SMS ke Pengaju saat Admin memperbarui status usulan?
3. **Ekspor massal** — apakah Admin perlu mengunduh semua DRH dalam satu file `.zip`?