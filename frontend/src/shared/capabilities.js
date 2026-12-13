window.Cap = (function(){
  var API = window.SATYALANCANA_API || (window.location.port === '3000' ? window.location.origin : 'http://localhost:3000');

  async function request(path, options){
    var response = await fetch(API + path, Object.assign({ credentials:'include', headers:{'Content-Type':'application/json'} }, options || {}));
    if(!response.ok) throw new Error('API ' + response.status);
    return response.status === 204 ? null : response.json();
  }

  async function getUser(){
    try{
      var result = await request('/api/me');
      var user = result.user;
      return Object.assign({}, user, { id: function(){ return Promise.resolve(user.id); } });
    }catch(e){ return null; }
  }

  async function getDb(){
    try{ if(!await getUser()) return null; }catch(e){ return null; }
    function doc(path){
      var id = path.split('/').pop();
      return {
        set: function(data){ return request('/api/submissions/me', {method:'PUT', body:JSON.stringify(data)}); },
        delete: function(){ return request('/api/submissions/me', {method:'DELETE'}); },
        onSnapshot: function(onData, onError){
          var stopped = false;
          function poll(){
            request('/api/submissions/me').then(function(result){
              if(stopped) return;
              onData({ exists: !!result, id: id, data: function(){ return result ? result.data : {}; } });
            }).catch(function(error){ if(!stopped && onError) onError(error); });
          }
          poll();
          var timer = setInterval(poll, 5000);
          return function(){ stopped = true; clearInterval(timer); };
        }
      };
    }
    return {
      doc: doc,
      collection: function(){
        return {
          orderBy: function(){ return this; },
          limit: function(){ return this; },
          onSnapshot: function(onData, onError){
            var stopped = false;
            function poll(){
              request('/api/submissions').then(function(rows){
                if(!stopped) onData({ docs: rows.map(function(row){ return { id: row.id, data: function(){ return row.data; } }; }) });
              }).catch(function(error){ if(!stopped && onError) onError(error); });
            }
            poll();
            var timer = setInterval(poll, 5000);
            return function(){ stopped = true; clearInterval(timer); };
          }
        };
      }
    };
  }

  async function getDownloads(){
    return null;
  }

  async function saveTextFile(filename, text, btn){
    var original = btn ? btn.textContent : null;
    try{
      if(/^lampiran-drh-.*\.docx$/i.test(filename)){
        if(btn) btn.textContent = 'Menyiapkan DOCX...';
        var response = await fetch(API + '/api/documents/drh', { method:'POST', credentials:'include', headers:{'Content-Type':'application/json'}, body:JSON.stringify(window.Formulir.collect()) });
        if(!response.ok) throw new Error('DOCX API ' + response.status);
        var blob = await response.blob();
        var docxUrl = URL.createObjectURL(blob);
        var docxLink = document.createElement('a');
        docxLink.href = docxUrl; docxLink.download = filename;
        document.body.appendChild(docxLink); docxLink.click(); document.body.removeChild(docxLink);
        URL.revokeObjectURL(docxUrl);
        if(btn) btn.textContent = 'Diunduh ✓';
      } else {
        if(/\.csv$/i.test(filename)){
          try{ await request('/api/audit/export', {method:'POST', body:JSON.stringify({resource:'submissions', format:'csv'})}); }catch(e){}
        }
        var blob = new Blob([text], {type: filename.endsWith('.csv') ? 'text/csv;charset=utf-8' : 'text/plain;charset=utf-8'});
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url; a.download = filename;
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        URL.revokeObjectURL(url);
        if(btn) btn.textContent = 'Diunduh ✓';
      }
    }catch(e){
      try{
        var blob = new Blob([text], {type:'text/plain'});
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url; a.download = filename;
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        URL.revokeObjectURL(url);
        if(btn) btn.textContent = 'Diunduh ✓';
      }catch(err){
        if(btn) btn.textContent = 'Gagal — coba lagi';
      }
    }
    if(btn) setTimeout(function(){ btn.textContent = original; }, 1800);
  }

  return { getUser: getUser, getDb: getDb, getDownloads: getDownloads, saveTextFile: saveTextFile };
})();
