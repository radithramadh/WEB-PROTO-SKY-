// client.js - API client for Portal Usul Satyalancana Karya Satya

const API_BASE = window.SATYALANCANA_API || '';
  
export function getJenisUsulan(data = {}) {
  const value = data.f_jenis ?? data.f_jenis_usulan ?? data.jenis_usulan;
  const match = String(value || '').match(/10|20|30/);
  return match ? match[0] : '';
}

async function request(path, options = {}) {
  const url = `${API_BASE}${path}`;
  const response = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });

  if (!response.ok) {
    let errBody = {};
    try {
      errBody = await response.json();
    } catch {
      // ignore
    }
    const error = new Error(errBody.error || `HTTP ${response.status}`);
    error.status = response.status;
    error.details = errBody;
    throw error;
  }

  if (response.status === 204) return null;
  return response.json();
}

async function requestMultipart(path, method, payload, files = {}) {
  const body = new FormData();
  Object.entries(payload).forEach(([key, value]) => {
    if (value !== undefined && value !== null) body.append(key, String(value));
  });
  Object.entries(files).forEach(([key, file]) => {
    if (file) body.append(key, file);
  });

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    credentials: 'include',
    body
  });
  if (!response.ok) {
    let errBody = {};
    try {
      errBody = await response.json();
    } catch {
      // ignore
    }
    const error = new Error(errBody.error || `HTTP ${response.status}`);
    error.status = response.status;
    error.details = errBody;
    throw error;
  }
  return response.json();
}

export const api = {
  async getMe() {
    try {
      const res = await request('/api/me');
      return res.user;
    } catch {
      return null;
    }
  },

  async login(identity) {
    const res = await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(typeof identity === 'string' ? { role: identity } : identity)
    });
    return res.user;
  },

  async logout() {
    await request('/api/auth/logout', { method: 'POST' });
  },

  async getMySubmission() {
    return request('/api/submissions/me');
  },

  async getMySubmissions() {
    return request('/api/submissions/mine');
  },

  async startNewSubmission() {
    return request('/api/submissions/me/new', { method: 'POST' });
  },

  async saveMySubmission(payload, status = 'draft') {
    return request('/api/submissions/me', {
      method: 'PUT',
      body: JSON.stringify({ ...payload, status })
    });
  },

  async deleteMySubmission() {
    return request('/api/submissions/me', {
      method: 'DELETE'
    });
  },

  async getAllSubmissions() {
    return request('/api/submissions');
  },

  async createSubmission(payload, files) {
    return requestMultipart('/api/submissions', 'POST', payload, files);
  },

  async updateSubmission(id, payload, files) {
    return requestMultipart(`/api/submissions/${encodeURIComponent(id)}`, 'PUT', payload, files);
  },

  async deleteSubmission(id) {
    return request(`/api/submissions/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  async updateReviewStatus(id, review_status, review_note) {
    return request(`/api/submissions/${encodeURIComponent(id)}/review-status`, {
      method: 'PATCH',
      body: JSON.stringify({ review_status, review_note })
    });
  },

  async uploadAttachment(field, file) {
    const response = await fetch(`${API_BASE}/api/submissions/me/files/${field}`, {
      method: 'POST',
      credentials: 'include',
      body: (() => {
        const formData = new FormData();
        formData.append('file', file);
        return formData;
      })()
    });
    if (!response.ok) {
      let message = `Gagal mengunggah file (${response.status})`;
      try {
        const body = await response.json();
        if (body.error) message = body.error;
      } catch {}
      throw new Error(message);
    }
    return response.json();
  },

  async exportAudit(resource = 'submissions', format = 'csv') {
    return request('/api/audit/export', {
      method: 'POST',
      body: JSON.stringify({ resource, format })
    });
  },

  async downloadDrhDocx(formData, filename = 'lampiran-drh.docx') {
    const url = `${API_BASE}/api/documents/drh`;
    const response = await fetch(url, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    });

    if (!response.ok) {
      let msg = `Gagal mengunduh DOCX (${response.status})`;
      try {
        const err = await response.json();
        if (err.error) msg = err.error;
      } catch {}
      throw new Error(msg);
    }

    const blob = await response.blob();
    this.saveBlob(blob, filename);
  },

  async getDeadline() {
    return request('/api/config/deadline');
  },

  async setDeadline(deadline) {
    return request('/api/config/deadline', {
      method: 'PUT',
      body: JSON.stringify({ deadline })
    });
  },

  saveBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },

  saveTextFile(filename, text, mimeType = 'text/plain;charset=utf-8') {
    const blob = new Blob([text], { type: mimeType });
    this.saveBlob(blob, filename);
  }
};

export function buildSummaryText(d = {}) {
  const lines = [];
  lines.push('RINGKASAN PENDATAAN USUL SATYALANCANA KARYA SATYA 2026');
  lines.push('Dokumen ini adalah ringkasan data isian, bukan formulir resmi.');
  lines.push('');
  lines.push('== Data Pegawai ==');
  lines.push(`Nama: ${d.f_nama || '-'}`);
  lines.push(`Tempat, tanggal lahir: ${d.f_tempat_lahir || '-'}, ${d.f_tgllahir || '-'}`);
  lines.push(`NIP: ${d.f_nip || '-'}`);
  lines.push(`NIP lama: ${d.f_nip_lama || '-'}`);
  lines.push(`Jenis kelamin: ${d.f_jenis_kelamin || '-'}`);
  lines.push(`Pendidikan terakhir: ${d.f_pendidikan || '-'}${d.f_jurusan ? ` — ${d.f_jurusan}` : ''}`);
  lines.push(`Ijazah terakhir: ${d.f_ijazah_file || '-'}`);
  lines.push('');
  lines.push('== Pangkat, Jabatan & Lampiran ==');
  lines.push(`Pangkat: ${d.f_pangkat || '-'}`);
  lines.push(`Golongan/Ruang: ${d.f_golongan_ruang || '-'}`);
  lines.push(`TMT pangkat/golongan: ${d.f_pangkat_tmt || '-'}`);
  lines.push(`SK Pangkat: ${d.f_sk_pangkat_file || '-'}`);
  lines.push(`SK CPNS: ${d.f_sk_cpns_file || '-'}`);
  lines.push(`TMT SK CPNS: ${d.f_sk_cpns_tmt || '-'}`);
  lines.push(`Jabatan terakhir: ${d.f_jabatan_terakhir || '-'}`);
  lines.push(`TMT jabatan terakhir: ${d.f_jabatan_tmt || '-'}`);
  lines.push(`SK Jabatan: ${d.f_sk_jabatan_file || '-'}`);
  lines.push('');
  lines.push('== Catatan Rekam Jejak ==');
  lines.push(`Tanda kehormatan sebelumnya: ${d.f_keppres_lama || '-'}`);
  lines.push(`Hukuman disiplin: ${d.f_hukuman_disiplin || '-'}`);
  lines.push(`CLTN: ${d.f_cltn || '-'}`);
  lines.push('');
  lines.push(`Dibuat otomatis dari formulir pendataan pada ${new Date().toLocaleString('id-ID')}`);
  return lines.join('\n');
}
