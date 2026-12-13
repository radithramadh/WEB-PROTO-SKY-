const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { MongoClient } = require('mongodb');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const express = require('express');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const multer = require('multer');
const { Document, Packer, Paragraph, Table, TableCell, TableRow, TextRun, WidthType } = require('docx');

const FIELD_NAMES = [
  'f_nama', 'f_tempat_lahir', 'f_tgllahir', 'f_nip', 'f_nip_lama', 'f_jenis_kelamin', 'f_pendidikan', 'f_jurusan',
  'f_ijazah_file', 'f_pangkat', 'f_golongan_ruang', 'f_pangkat_tmt', 'f_sk_pangkat_file', 'f_sk_cpns_file', 'f_sk_cpns_tmt', 'f_jabatan_terakhir', 'f_jabatan_tmt', 'f_sk_jabatan_file',
  'f_keppres_lama', 'f_keppres_file', 'f_hukuman_disiplin', 'f_cltn', 'f_satker', 'f_jenis', 'f_golongan', 'f_jabatan',
  'f_skcpns_no', 'f_skcpns_tgl', 'f_skcpns_pejabat', 'f_skpkt_no', 'f_skpkt_tgl',
  'f_skpkt_gol', 'f_skjab_no', 'f_skjab_tgl', 'f_skjab_nama', 'f_kepres_no',
  'f_kepres_thn', 'f_kepres_jenis', 'f_kepres_hilang'
];

const REQUIRED_FIELDS = [
  'f_nama', 'f_tempat_lahir', 'f_tgllahir', 'f_nip', 'f_jenis_kelamin', 'f_pendidikan',
  'f_jurusan', 'f_pangkat', 'f_golongan_ruang', 'f_pangkat_tmt', 'f_sk_pangkat_file', 'f_sk_cpns_file', 'f_sk_cpns_tmt',
  'f_jabatan_terakhir', 'f_jabatan_tmt', 'f_sk_jabatan_file', 'f_keppres_lama', 'f_hukuman_disiplin', 'f_cltn'
];

const MAX_TEXT_LENGTH = 1000;
const MAX_UPLOAD_SIZE = 10 * 1024 * 1024;
const UPLOAD_DIR = path.join(__dirname, 'uploads');
const RESERVED_INPUT_FIELDS = new Set([
  'status', 'updatedAt', 'id', 'jenis_usulan', 'f_jenis_usulan', 'data', 'attachments', 'created_at', 'updated_at'
]);

const DATABASE_COLLECTIONS = {
  users: 'users',
  submissions: 'submissions',
  auditLog: 'audit_log',
  appConfig: 'app_config'
};

const ATTACHMENT_FIELDS = [
  ['f_ijazah_file', 'Ijazah terakhir'],
  ['f_sk_cpns_file', 'SK CPNS'],
  ['f_sk_pangkat_file', 'SK Pangkat terakhir'],
  ['f_sk_jabatan_file', 'SK Jabatan terakhir'],
  ['f_keppres_file', 'Salinan Keppres sebelumnya yang dilegalisasi']
];

const requiresKeppresCopy = (data) => data.f_kepres_hilang === 'ya';

function normalizeJenisUsulan(data = {}) {
  const value = data.f_jenis ?? data.f_jenis_usulan ?? data.jenis_usulan;
  const match = String(value || '').match(/10|20|30/);
  return match ? match[0] : '';
}

function isAttachmentField(field) {
  return ATTACHMENT_FIELDS.some(([name]) => name === field);
}

/**
 * Creates an in-memory Mongo-compatible database for fast, isolated tests.
 */
function createInMemoryMongo() {
  const store = {
    users: [],
    submissions: [],
    audit_log: []
  };
  const indexes = {
    users: [],
    submissions: [],
    audit_log: []
  };

  function matchQuery(doc, query = {}) {
    for (const [key, val] of Object.entries(query)) {
      if (doc[key] !== val) return false;
    }
    return true;
  }

  function createCollection(name) {
    if (!store[name]) store[name] = [];
    if (!indexes[name]) indexes[name] = [];

    return {
      async findOne(query) {
        const doc = store[name].find((d) => matchQuery(d, query));
        return doc ? JSON.parse(JSON.stringify(doc)) : null;
      },
      find(query = {}) {
        let results = store[name].filter((d) => matchQuery(d, query));
        return {
          sort(sortCriteria = {}) {
            const [field, order] = Object.entries(sortCriteria)[0] || ['_id', 1];
            results.sort((a, b) => {
              if (a[field] < b[field]) return order === -1 ? 1 : -1;
              if (a[field] > b[field]) return order === -1 ? -1 : 1;
              return 0;
            });
            return this;
          },
          limit(n) {
            results = results.slice(0, n);
            return this;
          },
          async toArray() {
            return JSON.parse(JSON.stringify(results));
          }
        };
      },
      async insertOne(doc) {
        const copy = { _id: crypto.randomUUID(), ...JSON.parse(JSON.stringify(doc)) };
        store[name].push(copy);
        return { insertedId: copy._id };
      },
      async updateOne(query, update, options = {}) {
        const idx = store[name].findIndex((d) => matchQuery(d, query));
        if (idx !== -1) {
          if (update.$set) {
            Object.assign(store[name][idx], JSON.parse(JSON.stringify(update.$set)));
          }
          return { matchedCount: 1, modifiedCount: 1, upsertedCount: 0 };
        }
        if (options.upsert) {
          const newDoc = {
            _id: crypto.randomUUID(),
            ...query,
            ...(update.$set ? JSON.parse(JSON.stringify(update.$set)) : {})
          };
          store[name].push(newDoc);
          return { matchedCount: 0, modifiedCount: 0, upsertedCount: 1, upsertedId: newDoc._id };
        }
        return { matchedCount: 0, modifiedCount: 0, upsertedCount: 0 };
      },
      async deleteOne(query) {
        const idx = store[name].findIndex((d) => matchQuery(d, query));
        if (idx !== -1) {
          store[name].splice(idx, 1);
          return { deletedCount: 1 };
        }
        return { deletedCount: 0 };
      },
      async deleteMany(query = {}) {
        const before = store[name].length;
        store[name] = store[name].filter((d) => !matchQuery(d, query));
        return { deletedCount: before - store[name].length };
      },
      async countDocuments(query = {}) {
        return store[name].filter((d) => matchQuery(d, query)).length;
      },
      async createIndex(indexSpec = {}, options = {}) {
        const firstField = Object.keys(indexSpec)[0];
        const keyValue = indexSpec[firstField];
        const indexName = options.name || `${firstField}_${keyValue}`;
        const existing = indexes[name].find((entry) => entry.name === indexName);
        if (!existing) {
          indexes[name].push({ key: indexSpec, name: indexName, unique: Boolean(options.unique) });
        }
        return indexName;
      },
      async dropIndex(indexName) {
        const before = indexes[name].length;
        indexes[name] = indexes[name].filter((entry) => entry.name !== indexName);
        return { ok: before !== indexes[name].length };
      },
      listIndexes() {
        return {
          async toArray() {
            return JSON.parse(JSON.stringify(indexes[name]));
          }
        };
      }
    };
  }

  return {
    collection(name) {
      return createCollection(name);
    }
  };
}

