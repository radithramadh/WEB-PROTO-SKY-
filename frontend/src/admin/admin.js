/**
 * admin — the dashboard: live submissions table, stats, filters, CSV export.
 * Depends on: shared/capabilities.js, shared/summary.js (load first).
 * Reads the shared "submissions" collection via window.Cap.getDb() — on a
 * hosted Claude Artifact this is gated by the db rules; locally (no
 * window.claude) it just shows an empty-state message.
 */
(function(){
  document.getElementById('switchToGate').addEventListener('click', function(){
    var API = window.SATYALANCANA_API || (window.location.port === '3000' ? window.location.origin : 'http://localhost:3000');
    fetch(API + '/api/auth/logout', { method:'POST', credentials:'include' })
      .catch(function(){})
      .then(function(){ window.location.href = '../login/index.html'; });
  });

  var adminDocs = [];

  function csvEscape(v){
    v = (v === undefined || v === null) ? '' : String(v);
    if(/[",\n]/.test(v)) return '"' + v.replace(/"/g,'""') + '"';
    return v;
  }

  function updateStats(){
    var total = adminDocs.length;
    var submitted = adminDocs.filter(function(i){ return i.data.status === 'submitted'; }).length;
    var draft = total - submitted;
    var c10 = adminDocs.filter(function(i){ return i.data.f_jenis === '10'; }).length;
    var c20 = adminDocs.filter(function(i){ return i.data.f_jenis === '20'; }).length;
    var c30 = adminDocs.filter(function(i){ return i.data.f_jenis === '30'; }).length;
    document.getElementById('statTotal').textContent = total;
    document.getElementById('statSubmitted').textContent = submitted;
    document.getElementById('statDraft').textContent = draft;
    document.getElementById('stat10').textContent = c10;
    document.getElementById('stat20').textContent = c20;
    document.getElementById('stat30').textContent = c30;
  }

  function renderAdminTable(){
    var q = (document.getElementById('adminSearch').value || '').trim().toLowerCase();
    var jenis = document.getElementById('adminFilterJenis').value;
    var status = document.getElementById('adminFilterStatus').value;

    var rows = adminDocs.filter(function(item){
      var d = item.data;
      if(jenis && d.f_jenis !== jenis) return false;
      if(status && (d.status || 'draft') !== status) return false;
      if(q){
        var hay = ((d.f_nama||'') + ' ' + (d.f_nip||'') + ' ' + (d.f_tempat_lahir||'') + ' ' + (d.f_jabatan_terakhir||'')).toLowerCase();
        if(hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    var tbody = document.getElementById('adminTableBody');
    tbody.innerHTML = '';
    document.getElementById('adminEmpty').style.display = rows.length ? 'none' : 'block';
    document.getElementById('adminTableWrap').style.display = rows.length ? 'block' : 'none';

    rows.forEach(function(item){
      var d = item.data;
      var tr = document.createElement('tr');
      var statusVal = d.status || 'draft';
      var updated = d.updatedAt ? new Date(d.updatedAt).toLocaleString('id-ID') : '-';

      var tdNama = document.createElement('td'); tdNama.textContent = d.f_nama || '(belum diisi)';
      var tdNip = document.createElement('td'); tdNip.textContent = d.f_nip || '-';
      var tdSatker = document.createElement('td'); tdSatker.textContent = d.f_jabatan_terakhir || '-';
      var tdJenis = document.createElement('td'); tdJenis.textContent = d.f_golongan_ruang || '-';
      var tdStatus = document.createElement('td');
      var statusSpan = document.createElement('span');
      statusSpan.className = 'status-badge ' + (statusVal === 'submitted' ? 'submitted' : 'draft');
      statusSpan.textContent = statusVal === 'submitted' ? 'Terkirim' : 'Draf';
      tdStatus.appendChild(statusSpan);
      var tdUpdated = document.createElement('td'); tdUpdated.textContent = updated;
      var tdBtn = document.createElement('td');
      var btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'row-toggle'; btn.textContent = 'Detail';

      tr.appendChild(tdNama); tr.appendChild(tdNip); tr.appendChild(tdSatker);
      tr.appendChild(tdJenis); tr.appendChild(tdStatus); tr.appendChild(tdUpdated); tdBtn.appendChild(btn); tr.appendChild(tdBtn);
      tbody.appendChild(tr);

      var detailTr = document.createElement('tr');
      detailTr.className = 'detail-row';
      detailTr.style.display = 'none';
      var detailTd = document.createElement('td');
      detailTd.colSpan = 7;
      detailTd.textContent = window.Summary.build(d);
      detailTd.style.whiteSpace = 'pre-wrap';
      detailTr.appendChild(detailTd);
      tbody.appendChild(detailTr);

      btn.addEventListener('click', function(){
        var open = detailTr.style.display !== 'none';
        detailTr.style.display = open ? 'none' : 'table-row';
        btn.textContent = open ? 'Detail' : 'Tutup';
      });
    });
  }

  ['adminSearch','adminFilterJenis','adminFilterStatus'].forEach(function(id){
    document.getElementById(id).addEventListener('input', renderAdminTable);
    document.getElementById(id).addEventListener('change', renderAdminTable);
  });

  document.getElementById('btnExportCsv').addEventListener('click', function(){
    var header = ['Nama','NIP','Jabatan terakhir','Golongan ruang','Status','Diperbarui'];
    var lines = [header.map(csvEscape).join(',')];
    adminDocs.forEach(function(item){
      var d = item.data;
      lines.push([
        d.f_nama||'', d.f_nip||'', d.f_jabatan_terakhir||'', d.f_golongan_ruang||'',
        (d.status === 'submitted') ? 'Terkirim' : 'Draf',
        d.updatedAt ? new Date(d.updatedAt).toLocaleString('id-ID') : ''
      ].map(csvEscape).join(','));
    });
    window.Cap.saveTextFile('daftar-pengaju-satyalancana-2026.csv', lines.join('\n'), this);
  });

  async function start(){
    var dbNs = await window.Cap.getDb();
    if(!dbNs){
      document.getElementById('adminEmpty').style.display = 'block';
      document.getElementById('adminEmpty').textContent = 'Data bersama belum tersedia di tampilan ini — jalankan halaman ini sebagai Claude Artifact untuk melihat daftar pengaju sungguhan.';
      document.getElementById('adminTableWrap').style.display = 'none';
      return;
    }
    dbNs.collection('submissions').orderBy('updatedAt','desc').limit(500).onSnapshot(function(snap){
      adminDocs = snap.docs.map(function(doc){ return {id: doc.id, data: doc.data() || {}}; });
      updateStats();
      renderAdminTable();
    }, function(){
      document.getElementById('adminEmpty').style.display = 'block';
      document.getElementById('adminEmpty').textContent = 'Tidak dapat memuat daftar pengaju. Pastikan Anda masuk sebagai admin dan API sedang berjalan.';
      document.getElementById('adminTableWrap').style.display = 'none';
    });
  }

  start();
})();
