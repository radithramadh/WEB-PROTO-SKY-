/** hero — the countdown-to-deadline widget. */
(function(){
  var deadline = new Date("2026-01-05T23:59:59+07:00").getTime();
  var dateLabel = document.getElementById('cdDate');
  function updateDateLabel(){
    if (!dateLabel) return;
    dateLabel.textContent = new Intl.DateTimeFormat('id-ID', {
      day: '2-digit', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta'
    }).format(new Date(deadline));
  }
  function tick(){
    var row = document.getElementById('cdRow');
    if(!row) return;
    var diff = deadline - Date.now();
    if(diff <= 0){
      row.innerHTML = '<div class="cd-done">Batas waktu pengiriman telah berakhir.</div>';
      return;
    }
    var d = Math.floor(diff/86400000);
    var h = Math.floor((diff%86400000)/3600000);
    var m = Math.floor((diff%3600000)/60000);
    var s = Math.floor((diff%60000)/1000);
    document.getElementById('cdD').textContent = d;
    document.getElementById('cdH').textContent = String(h).padStart(2,'0');
    document.getElementById('cdM').textContent = String(m).padStart(2,'0');
    document.getElementById('cdS').textContent = String(s).padStart(2,'0');
  }
  fetch('/api/config/deadline')
    .then(function(response){ if(!response.ok) throw new Error('Deadline unavailable'); return response.json(); })
    .then(function(config){
      var parsed = Date.parse(config && config.deadline);
      if(Number.isFinite(parsed)) deadline = parsed;
      updateDateLabel();
      tick();
    })
    .catch(function(){ updateDateLabel(); });
  updateDateLabel();
  tick();
  setInterval(tick, 1000);
})();
