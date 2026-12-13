/** syarat — tabs (Umum / Khusus / Presensi) and the accordion inside "Aturan Khusus". */
(function(){
  var tabbtns = document.querySelectorAll('.tabbtn');
  function activateTab(btn, moveFocus){
    tabbtns.forEach(function(tab){
      var selected = tab === btn;
      tab.classList.toggle('active', selected);
      tab.setAttribute('aria-selected', selected ? 'true' : 'false');
      tab.tabIndex = selected ? 0 : -1;
      var panel = document.getElementById(tab.getAttribute('aria-controls'));
      if(panel){
        panel.classList.toggle('active', selected);
        panel.setAttribute('aria-hidden', selected ? 'false' : 'true');
      }
    });
    if(moveFocus) btn.focus();
  }
  tabbtns.forEach(function(btn){
    btn.addEventListener('click', function(){ activateTab(btn, false); });
    btn.addEventListener('keydown', function(event){
      var index = Array.prototype.indexOf.call(tabbtns, btn);
      if(event.key === 'ArrowRight') index = (index + 1) % tabbtns.length;
      else if(event.key === 'ArrowLeft') index = (index - 1 + tabbtns.length) % tabbtns.length;
      else if(event.key === 'Home') index = 0;
      else if(event.key === 'End') index = tabbtns.length - 1;
      else return;
      event.preventDefault();
      activateTab(tabbtns[index], true);
    });
  });

  document.querySelectorAll('.acc-item').forEach(function(item){
    var head = item.querySelector('.acc-head');
    var body = item.querySelector('.acc-body');
    function setState(open){
      if(open){ item.classList.add('open'); body.style.maxHeight = body.scrollHeight + 'px'; }
      else { item.classList.remove('open'); body.style.maxHeight = '0px'; }
      head.setAttribute('aria-expanded', open ? 'true' : 'false');
      body.setAttribute('aria-hidden', open ? 'false' : 'true');
    }
    setState(item.classList.contains('open'));
    head.addEventListener('click', function(){ setState(!item.classList.contains('open')); });
    window.addEventListener('resize', function(){ if(item.classList.contains('open')){ body.style.maxHeight = body.scrollHeight + 'px'; } });
  });
})();