/**
 * Initializes MongoDB indexes and seeds default demo accounts if empty.
 */
async function initDb(db) {
  try {
    if (typeof db.createCollection === 'function' && typeof db.listCollections === 'function') {
      const existingCollections = await db.listCollections({}, { nameOnly: true }).toArray();
      const existingNames = new Set(existingCollections.map((collection) => collection.name));
      for (const collectionName of Object.values(DATABASE_COLLECTIONS)) {
        if (!existingNames.has(collectionName)) await db.createCollection(collectionName);
      }
    }

    await db.collection(DATABASE_COLLECTIONS.users).createIndex({ id: 1 }, { unique: true });
    await db.collection(DATABASE_COLLECTIONS.users).createIndex({ nip: 1 }, { unique: true });

    const submissionIndexes = await db.collection(DATABASE_COLLECTIONS.submissions).listIndexes().toArray();
    const ownerUserIdIndex = submissionIndexes.find((index) => index.key && Object.prototype.hasOwnProperty.call(index.key, 'owner_user_id'));
    if (ownerUserIdIndex && ownerUserIdIndex.unique) {
      await db.collection(DATABASE_COLLECTIONS.submissions).dropIndex(ownerUserIdIndex.name);
    }
    await db.collection(DATABASE_COLLECTIONS.submissions).createIndex({ owner_user_id: 1 });
    await db.collection(DATABASE_COLLECTIONS.submissions).createIndex({ updated_at: -1 });
    await db.collection(DATABASE_COLLECTIONS.auditLog).createIndex({ created_at: -1 });

    const userCount = await db.collection(DATABASE_COLLECTIONS.users).countDocuments({});
    if (userCount === 0) {
      const now = new Date().toISOString();
      await db.collection('users').insertOne({
        id: 'user-pengaju-demo',
        nip: '196901012000031001',
        name: 'Pengaju Demo',
        password_hash: bcrypt.hashSync(process.env.DEMO_PENGAJU_PASSWORD || 'pengaju-local', 12),
        role: 'pengaju',
        unit_kerja: 'Kantor Pertanahan Demo',
        created_at: now
      });

      await db.collection('users').insertOne({
        id: 'user-admin-demo',
        nip: '197001012000031002',
        name: 'Admin Demo',
        password_hash: bcrypt.hashSync(process.env.DEMO_ADMIN_PASSWORD || 'admin-local', 12),
        role: 'admin',
        unit_kerja: 'Biro SDM ATR/BPN',
        created_at: now
      });
      console.log('Default MongoDB demo users seeded.');
    }

    // Initialize default deadline in app_config
    const configCount = await db.collection(DATABASE_COLLECTIONS.appConfig).countDocuments({});
    if (configCount === 0) {
      // Default deadline: Jan 5, 2026 23:59:59 WIB (same as hardcoded in HeroCountdown)
      const defaultDeadline = new Date('2026-01-05T23:59:59+07:00').toISOString();
      await db.collection(DATABASE_COLLECTIONS.appConfig).insertOne({
        key: 'deadline',
        value: defaultDeadline,
        updated_at: now
      });
      console.log('Default deadline config seeded.');
    }
  } catch (err) {
    console.error('Error during MongoDB initialization:', err.message);
  }
}

const DEMO_PENGAJU_DATASET_KEY = 'demo_pengaju_seed_v1';
const DEMO_PENGAJU_REVIEW_SEED_KEY = 'demo_pengaju_review_status_v1';
const DEMO_PENGAJU_LOGIN_SEED_KEY = 'demo_pengaju_login_seed_v1';
const REVIEW_STATUSES = new Set(['terkirim', 'pending', 'ditolak']);
const DEMO_PENGAJU_NAMES = [
  'Aisyah Putri', 'Budi Santoso', 'Citra Lestari', 'Dedi Kurniawan', 'Eka Pratiwi',
  'Fajar Nugroho', 'Gita Permata', 'Hendra Wijaya', 'Intan Maharani', 'Joko Susilo',
  'Kartika Dewi', 'Lukman Hakim', 'Maya Sari', 'Nanda Saputra', 'Oki Setiawan',
  'Putri Amelia', 'Qori Rahmawati', 'Rizky Firmansyah', 'Sinta Wulandari', 'Teguh Prakoso',
  'Utami Handayani', 'Vina Anggraini', 'Wahyu Hidayat', 'Yuni Astuti', 'Zainal Arifin',
  'Andi Permana', 'Bella Kusuma', 'Cahyo Prabowo', 'Dian Puspitasari', 'Eko Maulana'
];

