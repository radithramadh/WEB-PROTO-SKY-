/**
 * pengaju — page-level glue. Section-specific behaviour lives in each
 * section's own .js file (hero/, syarat/, dokumen/, formulir/, surat/).
 */
(function(){
  var btn = document.getElementById('mobileMenuBtn');
  var menu = document.getElementById('mobileMenu');
  if(!btn || !menu) return;
  btn.addEventListener('click', function(){
    var open = menu.classList.toggle('open');
    btn.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
    menu.setAttribute('aria-hidden', open ? 'false' : 'true');
    menu.inert = !open;
  });
  document.addEventListener('keydown', function(event){
    if(event.key !== 'Escape' || btn.getAttribute('aria-expanded') !== 'true') return;
    menu.classList.remove('open');
    btn.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', 'Buka menu');
    menu.setAttribute('aria-hidden', 'true');
    menu.inert = true;
    btn.focus();
  });
  menu.querySelectorAll('a').forEach(function(a){
    a.addEventListener('click', function(){
      menu.classList.remove('open');
      btn.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-label', 'Buka menu');
      menu.setAttribute('aria-hidden', 'true');
      menu.inert = true;
    });
  });
  var formCta = document.querySelector('.header-form-cta');
  if(formCta) formCta.addEventListener('click', function(){
    menu.classList.remove('open');
    btn.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', 'Buka menu');
    menu.setAttribute('aria-hidden', 'true');
    menu.inert = true;
  });
})();

document.getElementById('switchToGate').addEventListener('click', function(){
  var API = window.SATYALANCANA_API || (window.location.port === '3000' ? window.location.origin : 'http://localhost:3000');
  fetch(API + '/api/auth/logout', { method:'POST', credentials:'include' })
    .catch(function(){})
    .then(function(){ window.location.href = '../login/index.html'; });
});
