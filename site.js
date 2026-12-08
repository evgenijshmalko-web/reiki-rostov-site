(function () {
  window.openRrModal = function (id) {
    var el = document.getElementById(id);
    if (el) el.classList.add('open');
  };
  window.closeRrModal = function (id) {
    var el = document.getElementById(id);
    if (el) el.classList.remove('open');
  };
  window.openRrImage = function (src, cap) {
    var img = document.getElementById('rrLightboxImg');
    var c = document.getElementById('rrLightboxCap');
    if (img) img.src = src;
    if (c) c.textContent = cap || '';
    window.openRrModal('rrLightbox');
  };
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      document.querySelectorAll('.rr-modal-backdrop.open').forEach(function (m) {
        m.classList.remove('open');
      });
    }
  });
})();