function makeDemoPdf() {
  const stream = 'BT\n/F1 16 Tf\n72 720 Td\n(CONTOH BERKAS SIMULASI - BUKAN DOKUMEN RESMI) Tj\nET\n';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${Buffer.byteLength(stream, 'ascii')} >>\nstream\n${stream}endstream`
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(pdf, 'ascii'));
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xrefOffset = Buffer.byteLength(pdf, 'ascii');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => { pdf += `${String(offset).padStart(10, '0')} 00000 n \n`; });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return Buffer.from(pdf, 'ascii');
}

async function seedDemoPengajuSubmissions(db) {
  const config = db.collection(DATABASE_COLLECTIONS.appConfig);
  const submissions = db.collection(DATABASE_COLLECTIONS.submissions);
  const now = new Date().toISOString();
  if (!(await config.findOne({ key: DEMO_PENGAJU_DATASET_KEY }))) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    const pdf = makeDemoPdf();
    const proposals = [10, 20, 30];

    for (let index = 0; index < DEMO_PENGAJU_NAMES.length; index += 1) {
      const number = String(index + 1).padStart(2, '0');
      const id = `demo-pengaju-${number}`;
      if (await submissions.findOne({ id })) continue;

      const nip = `198001012000${String(index + 1).padStart(6, '0')}`;
      const payload = {
        f_nama: DEMO_PENGAJU_NAMES[index],
        f_tempat_lahir: ['Jakarta', 'Bandung', 'Surabaya', 'Makassar', 'Yogyakarta'][index % 5],
        f_tgllahir: `198${index % 10}-0${(index % 9) + 1}-1${index % 9}`,
        f_nip: nip,
        f_nip_lama: '',
        f_jenis_kelamin: index % 2 === 0 ? 'Wanita' : 'Pria',
        f_pendidikan: ['S1', 'S2', 'D3'][index % 3],
        f_jurusan: ['Administrasi Publik', 'Hukum', 'Pertanahan', 'Manajemen', 'Teknik Geodesi'][index % 5],
        f_satker: `Kantor Pertanahan ${['Kota Bandung', 'Kabupaten Sleman', 'Kota Makassar', 'Kabupaten Bogor', 'Kota Surabaya'][index % 5]}`,
        f_jenis: String(proposals[index % proposals.length]),
        f_pangkat: ['Penata Muda', 'Penata', 'Penata Tingkat I'][index % 3],
        f_golongan_ruang: ['III/a', 'III/c', 'III/d'][index % 3],
        f_pangkat_tmt: '2020-04-01',
        f_sk_cpns_tmt: '2008-04-01',
        f_jabatan_terakhir: ['Analis Pertanahan', 'Kepala Seksi', 'Penata Kadastral'][index % 3],
        f_jabatan_tmt: '2022-01-01',
        f_keppres_lama: 'Tidak ada',
        f_hukuman_disiplin: 'Tidak ada',
        f_cltn: 'Tidak ada',
        f_kepres_no: '',
        f_kepres_thn: '',
        f_kepres_jenis: '',
        f_kepres_hilang: 'tidak'
      };
      const attachments = {};
      for (const [field, label] of ATTACHMENT_FIELDS) {
        const storageName = `${id}-${field}.pdf`;
        fs.writeFileSync(path.join(UPLOAD_DIR, storageName), pdf);
        payload[field] = `CONTOH - ${label}.pdf`;
        attachments[field] = { storageName, originalName: payload[field], mimeType: 'application/pdf', size: pdf.length };
      }

      await submissions.insertOne({
        id,
        owner_user_id: id,
        payload,
        attachments,
        status: 'submitted',
        review_status: 'terkirim',
        is_demo: true,
        updated_at: now,
        created_at: now
      });
    }
    await config.insertOne({ key: DEMO_PENGAJU_DATASET_KEY, value: true, updated_at: now });
    console.log('30 complete demo pengaju submissions seeded for local development.');
  }

  // Upgrade the existing local demo dataset so the admin workflow can be previewed.
  if (!(await config.findOne({ key: DEMO_PENGAJU_REVIEW_SEED_KEY }))) {
    const demoRows = await submissions.find({ is_demo: true }).sort({ id: 1 }).toArray();
    const rejectionNotes = [
      'Contoh penolakan: masa kerja belum memenuhi tingkat yang diajukan.',
      'Contoh penolakan: data pada berkas belum sesuai dengan isian formulir.',
      'Contoh penolakan: dokumen pendukung perlu diperbaiki sebelum dapat diproses.'
    ];
    for (let index = 0; index < demoRows.length; index += 1) {
      const reviewStatus = index < 10 ? 'terkirim' : index < 20 ? 'pending' : 'ditolak';
      await submissions.updateOne(
        { id: demoRows[index].id },
        { $set: {
          review_status: reviewStatus,
          review_note: reviewStatus === 'pending'
            ? 'Menunggu pemeriksaan admin (data contoh).'
            : reviewStatus === 'ditolak'
              ? rejectionNotes[index % rejectionNotes.length]
              : '',
          reviewed_at: reviewStatus === 'terkirim' ? null : now,
          reviewed_by: reviewStatus === 'terkirim' ? null : 'demo-admin'
        } }
      );
    }
    await config.insertOne({ key: DEMO_PENGAJU_REVIEW_SEED_KEY, value: true, updated_at: now });
    console.log('Demo pengaju submissions split across Terkirim, Pending, and Ditolak.');
  }
}

async function seedDemoPengajuLogins(db) {
  const config = db.collection(DATABASE_COLLECTIONS.appConfig);
  if (await config.findOne({ key: DEMO_PENGAJU_LOGIN_SEED_KEY })) return;

  const submissions = db.collection(DATABASE_COLLECTIONS.submissions);
  const users = db.collection(DATABASE_COLLECTIONS.users);
  const now = new Date().toISOString();
  const accounts = [
    { id: 'demo-login-aisyah', sourceId: 'demo-pengaju-01', reviewStatus: 'terkirim', note: '' },
    { id: 'demo-login-budi', sourceId: 'demo-pengaju-02', reviewStatus: 'pending', note: 'Surat sedang diperiksa oleh admin.' },
    { id: 'demo-login-citra', sourceId: 'demo-pengaju-03', reviewStatus: 'ditolak', note: 'Contoh penolakan: dokumen pendukung perlu diperbaiki.' }
  ];

  for (const [index, account] of accounts.entries()) {
    const source = await submissions.findOne({ id: account.sourceId });
    if (!source) continue;
    let user = await users.findOne({ id: account.id });
    if (!user) {
      let nip = source.payload.f_nip;
      if (await users.findOne({ nip })) nip = `199901012026${String(990001 + index).padStart(6, '0')}`;
      user = {
        id: account.id,
        nip,
        name: source.payload.f_nama,
        password_hash: bcrypt.hashSync(process.env.DEMO_PENGAJU_PASSWORD || 'pengaju-local', 12),
        role: 'pengaju',
        unit_kerja: source.payload.f_satker,
        is_demo: true,
        created_at: now
      };
      await users.insertOne(user);
    }

    await submissions.updateOne(
      { id: account.sourceId },
      { $set: {
        owner_user_id: account.id,
        review_status: account.reviewStatus,
        review_note: account.note,
        reviewed_at: account.reviewStatus === 'terkirim' ? null : now,
        reviewed_by: account.reviewStatus === 'terkirim' ? null : 'user-admin-demo'
      } }
    );
  }

  // Budi is the satker operator for a second employee proposal; each surat has its own review state.
  const secondBudiSubmission = await submissions.findOne({ id: 'demo-pengaju-21' });
  if (secondBudiSubmission) {
    await submissions.updateOne(
      { id: secondBudiSubmission.id },
      { $set: {
        owner_user_id: 'demo-login-budi',
        review_status: 'ditolak',
        review_note: 'Contoh penolakan: data masa kerja perlu diverifikasi.',
        reviewed_at: now,
        reviewed_by: 'user-admin-demo',
        updated_at: new Date(Date.parse(now) + 1000).toISOString()
      } }
    );
  }

  await config.insertOne({ key: DEMO_PENGAJU_LOGIN_SEED_KEY, value: true, updated_at: now });
  console.log('Three named demo pengaju logins seeded; Budi has two separate submissions.');
}

function createApp(options = {}) {
  const jwtSecret = options.jwtSecret || process.env.JWT_SECRET || 'local-only-change-me';
  const isProduction = process.env.NODE_ENV === 'production';
  const cookieName = 'satyalancana_session';
  const db = options.db;

  const app = express();
  app.disable('x-powered-by');
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(express.json({ limit: '32kb' }));
  app.use(cookieParser());

  app.use((req, res, next) => {
    const allowedOrigins = [process.env.FRONTEND_ORIGIN, 'http://localhost:8000', 'http://127.0.0.1:8000'].filter(Boolean);
    const allowed = allowedOrigins.includes(req.headers.origin) ? req.headers.origin : null;
    if (allowed && req.headers.origin === allowed) {
      res.setHeader('Access-Control-Allow-Origin', allowed);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      res.setHeader('Access-Control-Allow-Methods', 'GET,PUT,DELETE,POST,PATCH,OPTIONS');
    }
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  });

  const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false });
  const writeLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 120, standardHeaders: 'draft-8', legacyHeaders: false });
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const upload = multer({
    dest: UPLOAD_DIR,
    limits: { fileSize: MAX_UPLOAD_SIZE, files: 1 },
    fileFilter: (_req, file, callback) => {
      callback(null, ['application/pdf', 'image/jpeg', 'image/png'].includes(file.mimetype));
    }
  });

  function audit(userId, action, resource, metadata = {}) {
    if (!db) return;
    db.collection('audit_log').insertOne({
      user_id: userId || null,
      action,
      resource,
      metadata,
      created_at: new Date().toISOString()
    }).catch((err) => console.error('Audit log failed:', err.message));
  }

  function issueSession(user) {
    return jwt.sign({ sub: user.id, role: user.role }, jwtSecret, { expiresIn: '8h', issuer: 'satyalancana-portal' });
  }

  async function auth(req, res, next) {
    const token = req.cookies[cookieName];
    if (!token) return res.status(401).json({ error: 'Authentication required' });
    try {
      const claims = jwt.verify(token, jwtSecret, { issuer: 'satyalancana-portal' });
      const user = await db.collection('users').findOne({ id: claims.sub });
      if (!user) return res.status(401).json({ error: 'Session user not found' });
      req.user = user;
      next();
    } catch {
      return res.status(401).json({ error: 'Invalid or expired session' });
    }
  }

  function requireRole(role) {
    return (req, res, next) => (req.user.role === role ? next() : res.status(403).json({ error: 'Forbidden' }));
  }

  function sanitizeSubmissionPayload(input = {}) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) return {};
    return Object.fromEntries(
      Object.entries(input).filter(([key]) => !RESERVED_INPUT_FIELDS.has(key))
    );
  }

  function validatePayload(input, status) {
    const normalized = sanitizeSubmissionPayload(input);
    if (!normalized || typeof normalized !== 'object' || Array.isArray(normalized)) return ['Payload must be an object'];
    const unknown = Object.keys(normalized).filter((key) => !FIELD_NAMES.includes(key));
    if (unknown.length) return [`Unknown fields: ${unknown.join(', ')}`];
    const errors = [];
    for (const field of FIELD_NAMES) {
      if (normalized[field] === undefined || normalized[field] === null || normalized[field] === '') continue;
      if (typeof normalized[field] !== 'string' && field !== 'f_kepres_thn') errors.push(`${field} must be text`);
      if (String(normalized[field]).length > MAX_TEXT_LENGTH) errors.push(`${field} is too long`);
    }
    if (normalized.f_nip && !/^\d{18}$/.test(String(normalized.f_nip))) errors.push('f_nip must contain exactly 18 digits');
    if (normalized.f_jenis && !['10', '20', '30'].includes(String(normalized.f_jenis))) errors.push('f_jenis is invalid');
    if (normalized.f_kepres_jenis && !['10', '20'].includes(String(normalized.f_kepres_jenis))) errors.push('f_kepres_jenis is invalid');
    if (normalized.f_kepres_hilang && !['ya', 'tidak'].includes(String(normalized.f_kepres_hilang))) errors.push('f_kepres_hilang is invalid');
    for (const field of ['f_tgllahir', 'f_pangkat_tmt', 'f_sk_cpns_tmt', 'f_jabatan_tmt', 'f_skcpns_tgl', 'f_skpkt_tgl', 'f_skjab_tgl']) {
      if (normalized[field] && !/^\d{4}-\d{2}-\d{2}$/.test(String(normalized[field]))) errors.push(`${field} must be YYYY-MM-DD`);
    }
    if (
      normalized.f_kepres_thn !== undefined &&
      normalized.f_kepres_thn !== '' &&
      (!/^\d{4}$/.test(String(normalized.f_kepres_thn)) || Number(normalized.f_kepres_thn) < 1970 || Number(normalized.f_kepres_thn) > 2026)
    ) {
      errors.push('f_kepres_thn is invalid');
    }
    if (status === 'submitted') {
      for (const field of REQUIRED_FIELDS) if (!normalized[field]) errors.push(`${field} is required when submitted`);
      if (requiresKeppresCopy(normalized) && !normalized.f_keppres_file) {
        errors.push('f_keppres_file is required for a second issuance request');
      }
      if (requiresKeppresCopy(normalized)) {
        for (const field of ['f_kepres_no', 'f_kepres_thn', 'f_kepres_jenis']) {
          if (!normalized[field]) errors.push(`${field} is required for a second issuance request`);
        }
      }
    }
    return errors;
  }

  function publicUser(user) {
    return { id: user.id, nip: user.nip, name: user.name, role: user.role, unit_kerja: user.unit_kerja };
  }

  function formatSubmission(doc) {
    const data = { ...(doc.payload || {}) };
    data.status = doc.status;
    data.updatedAt = Date.parse(doc.updated_at);
    data.jenis_usulan = normalizeJenisUsulan(data);
    const attachments = ATTACHMENT_FIELDS
      .filter(([field]) => data[field])
      .map(([field, label]) => ({
        field,
        label,
        name: data[field],
        url: doc.attachments?.[field] ? `/api/submissions/${doc.id || doc._id}/files/${field}` : null
      }));
    return {
      id: doc.id || doc._id,
      data,
      attachments,
      created_at: doc.created_at,
      updated_at: doc.updated_at,
      is_demo: Boolean(doc.is_demo),
      review_status: REVIEW_STATUSES.has(doc.review_status) ? doc.review_status : 'terkirim',
      review_note: doc.review_note || '',
      reviewed_at: doc.reviewed_at || null
    };
  }

  // Healthcheck endpoint
  app.get('/healthz', (_req, res) => res.json({ ok: true, database: 'mongodb' }));

  // Auth: Login
  app.post('/api/auth/login', loginLimiter, async (req, res) => {
    const role = req.body && req.body.role;
    const userId = req.body && req.body.userId;
    if (userId && typeof userId !== 'string') return res.status(400).json({ error: 'Akun demo tidak valid' });
    if (!userId && !['pengaju', 'admin'].includes(role)) return res.status(400).json({ error: 'Peran tidak valid' });

    const user = userId
      ? await db.collection('users').findOne({ id: userId, role: 'pengaju', is_demo: true })
      : await db.collection('users').findOne({ role });
    if (!user) return res.status(404).json({ error: 'Pengguna untuk peran ini tidak ditemukan' });

    const token = issueSession(user);
    res.cookie(cookieName, token, {
      httpOnly: true,
      sameSite: 'strict',
      secure: isProduction,
      maxAge: 8 * 60 * 60 * 1000,
      path: '/'
    });
    audit(user.id, 'login', 'session', { provider: 'mongodb' });
    res.json({ user: publicUser(user) });
  });

  // Auth: Logout
  app.post('/api/auth/logout', auth, async (req, res) => {
    audit(req.user.id, 'logout', 'session');
    res.clearCookie(cookieName, { httpOnly: true, sameSite: 'strict', secure: isProduction, path: '/' });
    res.status(204).end();
  });

  // Auth: Current Session
  app.get('/api/me', auth, (req, res) => res.json({ user: publicUser(req.user) }));

  // Pengaju: Get current user submission
  app.get('/api/submissions/me', auth, async (req, res) => {
    try {
      const rows = await db.collection('submissions').find({ owner_user_id: req.user.id }).sort({ updated_at: -1 }).limit(1).toArray();
      const row = rows[0] || null;
      audit(req.user.id, 'read', 'submissions/me');
      res.json(row ? formatSubmission(row) : null);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Unable to load submission' });
    }
  });

  // Pengaju: List their finalized proposals and individual letter review states.
  app.get('/api/submissions/mine', auth, async (req, res) => {
    if (req.user.role !== 'pengaju') return res.status(403).json({ error: 'Only pengaju can view their submissions' });
    try {
      const rows = await db.collection('submissions')
        .find({ owner_user_id: req.user.id, status: 'submitted' })
        .sort({ updated_at: -1 })
        .limit(100)
        .toArray();
      audit(req.user.id, 'read', 'submissions/mine', { count: rows.length });
      res.json(rows.map(formatSubmission));
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Unable to load your submissions' });
    }
  });

  // Pengaju: Update the current draft, or promote it on final submission.
  app.put('/api/submissions/me', auth, writeLimiter, async (req, res) => {
    const status = req.body && req.body.status === 'submitted' ? 'submitted' : 'draft';
    const payload = sanitizeSubmissionPayload(req.body);
    delete payload.status;
    delete payload.updatedAt;

    const errors = validatePayload(payload, status);
    if (errors.length) return res.status(422).json({ error: 'Validation failed', fields: errors });

    const now = new Date().toISOString();
    try {
      const submissions = db.collection('submissions');
      const latestRows = await submissions.find({ owner_user_id: req.user.id }).sort({ updated_at: -1 }).limit(1).toArray();
      const latest = latestRows[0] || null;
      if (status === 'submitted' && requiresKeppresCopy(payload) && !latest?.attachments?.f_keppres_file) {
        return res.status(422).json({ error: 'Validation failed', fields: ['Salinan Keppres sebelumnya yang dilegalisasi wajib diunggah'] });
      }
      const samePayload = latest && JSON.stringify(latest.payload || {}) === JSON.stringify(payload);

      if (latest?.status === 'draft') {
        await submissions.updateOne(
          latest.id ? { id: latest.id } : { _id: latest._id },
          { $set: {
            payload,
            status,
            updated_at: now,
            ...(status === 'submitted' ? { review_status: 'terkirim', review_note: '', reviewed_at: null, reviewed_by: null } : {})
          } }
        );
      } else if (!(latest?.status === 'submitted' && samePayload)) {
        await submissions.insertOne({
          id: crypto.randomUUID(),
          owner_user_id: req.user.id,
          payload,
          attachments: latest?.status === 'draft' ? (latest.attachments || {}) : {},
          status,
          ...(status === 'submitted' ? { review_status: 'terkirim', review_note: '', reviewed_at: null, reviewed_by: null } : {}),
          updated_at: now,
          created_at: now
        });
      }

      audit(req.user.id, 'write', 'submissions/me', { status });
      const savedRows = await submissions.find({ owner_user_id: req.user.id }).sort({ updated_at: -1 }).limit(1).toArray();
      res.json(formatSubmission(savedRows[0] || latest));
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Unable to save submission' });
    }
  });

  // Pengaju: Upload an attachment and persist its metadata with the submission.
  app.post('/api/submissions/me/files/:field', auth, writeLimiter, (req, res) => {
    if (req.user.role !== 'pengaju') return res.status(403).json({ error: 'Only pengaju can upload files' });
    if (!isAttachmentField(req.params.field)) return res.status(400).json({ error: 'Attachment field is invalid' });

    upload.single('file')(req, res, async (uploadError) => {
      if (uploadError) return res.status(422).json({ error: 'File must be a PDF, JPG, or PNG up to 10 MB' });
      if (!req.file) return res.status(422).json({ error: 'A file is required' });

      try {
        const now = new Date().toISOString();
        const latestRows = await db.collection('submissions').find({ owner_user_id: req.user.id }).sort({ updated_at: -1 }).limit(1).toArray();
        const latest = latestRows[0] || null;
        const existingDraft = latest?.status === 'draft' ? latest : null;
        const payload = { ...(latest?.payload || {}), [req.params.field]: req.file.originalname };
        const attachments = { ...(latest?.attachments || {}) };
        const previous = attachments[req.params.field];
        if (existingDraft && previous?.storageName) fs.rmSync(path.join(UPLOAD_DIR, previous.storageName), { force: true });
        attachments[req.params.field] = {
          storageName: path.basename(req.file.filename),
          originalName: req.file.originalname,
          mimeType: req.file.mimetype,
          size: req.file.size
        };

        if (existingDraft) {
          await db.collection('submissions').updateOne(
            existingDraft.id ? { id: existingDraft.id } : { _id: existingDraft._id },
            { $set: { payload, attachments, updated_at: now } }
          );
        } else {
          await db.collection('submissions').insertOne({
            id: crypto.randomUUID(),
            owner_user_id: req.user.id,
            payload,
            attachments,
            status: 'draft',
            updated_at: now,
            created_at: now
          });
        }

        audit(req.user.id, 'write', 'submissions/me/file', { field: req.params.field });
        const latestResult = await db.collection('submissions').find({ owner_user_id: req.user.id }).sort({ updated_at: -1 }).limit(1).toArray();
        res.json(formatSubmission(latestResult[0]));
      } catch (err) {
        fs.rmSync(req.file.path, { force: true });
        console.error(err);
        res.status(500).json({ error: 'Unable to save uploaded file' });
      }
    });
  });

  // Admin or owning pengaju: View a persisted attachment.
  app.get('/api/submissions/:submissionId/files/:field', auth, async (req, res) => {
    if (!isAttachmentField(req.params.field)) return res.status(400).json({ error: 'Attachment field is invalid' });
    try {
      const submission = await db.collection('submissions').findOne({ id: req.params.submissionId });
      if (!submission) return res.status(404).json({ error: 'Submission not found' });
      if (req.user.role === 'admin' && submission.status !== 'submitted') return res.status(404).json({ error: 'Submission not found' });
      if (req.user.role !== 'admin' && submission.owner_user_id !== req.user.id) return res.status(403).json({ error: 'Forbidden' });
      const attachment = submission.attachments?.[req.params.field];
      if (!attachment) return res.status(404).json({ error: 'File not found' });
      const filePath = path.join(UPLOAD_DIR, path.basename(attachment.storageName));
      if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'File not found on server' });
      audit(req.user.id, 'read', 'submissions/file', { field: req.params.field });
      res.type(attachment.mimeType).sendFile(filePath);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Unable to load file' });
    }
  });

  // Pengaju: Delete submission
  app.post('/api/submissions/me/new', auth, writeLimiter, async (req, res) => {
    if (req.user.role !== 'pengaju') return res.status(403).json({ error: 'Only pengaju can start a submission' });
    try {
      const submissions = db.collection('submissions');
      const latestRows = await submissions.find({ owner_user_id: req.user.id }).sort({ updated_at: -1 }).limit(1).toArray();
      const latest = latestRows[0];
      if (latest?.status === 'draft') {
        Object.values(latest.attachments || {}).forEach((attachment) => {
          if (attachment.storageName) fs.rmSync(path.join(UPLOAD_DIR, path.basename(attachment.storageName)), { force: true });
        });
        await submissions.deleteOne(latest.id ? { id: latest.id } : { _id: latest._id });
      }

      const now = new Date().toISOString();
      const draft = {
        id: crypto.randomUUID(),
        owner_user_id: req.user.id,
        payload: {},
        attachments: {},
        status: 'draft',
        updated_at: now,
        created_at: now
      };
      await submissions.insertOne(draft);
      audit(req.user.id, 'create', 'submissions/me/new-draft');
      res.status(201).json(formatSubmission(draft));
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Unable to start a new submission' });
    }
  });

  app.delete('/api/submissions/me', auth, writeLimiter, async (req, res) => {
    try {
      const drafts = await db.collection('submissions').find({ owner_user_id: req.user.id, status: 'draft' }).toArray();
      drafts.forEach((draft) => Object.values(draft.attachments || {}).forEach((attachment) => {
        if (attachment.storageName) fs.rmSync(path.join(UPLOAD_DIR, path.basename(attachment.storageName)), { force: true });
      }));
      await db.collection('submissions').deleteMany({ owner_user_id: req.user.id, status: 'draft' });
      audit(req.user.id, 'delete', 'submissions/me');
      res.status(204).end();
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Unable to delete submission' });
    }
  });

  // Admin: Get all submissions
  app.get('/api/submissions', auth, requireRole('admin'), async (req, res) => {
    try {
      const rows = await db.collection('submissions').find({ status: 'submitted' }).sort({ updated_at: -1 }).limit(500).toArray();
      audit(req.user.id, 'read', 'submissions', { count: rows.length, query: req.query });
      res.json(rows.map(formatSubmission));
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Unable to load submissions' });
    }
  });

  // Admin: Update review state while preserving finalized submission status.
  app.patch('/api/submissions/:submissionId/review-status', auth, requireRole('admin'), writeLimiter, async (req, res) => {
    const reviewStatus = String(req.body?.review_status || '').trim();
    const reviewNote = String(req.body?.review_note || '').trim();
    if (!REVIEW_STATUSES.has(reviewStatus)) {
      return res.status(422).json({ error: 'Status review harus Terkirim, Pending, atau Ditolak.' });
    }
    if (reviewStatus === 'ditolak' && !reviewNote) {
      return res.status(422).json({ error: 'Alasan penolakan wajib diisi.' });
    }

    try {
      const submissions = db.collection('submissions');
      const existing = await submissions.findOne({ id: req.params.submissionId, status: 'submitted' });
      if (!existing) return res.status(404).json({ error: 'Submission not found' });

      const now = new Date().toISOString();
      const note = reviewStatus === 'terkirim' ? '' : reviewNote;
      await submissions.updateOne(
        { id: existing.id },
        { $set: {
          review_status: reviewStatus,
          review_note: note,
          reviewed_at: reviewStatus === 'terkirim' ? null : now,
          reviewed_by: reviewStatus === 'terkirim' ? null : req.user.id,
          updated_at: now
        } }
      );
      audit(req.user.id, 'review_status', 'submissions', {
        submissionId: existing.id,
        status: reviewStatus,
        note
      });
      res.json(formatSubmission(await submissions.findOne({ id: existing.id })));
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Unable to update review status' });
    }
  });

  const adminUpload = multer({
    dest: UPLOAD_DIR,
    limits: { fileSize: MAX_UPLOAD_SIZE, files: ATTACHMENT_FIELDS.length },
    fileFilter: (_req, file, callback) => {
      callback(null, ['application/pdf', 'image/jpeg', 'image/png'].includes(file.mimetype));
    }
  });
  const adminAttachmentUpload = adminUpload.fields(ATTACHMENT_FIELDS.map(([field]) => ({ name: field, maxCount: 1 })));
  const removeUploadedFiles = (files = {}) => {
    Object.values(files).flat().forEach((file) => fs.rmSync(file.path, { force: true }));
  };

  // Admin: Create a finalized submission.
  app.post('/api/submissions', auth, requireRole('admin'), writeLimiter, (req, res) => {
    adminAttachmentUpload(req, res, async (uploadError) => {
      if (uploadError) return res.status(422).json({ error: 'File must be a PDF, JPG, or PNG up to 10 MB' });
      const files = req.files || {};
      const payload = sanitizeSubmissionPayload(req.body || {});
      delete payload.status;
      delete payload.updatedAt;

      const attachments = {};
      for (const [field] of ATTACHMENT_FIELDS) {
        const file = files[field]?.[0];
        if (file) {
          payload[field] = file.originalname;
          attachments[field] = {
            storageName: path.basename(file.filename),
            originalName: file.originalname,
            mimeType: file.mimetype,
            size: file.size
          };
        } else {
          delete payload[field];
        }
      }

      const errors = validatePayload(payload, 'submitted');
      if (requiresKeppresCopy(payload) && !attachments.f_keppres_file) {
        errors.push('Salinan Keppres sebelumnya yang dilegalisasi wajib diunggah');
      }
      if (errors.length) {
        removeUploadedFiles(files);
        return res.status(422).json({ error: 'Validation failed', fields: errors });
      }

      const now = new Date().toISOString();
      const submission = {
        id: crypto.randomUUID(),
        owner_user_id: null,
        created_by: req.user.id,
        payload,
        attachments,
        status: 'submitted',
        review_status: 'terkirim',
        review_note: '',
        reviewed_at: null,
        reviewed_by: null,
        updated_at: now,
        created_at: now
      };

      try {
        await db.collection('submissions').insertOne(submission);
        audit(req.user.id, 'create', 'submissions', { submissionId: submission.id });
        res.status(201).json(formatSubmission(submission));
      } catch (err) {
        removeUploadedFiles(files);
        console.error(err);
        res.status(500).json({ error: 'Unable to create submission' });
      }
    });
  });

  // Admin: Update a finalized submission.
  app.put('/api/submissions/:submissionId', auth, requireRole('admin'), writeLimiter, (req, res) => {
    adminAttachmentUpload(req, res, async (uploadError) => {
      if (uploadError) return res.status(422).json({ error: 'File must be a PDF, JPG, or PNG up to 10 MB' });
      const files = req.files || {};

      try {
        const submissions = db.collection('submissions');
        const existing = await submissions.findOne({ id: req.params.submissionId, status: 'submitted' });
        if (!existing) {
          removeUploadedFiles(files);
          return res.status(404).json({ error: 'Submission not found' });
        }

        const payload = { ...(existing.payload || {}), ...sanitizeSubmissionPayload(req.body || {}) };
        delete payload.status;
        delete payload.updatedAt;
        const attachments = { ...(existing.attachments || {}) };
        const replacedFiles = [];

        for (const [field] of ATTACHMENT_FIELDS) {
          const file = files[field]?.[0];
          if (!file) continue;
          const previous = attachments[field];
          if (previous?.storageName) replacedFiles.push(previous.storageName);
          payload[field] = file.originalname;
          attachments[field] = {
            storageName: path.basename(file.filename),
            originalName: file.originalname,
            mimeType: file.mimetype,
            size: file.size
          };
        }

        const errors = validatePayload(payload, 'submitted');
        if (requiresKeppresCopy(payload) && !attachments.f_keppres_file) {
          errors.push('Salinan Keppres sebelumnya yang dilegalisasi wajib tersedia');
        }
        if (errors.length) {
          removeUploadedFiles(files);
          return res.status(422).json({ error: 'Validation failed', fields: errors });
        }

        const updatedAt = new Date().toISOString();
        await submissions.updateOne(
          { id: existing.id },
          { $set: { payload, attachments, updated_at: updatedAt } }
        );
        replacedFiles.forEach((storageName) => fs.rmSync(path.join(UPLOAD_DIR, path.basename(storageName)), { force: true }));
        audit(req.user.id, 'update', 'submissions', { submissionId: existing.id });
        const updated = await submissions.findOne({ id: existing.id });
        res.json(formatSubmission(updated));
      } catch (err) {
        removeUploadedFiles(files);
        console.error(err);
        res.status(500).json({ error: 'Unable to update submission' });
      }
    });
  });

  // Admin: Delete a finalized submission and its uploaded files.
  app.delete('/api/submissions/:submissionId', auth, requireRole('admin'), writeLimiter, async (req, res) => {
    try {
      const submissions = db.collection('submissions');
      const existing = await submissions.findOne({ id: req.params.submissionId, status: 'submitted' });
      if (!existing) return res.status(404).json({ error: 'Submission not found' });

      await submissions.deleteOne({ id: existing.id });
      Object.values(existing.attachments || {}).forEach((attachment) => {
        if (attachment.storageName) {
          fs.rmSync(path.join(UPLOAD_DIR, path.basename(attachment.storageName)), { force: true });
        }
      });
      audit(req.user.id, 'delete', 'submissions', { submissionId: existing.id });
      res.status(204).end();
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Unable to delete submission' });
    }
  });

  // Admin: Audit export
  app.post('/api/audit/export', auth, requireRole('admin'), (req, res) => {
    audit(req.user.id, 'export', String((req.body && req.body.resource) || 'submissions'), {
      format: (req.body && req.body.format) || 'csv'
    });
    res.status(204).end();
  });

  // Document Generator: DRH DOCX
  app.post('/api/documents/drh', auth, async (req, res) => {
    if (req.user.role !== 'pengaju') return res.status(403).json({ error: 'Only pengaju can generate this document' });
    const data = sanitizeSubmissionPayload(req.body || {});
    const errors = validatePayload(data, 'draft');
    if (errors.length) return res.status(422).json({ error: 'Validation failed', fields: errors });

    const fmtDateDrh = (v) => {
      if (!v) return '.....................';
      try {
        return new Date(v + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
      } catch { return v; }
    };
    const cell = (text) => new TableCell({ children: [new Paragraph(String(text || '.....................'))] });
    const rows = [
      ['Nama Lengkap', data.f_nama],
      ['NIP', data.f_nip],
      ['NIP Lama', data.f_nip_lama || 'Tidak ada'],
      ['Tempat, Tanggal Lahir', `${data.f_tempat_lahir || '.....................'}, ${fmtDateDrh(data.f_tgllahir)}`],
      ['Jenis Kelamin', data.f_jenis_kelamin],
      ['Pendidikan Terakhir', data.f_pendidikan],
      ['Jurusan', data.f_jurusan],
      ['Pangkat', data.f_pangkat],
      ['Golongan / Ruang', data.f_golongan_ruang || data.f_golongan],
      ['TMT Pangkat / Golongan', fmtDateDrh(data.f_pangkat_tmt)],
      ['Jabatan Terakhir', data.f_jabatan_terakhir || data.f_jabatan],
      ['TMT Jabatan Terakhir', fmtDateDrh(data.f_jabatan_tmt)],
      ['Unit Kerja / Satker', data.f_satker],
      ['TMT SK CPNS', fmtDateDrh(data.f_sk_cpns_tmt)],
      ['Jenis Usulan Satyalancana', data.f_jenis ? `${data.f_jenis} Tahun` : ''],
      ['Tanda Kehormatan Sebelumnya', data.f_keppres_lama],
      ['Hukuman Disiplin', data.f_hukuman_disiplin],
      ['Cuti di Luar Tanggungan Negara', data.f_cltn],
    ];

    const doc = new Document({
      sections: [
        {
          children: [
            new Paragraph({
              children: [new TextRun({ text: 'KEMENTERIAN AGRARIA DAN TATA RUANG/BADAN PERTANAHAN NASIONAL', bold: true })]
            }),
            new Paragraph({
              children: [new TextRun({ text: 'DAFTAR RIWAYAT HIDUP', bold: true, underline: {} })]
            }),
            new Table({
              width: { size: 100, type: WidthType.PERCENTAGE },
              rows: rows.map(([label, value]) => new TableRow({ children: [cell(label), cell(value)] }))
            }),
            new Paragraph(
              'Demikian daftar riwayat hidup ini dibuat dengan sebenarnya untuk kelengkapan usul tanda kehormatan Satyalancana Karya Satya.'
            )
          ]
        }
      ]
    });

    const buffer = await Packer.toBuffer(doc);
    audit(req.user.id, 'generate', 'documents/drh');
    res
      .type('application/vnd.openxmlformats-officedocument.wordprocessingml.document')
      .set('Content-Disposition', `attachment; filename="lampiran-drh-${data.f_nip || 'draft'}.docx"`)
      .send(buffer);
  });

  // Config endpoints – deadline management
  app.get('/api/config/deadline', async (req, res) => {
    try {
      const doc = await db.collection(DATABASE_COLLECTIONS.appConfig).findOne({ key: 'deadline' });
      if (!doc) return res.status(404).json({ error: 'Deadline not set' });
      res.json({ deadline: doc.value });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Unable to fetch deadline' });
    }
  });

  app.put('/api/config/deadline', auth, async (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
    const { deadline } = req.body;
    if (!deadline) return res.status(400).json({ error: 'Missing deadline' });
    const iso = new Date(deadline).toISOString();
    if (isNaN(Date.parse(deadline))) return res.status(400).json({ error: 'Invalid date format' });
    try {
      await db.collection(DATABASE_COLLECTIONS.appConfig).updateOne(
        { key: 'deadline' },
        { $set: { value: iso, updated_at: new Date().toISOString() } },
        { upsert: true }
      );
      audit(req.user.id, 'update', 'config/deadline', { deadline: iso });
      res.json({ deadline: iso });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Unable to update deadline' });
    }
  });

  app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  });

  app.locals.db = db;
  return app;
}

/**
 * Connect to MongoDB instance and initialize indexes and default data.
 */
async function connectDb(uri, dbName = 'satyalancana') {
  const mongoUri = uri || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/satyalancana';
  const client = new MongoClient(mongoUri);
  await client.connect();
  const db = client.db(process.env.MONGODB_DB_NAME || dbName);
  await initDb(db);
  if (process.env.NODE_ENV !== 'production') {
    await seedDemoPengajuSubmissions(db);
    await seedDemoPengajuLogins(db);
  }
  return { client, db };
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3001);
  connectDb()
    .then(({ db }) => {
      const app = createApp({ db });
      app.listen(port, () => console.log(`Satyalancana API (MongoDB) listening on http://localhost:${port}`));
    })
    .catch((err) => {
      console.error('Fatal: Failed to connect to MongoDB:', err.message);
      process.exit(1);
    });
}

module.exports = { createApp, initDb, connectDb, createInMemoryMongo, FIELD_NAMES, DATABASE_COLLECTIONS };
