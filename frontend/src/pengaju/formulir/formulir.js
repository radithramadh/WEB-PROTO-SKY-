/**
 * formulir — the data-entry form: local + shared-storage autosave, progress
 * tracking, submit/reset, and the plain-text ringkasan download.
 *
 * Exposes window.Formulir.collect() so the surat/ section (and nothing
 * else) can read the current field values to fill its letter previews.
 * Depends on: shared/capabilities.js, shared/summary.js (load first).
 */
(function(){
  var STORAGE_KEY = 'satyalancana-2026-form';
  var form = document.getElementById('mainForm');
  var fields = Array.prototype.slice.call(form.querySelectorAll('[data-field]'));
  var submissionStatus = 'draft';
  var dbNs = null, userNs = null, myId = null;
  var myDocRef = null;
  var suppressAutosave = false;
  var saveTimer = null;

  function loadLocalDraft(){
    try{
      var raw = localStorage.getItem(STORAGE_KEY);
      if(!raw) return;
      var data = JSON.parse(raw);
      fields.forEach(function(el){
        if(data[el.id] === undefined) return;
        if(el.type === 'file'){
          var status = document.querySelector('[data-file-status="' + el.id + '"]');
          if(status && data[el.id]) status.textContent = data[el.id];
        } else {
          el.value = data[el.id];
        }
      });
    }catch(e){}
  }

  function collect(){
    var data = {};
    fields.forEach(function(el){
      data[el.id] = el.type === 'file' ? (el.files[0] ? el.files[0].name : '') : el.value;
    });
    return data;
  }

  function updateFileStatus(el){
    var status = document.querySelector('[data-file-status="' + el.id + '"]');
    if(status) status.textContent = el.files[0] ? el.files[0].name : 'Belum ada file';
  }

  function applyData(data){
    suppressAutosave = true;
    fields.forEach(function(el){
      if(el.type !== 'file' && data && data[el.id] !== undefined) el.value = data[el.id];
    });
    var gender = data && data.f_jenis_kelamin;
    if(gender){
      document.querySelectorAll('input[name="f_jenis_kelamin"]').forEach(function(el){ el.checked = el.value === gender; });
    }
    suppressAutosave = false;
    updateProgress();
  }

  function updateProgress(){
    var required = fields.filter(function(el){ return el.dataset.optional !== 'true'; });
    var filled = required.filter(function(el){
      if(el.type === 'file'){
        var status = document.querySelector('[data-file-status="' + el.id + '"]');
        return !!(status && status.textContent.trim() && status.textContent.trim() !== 'Belum ada file');
      }
      return el.value.trim() !== '';
    });
    var pct = required.length ? Math.round((filled.length/required.length)*100) : 0;
    var fill = document.getElementById('progressFill');
    if(fill) fill.style.width = pct + '%';
    document.getElementById('progressPct').textContent = pct + '%';
    var cards = form.querySelectorAll('.form-card');
    cards.forEach(function(card){
      var name = card.dataset.card;
      var dot = card.querySelector('[data-dot="'+name+'"]');
      if(!dot) return;
      var cardFields = fields.filter(function(el){ return el.dataset.field === name && el.dataset.optional !== 'true'; });
      var cardFilled = cardFields.length && cardFields.every(function(el){ return el.value.trim() !== ''; });
      dot.classList.toggle('filled', !!cardFilled);
    });
  }

  function setStatusBadge(status){
    submissionStatus = status;
    var badge = document.getElementById('submissionStatus');
    if(status === 'submitted'){ badge.textContent = 'Terkirim ke admin'; badge.className = 'status-badge submitted'; }
    else { badge.textContent = 'Draf: belum dikirim'; badge.className = 'status-badge draft'; }
  }

  function flashSaveMsg(text){
    var msg = document.getElementById('saveMsg');
    msg.textContent = text || 'Tersimpan';
    msg.classList.add('show');
    setTimeout(function(){ msg.classList.remove('show'); }, 1600);
  }

  function persist(showMsg){
    try{ localStorage.setItem(STORAGE_KEY, JSON.stringify(collect())); }catch(e){}
    if(myDocRef){
      clearTimeout(saveTimer);
      saveTimer = setTimeout(function(){
        var body = collect();
        body.status = submissionStatus;
        body.updatedAt = Date.now();
        myDocRef.set(body).then(function(){ if(showMsg) flashSaveMsg('Tersimpan bersama'); })
          .catch(function(){ if(showMsg) flashSaveMsg('Gagal menyimpan. Coba lagi.'); });
      }, 600);
    } else if(showMsg){
      flashSaveMsg('Tersimpan di perangkat ini');
    }
  }

  fields.forEach(function(el){
    el.addEventListener('input', function(){
      if(suppressAutosave) return;
      updateProgress();
      persist(false);
    });
    if(el.type === 'file') el.addEventListener('change', function(){ updateFileStatus(el); updateProgress(); persist(false); });
  });

  document.querySelectorAll('input[name="f_jenis_kelamin"]').forEach(function(el){
    el.addEventListener('change', function(){
      document.getElementById('f_jenis_kelamin').value = el.value;
      updateProgress();
      persist(false);
    });
  });

  document.getElementById('btnSave').addEventListener('click', function(){ persist(true); });

  document.getElementById('btnSubmit').addEventListener('click', function(){
    var required = fields.filter(function(el){ return el.dataset.optional !== 'true'; });
    var missing = required.filter(function(el){ return el.value.trim() === ''; });
    if(missing.length){
      alert('Lengkapi dulu ' + missing.length + ' isian wajib sebelum mengirim ke admin.');
      missing[0].focus();
      return;
    }
    if(!myDocRef){
      setStatusBadge('draft');
      persist(true);
      document.getElementById('formHint').textContent = 'Pengiriman ke admin belum tersedia. Draf hanya tersimpan di perangkat ini.';
      return;
    }
    setStatusBadge('submitted');
    persist(true);
    document.getElementById('formHint').textContent = 'Usulan terkirim. Admin dapat melihatnya di Panel Admin.';
  });

  document.getElementById('btnReset').addEventListener('click', function(){
    if(!confirm('Kosongkan seluruh isian formulir ini?')) return;
    fields.forEach(function(el){ el.value = ''; });
    document.querySelectorAll('[data-file-status]').forEach(function(el){ el.textContent = 'Belum ada file'; });
    setStatusBadge('draft');
    try{ localStorage.removeItem(STORAGE_KEY); }catch(e){}
    if(myDocRef){ myDocRef.delete().catch(function(){}); }
    updateProgress();
    document.getElementById('formHint').textContent = '';
  });

  document.getElementById('btnExport').addEventListener('click', function(){
    var text = window.Summary.build(collect());
    var filename = 'ringkasan-satyalancana-' + (document.getElementById('f_nip').value || 'draft') + '.txt';
    window.Cap.saveTextFile(filename, text, this);
  });

  async function start(){
    loadLocalDraft();
    updateProgress();

    userNs = await window.Cap.getUser();
    dbNs = await window.Cap.getDb();
    if(userNs){ try{ myId = await userNs.id(); }catch(e){ myId = null; } }

    if(dbNs && myId){
      myDocRef = dbNs.doc('submissions/' + myId);
      var loadedOnce = false;
      myDocRef.onSnapshot(function(snap){
        if(!loadedOnce){
          loadedOnce = true;
          if(snap.exists){
            var data = snap.data();
            applyData(data);
            setStatusBadge(data.status || 'draft');
          }
        }
      }, function(){});
    } else {
      document.getElementById('formHint').textContent = 'Penyimpanan bersama tidak tersedia. Draf hanya tersimpan di perangkat ini.';
    }
  }

  window.Formulir = { collect: collect };
  start();
})();

/* Mobile disclosure controls keep the form compact without hiding fields from keyboard users. */
(function(){
  document.querySelectorAll('.form-card-toggle').forEach(function(toggle){
    toggle.addEventListener('click', function(){
      if(window.matchMedia('(min-width:720px)').matches) return;
      var card = toggle.closest('.form-card');
      var collapsed = card.classList.toggle('collapsed');
      toggle.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    });
  });
})();
