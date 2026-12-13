const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const request = require('supertest');
const { createApp, initDb, createInMemoryMongo } = require('../server');

function binaryParser(response, callback) {
  const chunks = [];
  response.on('data', (chunk) => chunks.push(chunk));
  response.on('end', () => callback(null, Buffer.concat(chunks)));
}

async function createTestApp() {
  const db = createInMemoryMongo();
  await initDb(db);
  return createApp({ db, jwtSecret: 'test-secret' });
}

function login(app, role) {
  return request(app).post('/api/auth/login').send({ role });
}

function completeSubmission(overrides = {}) {
  return {
    f_nama: 'Satu',
    f_tempat_lahir: 'Jakarta',
    f_tgllahir: '1990-01-02',
    f_nip: '123456789012345678',
    f_jenis_kelamin: 'Pria',
    f_pendidikan: 'S1',
    f_jurusan: 'Hukum',
    f_ijazah_file: 'ijazah.pdf',
    f_pangkat: 'Penata',
    f_golongan_ruang: 'III/c',
    f_pangkat_tmt: '2020-01-01',
    f_sk_pangkat_file: 'sk-pangkat.pdf',
    f_sk_cpns_file: 'sk-cpns.pdf',
    f_sk_cpns_tmt: '2010-01-01',
    f_jabatan_terakhir: 'Kepala Seksi',
    f_jabatan_tmt: '2021-01-01',
    f_sk_jabatan_file: 'sk-jabatan.jpg',
    f_keppres_lama: 'Keppres 1/2020',
    f_hukuman_disiplin: 'Tidak ada',
    f_cltn: 'Tidak ada',
    ...overrides
  };
}

test('healthz endpoint reports mongodb as active database', async () => {
  const app = await createTestApp();
  const res = await request(app).get('/healthz');
  assert.equal(res.status, 200);
  assert.equal(res.body.ok, true);
  assert.equal(res.body.database, 'mongodb');
});

test('pengaju sessions are denied access to the admin collection', async () => {
  const app = await createTestApp();
  const agent = request.agent(app);
  const loginResponse = await login(app, 'pengaju');
  assert.equal(loginResponse.status, 200);
  assert.equal(loginResponse.body.user.role, 'pengaju');

  const response = await agent
    .post('/api/auth/login')
    .send({ role: 'pengaju' });
  assert.equal(response.status, 200);

  const forbidden = await agent.get('/api/submissions');
  assert.equal(forbidden.status, 403);
});

test('admin cannot list an applicant draft', async () => {
  const app = await createTestApp();
  const pengaju = request.agent(app);
  await pengaju.post('/api/auth/login').send({ role: 'pengaju' });

  const saved = await pengaju.put('/api/submissions/me').send({ f_nama: 'Satu', f_nip: '123456789012345678', status: 'draft' });
  assert.equal(saved.status, 200);
  assert.equal(saved.body.data.f_nama, 'Satu');

  const admin = request.agent(app);
  await admin.post('/api/auth/login').send({ role: 'admin' });
  const list = await admin.get('/api/submissions');
  assert.equal(list.status, 200);
  assert.equal(list.body.length, 0);
});

