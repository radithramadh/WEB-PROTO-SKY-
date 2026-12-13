(function(){
  var API = window.SATYALANCANA_API || (window.location.port === '3000' ? window.location.origin : 'http://localhost:3000');
  var form = document.getElementById('loginForm');
  var button = document.getElementById('loginButton');
  var error = document.getElementById('loginError');

  fetch(API + '/api/me', { credentials:'include' }).then(function(response){
    if(!response.ok) throw new Error('not signed in');
    return response.json();
  }).then(function(result){
    window.location.href = result.user.role === 'admin' ? '../admin/index.html' : '../pengaju/index.html';
  }).catch(function(){});

  form.addEventListener('submit', function(event){
    event.preventDefault();
    error.textContent = '';
    button.disabled = true;
    button.textContent = 'Memeriksa...';
    fetch(API + '/api/auth/login', {
      method:'POST', credentials:'include', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({ role:form.role.value })
    }).then(function(response){
      return response.json().then(function(body){ return {ok:response.ok, body:body}; });
    }).then(function(result){
      if(!result.ok) throw new Error(result.body.error || 'Login gagal');
      window.location.href = result.body.user.role === 'admin' ? '../admin/index.html' : '../pengaju/index.html';
    }).catch(function(err){
      error.textContent = err.message;
      button.disabled = false;
      button.textContent = 'Masuk';
    });
  });
})();
