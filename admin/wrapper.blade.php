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
<script>
/* Vic Theme – the client liquid dock, rebuilt for the admin area from the sidebar links. */
(function () {
  var ICONS = {
    'home': '<path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z"/>',
    'wrench': '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.2L3.5 17.3a2 2 0 0 0 2.8 2.8l5.8-5.8a4 4 0 0 0 5.2-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
    'api': '<path d="M8 9l-4 3 4 3M16 9l4 3-4 3M14 5l-4 14"/>',
    'database': '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3 3 7 3s7-1.3 7-3"/>',
    'globe': '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.5 2.5 3 5.5 3 8s-.5 5.5-3 8c-2.5-2.5-3-5.5-3-8s.5-5.5 3-8z"/>',
    'node': '<rect x="9" y="3" width="6" height="5" rx="1.5"/><rect x="3" y="16" width="6" height="5" rx="1.5"/><rect x="15" y="16" width="6" height="5" rx="1.5"/><path d="M12 8v4M6 16v-4h12v4"/>',
    'server': '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/>',
    'users': '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.5-3.5 3.2-5.5 6.5-5.5s6 2 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 7M18.5 14.8c1.8.8 2.8 2.6 3 5.2"/>',
    'mount': '<path d="M4 7h16v4H4zM5 11v8h14v-8M10 15h4"/>',
    'nest': '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
    'client': '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m7 10 3 2-3 2M12 15h5"/>',
    'logout': '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>'
  };
  function iconFor(href, label) {
    var h = (href || '').toLowerCase(), l = (label || '').toLowerCase();
    if (/\/admin\/?$/.test(h)) return 'home';
    if (h.indexOf('/admin/settings') > -1) return 'wrench';
    if (h.indexOf('/admin/api') > -1) return 'api';
    if (h.indexOf('/admin/databases') > -1) return 'database';
    if (h.indexOf('/admin/locations') > -1) return 'globe';
    if (h.indexOf('/admin/nodes') > -1) return 'node';
    if (h.indexOf('/admin/servers') > -1) return 'server';
    if (h.indexOf('/admin/users') > -1) return 'users';
    if (h.indexOf('/admin/mounts') > -1) return 'mount';
    if (h.indexOf('/admin/nests') > -1) return 'nest';
    return 'nest';
  }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function build() {
    if (document.querySelector('.vic-dock')) return;
    var menu = document.querySelector('.sidebar-menu');
    if (!menu) return;
    var nav = document.createElement('nav');
    nav.className = 'vic-dock';
    var NS = 'http://www.w3.org/2000/svg';
    nav.innerHTML = '<svg class="vic-dock-goo" aria-hidden="true"><defs><radialGradient id="vic-drop" cx="35%" cy="25%" r="90%"><stop offset="0" stop-color="#ffe9df" stop-opacity=".55"/><stop offset=".45" stop-color="#d68c6e" stop-opacity=".7"/><stop offset="1" stop-color="#d68c6e" stop-opacity=".45"/></radialGradient></defs><path></path></svg>';
    var drop = nav.querySelector('path');
    function add(href, label, icon, active, extra) {
      var a = document.createElement('a');
      a.className = 'vic-dock-item';
      a.href = href || '#';
      a.setAttribute('aria-label', label);
      a.dataset.active = active ? 'true' : 'false';
      a.innerHTML = '<svg class="vic-dock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[icon] || ICONS.nest) + '</svg><span class="vic-dock-tip"></span>';
      a.querySelector('.vic-dock-tip').textContent = label;
      if (extra) extra(a);
      a.addEventListener('pointermove', function (e) {
        var ic = a.querySelector('.vic-dock-icon'), r = a.getBoundingClientRect();
        ic.style.transform = 'translate(' + (((e.clientX - r.left) / r.width - 0.5) * 7) + 'px,' + (((e.clientY - r.top) / r.height - 0.5) * 7) + 'px) scale(1.1)';
      });
      a.addEventListener('pointerleave', function () { a.querySelector('.vic-dock-icon').style.transform = ''; });
      nav.appendChild(a);
      return a;
    }
    var first = true;
    Array.prototype.forEach.call(menu.children, function (li) {
      if (li.classList.contains('header')) {
        if (!first) { var s = document.createElement('span'); s.className = 'vic-dock-sep'; nav.appendChild(s); }
        return;
      }
      var link = li.querySelector('a');
      if (!link) return;
      first = false;
      var label = (link.textContent || '').trim();
      add(link.getAttribute('href'), label, iconFor(link.getAttribute('href'), label), li.classList.contains('active'));
    });
    var sep = document.createElement('span'); sep.className = 'vic-dock-sep'; nav.appendChild(sep);
    var exit = document.querySelector('.main-header a[href][title="Exit Admin Control"]');
    add(exit ? exit.getAttribute('href') : '/', 'Back to panel', 'client', false);
    var out = document.getElementById('logoutButton');
    var lo = add('#', 'Sign out', 'logout', false, function (a) {
      a.addEventListener('click', function (e) { e.preventDefault(); if (out) out.click(); });
    });
    document.body.appendChild(nav);

    var pos = null, frame = 0;
    function draw(x, y, ux, uy, stretch, size) {
      var R = size / 2 - 2, L = R * stretch, r = R * (1 - stretch * 0.18), nx = -uy * r, ny = ux * r;
      var hx = x + ux * L, hy = y + uy * L, tx = x - ux * L, ty = y - uy * L;
      function f(v) { return v.toFixed(2); }
      drop.setAttribute('d', 'M' + f(tx + nx) + ',' + f(ty + ny) + 'L' + f(hx + nx) + ',' + f(hy + ny) + 'A' + r + ',' + r + ' 0 0,0 ' + f(hx - nx) + ',' + f(hy - ny) + 'L' + f(tx - nx) + ',' + f(ty - ny) + 'A' + r + ',' + r + ' 0 0,0 ' + f(tx + nx) + ',' + f(ty + ny) + 'Z');
    }
    function moveTo(instant, target) {
      cancelAnimationFrame(frame);
      target = target || nav.querySelector('.vic-dock-item[data-active="true"]');
      if (!target) { drop.setAttribute('d', ''); pos = null; return; }
      var size = target.offsetWidth, to = { x: target.offsetLeft + size / 2, y: target.offsetTop + target.offsetHeight / 2 };
      if (instant || !pos) { pos = to; draw(to.x, to.y, 0, 1, 0, size); return; }
      var from = { x: pos.x, y: pos.y }, dx = to.x - from.x, dy = to.y - from.y, d = Math.hypot(dx, dy) || 1;
      var dur = Math.min(900, 450 + d * 1.1), amt = Math.min(0.55, d / 240), t0 = performance.now();
      (function step(now) {
        var t = Math.min(1, (now - t0) / dur), e = ease(t);
        pos = { x: from.x + dx * e, y: from.y + dy * e };
        draw(pos.x, pos.y, dx / d, dy / d, Math.sin(Math.PI * t) * amt, size);
        if (t < 1) frame = requestAnimationFrame(step);
      })(t0);
    }
    moveTo(true);
    window.addEventListener('resize', function () { moveTo(true); });
    /* admin pages are full page loads: slide the drop from the previous icon to the new one */
    try {
      var prev = sessionStorage.getItem('vicAdminDock');
      var act = nav.querySelector('.vic-dock-item[data-active="true"]');
      if (prev !== null && act) {
        var pi = nav.querySelectorAll('.vic-dock-item')[+prev];
        if (pi && pi !== act) { pos = { x: pi.offsetLeft + pi.offsetWidth / 2, y: pi.offsetTop + pi.offsetHeight / 2 }; moveTo(false); }
      }
    } catch (e) {}
    nav.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('.vic-dock-item') : null;
      if (!a) return;
      try { sessionStorage.setItem('vicAdminDock', Array.prototype.indexOf.call(nav.querySelectorAll('.vic-dock-item'), a)); } catch (er) {}
    });
  }
  if (document.readyState !== 'loading') build(); else document.addEventListener('DOMContentLoaded', build);
})();
</script>