test('admin can create, update, and delete finalized submissions', async () => {
  const app = await createTestApp();
  const admin = request.agent(app);
  await admin.post('/api/auth/login').send({ role: 'admin' });
  const pengaju = request.agent(app);
  await pengaju.post('/api/auth/login').send({ role: 'pengaju' });

  const denied = await pengaju.post('/api/submissions').send(completeSubmission());
  assert.equal(denied.status, 403);

  let createRequest = admin.post('/api/submissions');
  const payload = completeSubmission();
  const fileFields = ['f_ijazah_file', 'f_sk_cpns_file', 'f_sk_pangkat_file', 'f_sk_jabatan_file'];
  for (const [field, value] of Object.entries(payload)) {
    if (!fileFields.includes(field)) createRequest = createRequest.field(field, String(value));
  }
  for (const field of fileFields) {
    createRequest = createRequest.attach(field, Buffer.from('%PDF-1.4 test'), {
      filename: `${field}.pdf`,
      contentType: 'application/pdf'
    });
  }

  const created = await createRequest;
  assert.equal(created.status, 201, JSON.stringify(created.body));
  assert.equal(created.body.data.status, 'submitted');
  assert.equal(created.body.attachments.length, 4);

  const updated = await admin.put(`/api/submissions/${created.body.id}`).send({
    ...payload,
    f_nama: 'Nama Diperbarui',
    status: 'submitted'
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.data.f_nama, 'Nama Diperbarui');
  assert.equal(updated.body.attachments.length, 4);

  const listed = await admin.get('/api/submissions');
  assert.equal(listed.body.length, 1);
  assert.equal(listed.body[0].data.f_nama, 'Nama Diperbarui');

  const deleted = await admin.delete(`/api/submissions/${created.body.id}`);
  assert.equal(deleted.status, 204);
  const afterDelete = await admin.get('/api/submissions');
  assert.equal(afterDelete.body.length, 0);
  const missingFile = await admin.get(created.body.attachments[0].url);
  assert.equal(missingFile.status, 404);
});

test('draft saves update one record and only final submission is listed for admin', async () => {
  const app = await createTestApp();
  const pengaju = request.agent(app);
  await pengaju.post('/api/auth/login').send({ role: 'pengaju' });

  await pengaju.put('/api/submissions/me').send({ f_nama: 'Draf awal', status: 'draft' });
  await pengaju.put('/api/submissions/me').send({ f_nama: 'Draf terbaru', status: 'draft' });

  const admin = request.agent(app);
  await admin.post('/api/auth/login').send({ role: 'admin' });
  const hiddenDrafts = await admin.get('/api/submissions');
  assert.equal(hiddenDrafts.status, 200);
  assert.equal(hiddenDrafts.body.length, 0);

  const submitted = await pengaju.put('/api/submissions/me').send(completeSubmission({ status: 'submitted' }));
  assert.equal(submitted.status, 200);
  assert.equal(submitted.body.data.status, 'submitted');

  const visibleSubmission = await admin.get('/api/submissions');
  assert.equal(visibleSubmission.body.length, 1);
  assert.equal(visibleSubmission.body[0].data.status, 'submitted');

  await pengaju.put('/api/submissions/me').send(completeSubmission({ status: 'draft' }));
  const currentAfterLateAutosave = await pengaju.get('/api/submissions/me');
  assert.equal(currentAfterLateAutosave.body.data.status, 'submitted');

  await pengaju.put('/api/submissions/me').send({ f_nama: 'Draf baru', status: 'draft' });
  const currentDraft = await pengaju.get('/api/submissions/me');
  assert.equal(currentDraft.body.data.f_nama, 'Draf baru');
  assert.equal(currentDraft.body.data.status, 'draft');
  const adminStillSeesFinal = await admin.get('/api/submissions');
  assert.equal(adminStillSeesFinal.body.length, 1);
  assert.equal(adminStillSeesFinal.body[0].data.f_nama, 'Satu');
});

test('pengaju can create multiple submission records with the same owner', async () => {
  const app = await createTestApp();
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({ role: 'pengaju' });

  const first = await agent.put('/api/submissions/me').send({
    f_nama: 'Satu',
    f_tempat_lahir: 'Jakarta',
    f_tgllahir: '1990-01-02',
    f_nip: '123456789012345678',
    f_jenis_kelamin: 'Pria',
    f_pendidikan: 'S1',
    f_jurusan: 'Hukum',
    f_pangkat: 'Penata',
    f_golongan_ruang: 'III/c',
    f_pangkat_tmt: '2020-01-01',
    f_sk_pangkat_file: 'sk-pangkat.pdf',
    f_sk_cpns_file: 'sk-cpns.pdf',
    f_sk_cpns_tmt: '2010-01-01',
    f_jabatan_terakhir: 'Kepala Seksi',
    f_jabatan_tmt: '2021-01-01',
    f_sk_jabatan_file: 'sk-jabatan.jpg',
    f_keppres_lama: 'Keppres 1/2020',
    f_hukuman_disiplin: 'Tidak ada',
    f_cltn: 'Tidak ada',
    status: 'submitted'
  });
  assert.equal(first.status, 200);
  assert.equal(first.body.data.f_nama, 'Satu');

  const second = await agent.put('/api/submissions/me').send({
    f_nama: 'Dua',
    f_tempat_lahir: 'Bandung',
    f_tgllahir: '1991-02-03',
    f_nip: '223456789012345678',
    f_jenis_kelamin: 'Wanita',
    f_pendidikan: 'S2',
    f_jurusan: 'Administrasi',
    f_pangkat: 'Pembina',
    f_golongan_ruang: 'IV/a',
    f_pangkat_tmt: '2021-02-01',
    f_sk_pangkat_file: 'sk-pangkat-2.pdf',
    f_sk_cpns_file: 'sk-cpns-2.pdf',
    f_sk_cpns_tmt: '2011-02-01',
    f_jabatan_terakhir: 'Kepala Bidang',
    f_jabatan_tmt: '2022-02-01',
    f_sk_jabatan_file: 'sk-jabatan-2.jpg',
    f_keppres_lama: 'Keppres 2/2021',
    f_hukuman_disiplin: 'Tidak ada',
    f_cltn: 'Tidak ada',
    status: 'submitted'
  });
  assert.equal(second.status, 200);
  assert.equal(second.body.data.f_nama, 'Dua');

  const latest = await agent.get('/api/submissions/me');
  assert.equal(latest.status, 200);
  assert.equal(latest.body.data.f_nama, 'Dua');

  const admin = request.agent(app);
  await admin.post('/api/auth/login').send({ role: 'admin' });
  const list = await admin.get('/api/submissions');
  assert.equal(list.status, 200);
  assert.equal(list.body.length, 2);
  assert.deepEqual(list.body.map((item) => item.data.f_nama).sort(), ['Dua', 'Satu']);
});

test('admin cannot list attachment metadata from a draft', async () => {
  const app = await createTestApp();
  const pengaju = request.agent(app);
  await pengaju.post('/api/auth/login').send({ role: 'pengaju' });

  await pengaju.put('/api/submissions/me').send({
    f_nama: 'Satu',
    f_ijazah_file: 'ijazah.pdf',
    f_sk_cpns_file: 'sk-cpns.pdf',
    status: 'draft'
  });

  const admin = request.agent(app);
  await admin.post('/api/auth/login').send({ role: 'admin' });
  const response = await admin.get('/api/submissions');

  assert.equal(response.status, 200);
  assert.equal(response.body.length, 0);
});

test('pengaju can upload a PDF and admin can view it', async () => {
  const app = await createTestApp();
  const pengaju = request.agent(app);
  await pengaju.post('/api/auth/login').send({ role: 'pengaju' });

  const uploaded = await pengaju
    .post('/api/submissions/me/files/f_ijazah_file')
    .attach('file', Buffer.from('%PDF-1.4 test'), { filename: 'ijazah.pdf', contentType: 'application/pdf' });
  assert.equal(uploaded.status, 200);
  assert.equal(uploaded.body.attachments[0].name, 'ijazah.pdf');
  assert.match(uploaded.body.attachments[0].url, /\/files\/f_ijazah_file$/);

  const admin = request.agent(app);
  await admin.post('/api/auth/login').send({ role: 'admin' });
  const hiddenFile = await admin.get(uploaded.body.attachments[0].url);
  assert.equal(hiddenFile.status, 404);

  await pengaju.put('/api/submissions/me').send(completeSubmission({ status: 'submitted' }));
  const listed = await admin.get('/api/submissions');
  assert.equal(listed.body.length, 1);
  assert.equal(listed.body[0].attachments[0].name, 'ijazah.pdf');

  const viewed = await admin.get(uploaded.body.attachments[0].url).buffer(true).parse(binaryParser);
  assert.equal(viewed.status, 200);
  assert.equal(viewed.body.toString(), '%PDF-1.4 test');
  fs.rmSync(path.join(__dirname, '..', 'uploads'), { recursive: true, force: true });
});

test('pengaju can submit the new DRH payload', async () => {
  const app = await createTestApp();
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({ role: 'pengaju' });

  const response = await agent.put('/api/submissions/me').send({
    f_nama: 'Satu',
    f_tempat_lahir: 'Jakarta',
    f_tgllahir: '1990-01-02',
    f_nip: '123456789012345678',
    f_jenis_kelamin: 'Pria',
    f_pendidikan: 'S1',
    f_jurusan: 'Hukum',
    f_ijazah_file: 'ijazah.pdf',
    f_pangkat: 'Penata',
    f_golongan_ruang: 'III/c',
    f_pangkat_tmt: '2020-01-01',
    f_sk_pangkat_file: 'sk-pangkat.pdf',
    f_sk_cpns_file: 'sk-cpns.pdf',
    f_sk_cpns_tmt: '2010-01-01',
    f_jabatan_terakhir: 'Kepala Seksi',
    f_jabatan_tmt: '2021-01-01',
    f_sk_jabatan_file: 'sk-jabatan.jpg',
    f_keppres_lama: 'Keppres 1/2020',
    f_hukuman_disiplin: 'Tidak ada',
    f_cltn: 'Tidak ada',
    status: 'submitted'
  });
  assert.equal(response.status, 200);
  assert.equal(response.body.data.f_golongan_ruang, 'III/c');
  assert.equal(response.body.data.status, 'submitted');
});

test('valid form payloads are accepted even when saved state includes UI metadata', async () => {
  const app = await createTestApp();
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({ role: 'pengaju' });

  const response = await agent.put('/api/submissions/me').send({
    f_nama: 'Satu',
    f_tempat_lahir: 'Jakarta',
    f_tgllahir: '1990-01-02',
    f_nip: '123456789012345678',
    f_jenis_kelamin: 'Pria',
    f_pendidikan: 'S1',
    f_jurusan: 'Hukum',
    f_ijazah_file: 'ijazah.pdf',
    f_pangkat: 'Penata',
    f_golongan_ruang: 'III/c',
    f_pangkat_tmt: '2020-01-01',
    f_sk_pangkat_file: 'sk-pangkat.pdf',
    f_sk_cpns_file: 'sk-cpns.pdf',
    f_sk_cpns_tmt: '2010-01-01',
    f_jabatan_terakhir: 'Kepala Seksi',
    f_jabatan_tmt: '2021-01-01',
    f_sk_jabatan_file: 'sk-jabatan.jpg',
    f_keppres_lama: 'Keppres 1/2020',
    f_hukuman_disiplin: 'Tidak ada',
    f_cltn: 'Tidak ada',
    status: 'submitted',
    updatedAt: 1727000000000,
    jenis_usulan: '10',
    id: 'metadata-check'
  });

  assert.equal(response.status, 200);
  assert.equal(response.body.data.status, 'submitted');
});

test('pengaju can generate a real DRH docx', async () => {
  const app = await createTestApp();
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({ role: 'pengaju' });

  const response = await agent
    .post('/api/documents/drh')
    .buffer(true)
    .parse(binaryParser)
    .send({ f_nama: 'Satu', f_nip: '123456789012345678' });

  assert.equal(response.status, 200);
  assert.match(response.headers['content-type'], /wordprocessingml\.document/);
  assert.equal(response.body.subarray(0, 2).toString(), 'PK');
});
