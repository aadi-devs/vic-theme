{{-- Vic Theme: fonts for the admin area --}}
<link href="https://fonts.googleapis.com/css2?family=Manrope:wght@500;600;700;800&family=JetBrains+Mono:wght@500;600&display=swap" rel="stylesheet">
<script>
(function () {
  function init() {
    document.querySelectorAll('ul.nav-tabs').forEach(function (ul) {
      if (ul.dataset.vicPill) return;
      ul.dataset.vicPill = '1';
      ul.style.position = 'relative';
      var pill = document.createElement('span');
      pill.className = 'vic-tabpill';
      ul.insertBefore(pill, ul.firstChild);
      function move() {
        var a = ul.querySelector('li.active > a');
        if (!a) { pill.style.opacity = 0; return; }
        pill.style.opacity = 1;
        pill.style.width = a.offsetWidth + 'px';
        pill.style.height = a.offsetHeight + 'px';
        pill.style.transform = 'translate(' + (a.parentNode.offsetLeft) + 'px,' + (a.parentNode.offsetTop) + 'px)';
      }
      ul.classList.add('vic-slide');
      move();
      ul.addEventListener('click', function () { setTimeout(move, 0); });
      new MutationObserver(move).observe(ul, { attributes: true, subtree: true, attributeFilter: ['class'] });
      window.addEventListener('resize', move);
    });
  }
  if (document.readyState !== 'loading') init(); else document.addEventListener('DOMContentLoaded', init);
  window.addEventListener('load', init);
})();
</script>
