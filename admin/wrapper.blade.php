{{-- Vic Theme: fonts for the admin area --}}
<link href="https://fonts.googleapis.com/css2?family=Manrope:wght@500;600;700;800&family=JetBrains+Mono:wght@500;600&display=swap" rel="stylesheet">
@verbatim
<style id="vic-admin-inline">
/* ==========================================================================
   Vic Theme – admin area (AdminLTE 2)
   ========================================================================== */
:root {
    --vic-ink: #fff6ec;
    --vic-muted: #e2cfc0;
    --vic-dim: #b9a394;
    --vic-rim: rgba(255, 232, 214, 0.22);
    --vic-edge: rgba(255, 242, 228, 0.4);
    --vic-card: rgba(58, 44, 39, 0.5);
    --vic-inner: rgba(84, 66, 59, 0.42);
    --vic-peach: #ffcfb4;
    --vic-deep: #d68c6e;
    --vic-teal: #7fdcc2;
    --vic-coral: #ff967c;
    --vic-amber: #f2c05c;
    --vic-font: 'Manrope', 'Source Sans Pro', system-ui, sans-serif;
    --vic-mono: 'JetBrains Mono', ui-monospace, monospace;
}

/* scene */
body.skin-blue,
body.skin-blue .wrapper,
body.skin-blue .content-wrapper,
body.skin-blue .main-footer {
    background: transparent !important;
}
html,
body.skin-blue {
    background: radial-gradient(60% 50% at 18% 20%, rgba(168, 102, 72, 0.4), transparent 70%),
        radial-gradient(55% 60% at 85% 75%, rgba(192, 128, 90, 0.33), transparent 70%),
        linear-gradient(160deg, #4a362d, #2b1f1b 60%, #3b2a22) fixed !important;
    color: var(--vic-ink) !important;
    font-family: var(--vic-font) !important;
}
body.skin-blue h1,
body.skin-blue h2,
body.skin-blue h3,
body.skin-blue h4,
body.skin-blue .box-title {
    font-family: var(--vic-font) !important;
    font-weight: 750 !important;
    letter-spacing: -0.02em;
    color: var(--vic-ink) !important;
}
body.skin-blue code,
body.skin-blue pre {
    font-family: var(--vic-mono) !important;
    background: rgba(20, 12, 10, 0.4) !important;
    color: var(--vic-peach) !important;
    border: 0 !important;
    border-radius: 8px;
}
body.skin-blue a {
    color: var(--vic-peach);
}
body.skin-blue a:hover {
    color: #fff;
}
body.skin-blue small,
body.skin-blue .text-muted,
body.skin-blue .help-block {
    color: var(--vic-dim) !important;
}

/* header */
.skin-blue .main-header .navbar,
.skin-blue .main-header .logo {
    background: rgba(44, 32, 29, 0.6) !important;
    border-bottom: 1px solid var(--vic-rim) !important;
    -webkit-backdrop-filter: blur(16px) saturate(1.3);
    backdrop-filter: blur(16px) saturate(1.3);
}
.skin-blue .main-header .logo {
    font-weight: 800;
    letter-spacing: 0.12em;
    color: var(--vic-ink) !important;
}
.skin-blue .main-header .navbar .nav > li > a,
.skin-blue .main-header .navbar .sidebar-toggle {
    color: var(--vic-muted) !important;
}
.skin-blue .main-header .navbar .nav > li > a:hover,
.skin-blue .main-header .navbar .sidebar-toggle:hover {
    background: rgba(255, 236, 220, 0.08) !important;
    color: #fff !important;
}

/* sidebar */
.skin-blue .main-sidebar,
.skin-blue .left-side {
    background: rgba(36, 26, 23, 0.62) !important;
    border-right: 1px solid var(--vic-rim);
    -webkit-backdrop-filter: blur(18px) saturate(1.3);
    backdrop-filter: blur(18px) saturate(1.3);
}
.skin-blue .sidebar-menu > li.header {
    background: transparent !important;
    color: var(--vic-dim) !important;
    font-size: 10.5px;
    font-weight: 800;
    letter-spacing: 0.08em;
}
.skin-blue .sidebar-menu > li > a {
    margin: 2px 10px;
    border-radius: 14px;
    border-left: 0 !important;
    color: var(--vic-muted) !important;
    transition: background 0.25s, color 0.25s;
}
.skin-blue .sidebar-menu > li:hover > a {
    background: rgba(255, 214, 190, 0.1) !important;
    color: #fff !important;
}
.skin-blue .sidebar-menu > li.active > a {
    background: linear-gradient(145deg, rgba(255, 233, 223, 0.35), rgba(214, 140, 110, 0.55)) !important;
    color: #fff !important;
    box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.4), 0 4px 14px rgba(214, 140, 110, 0.3);
}
.sidebar-mini.sidebar-collapse .sidebar-menu > li > a {
    margin: 2px 6px;
}

/* boxes, panels, tables */
.box,
.small-box,
.info-box,
.nav-tabs-custom,
.callout,
.modal-content {
    background: linear-gradient(155deg, rgba(255, 236, 220, 0.1), transparent 55%), var(--vic-card) !important;
    border: 1px solid var(--vic-rim) !important;
    border-top-width: 1px !important;
    border-radius: 20px !important;
    box-shadow: inset 0 1px 1px var(--vic-edge), 0 8px 22px rgba(10, 5, 3, 0.18) !important;
    color: var(--vic-ink) !important;
}
.box-header,
.box-footer,
.modal-header,
.modal-footer {
    background: transparent !important;
    border-color: rgba(255, 230, 212, 0.1) !important;
    color: var(--vic-ink) !important;
}
.box.box-primary,
.box.box-success,
.box.box-danger,
.box.box-warning,
.box.box-info {
    border-top: 1px solid var(--vic-rim) !important;
}
.box.box-primary .box-title::before,
.box.box-success .box-title::before,
.box.box-danger .box-title::before,
.box.box-warning .box-title::before,
.box.box-info .box-title::before {
    content: '';
    display: inline-block;
    width: 8px;
    height: 8px;
    margin-right: 9px;
    vertical-align: 2px;
    border-radius: 50%;
    background: var(--vic-peach);
    box-shadow: 0 0 10px var(--vic-peach);
}
.box.box-success .box-title::before {
    background: var(--vic-teal);
    box-shadow: 0 0 10px var(--vic-teal);
}
.box.box-danger .box-title::before {
    background: var(--vic-coral);
    box-shadow: 0 0 10px var(--vic-coral);
}
.box.box-warning .box-title::before {
    background: var(--vic-amber);
    box-shadow: 0 0 10px var(--vic-amber);
}
.table,
.table > thead > tr > th,
.table > tbody > tr > td,
.table > tbody > tr > th {
    background: transparent !important;
    border-color: rgba(255, 230, 212, 0.08) !important;
    color: var(--vic-ink);
}
.table > thead > tr > th,
.table > tbody > tr > th {
    color: var(--vic-dim) !important;
    font-size: 11px;
    font-weight: 800;
}
.table-hover > tbody > tr:hover > td,
.table-striped > tbody > tr:nth-of-type(odd) > td {
    background: rgba(255, 230, 212, 0.04) !important;
}

/* tabs */
.nav-tabs-custom > .nav-tabs {
    border-bottom-color: rgba(255, 230, 212, 0.1) !important;
}
.nav-tabs-custom > .nav-tabs > li > a {
    color: var(--vic-muted) !important;
    border-radius: 999px !important;
    margin: 6px 2px;
}
.nav-tabs-custom > .nav-tabs > li.active {
    border-top-color: transparent !important;
}
.nav-tabs-custom > .nav-tabs > li.active > a {
    background: #fff1e6 !important;
    color: #2a1d18 !important;
    border: 0 !important;
}
.nav-tabs-custom > .tab-content {
    background: transparent !important;
}

/* forms */
.form-control,
.select2-container--default .select2-selection--single,
.select2-container--default .select2-selection--multiple,
.input-group-addon {
    background: rgba(20, 12, 10, 0.35) !important;
    border: 1px solid var(--vic-rim) !important;
    border-radius: 12px !important;
    color: var(--vic-ink) !important;
    box-shadow: none !important;
}
.form-control:focus {
    border-color: rgba(255, 214, 190, 0.7) !important;
    box-shadow: 0 0 0 3px rgba(255, 214, 190, 0.15) !important;
}
.input-group .form-control:not(:first-child),
.input-group-addon:not(:first-child) {
    border-top-left-radius: 0 !important;
    border-bottom-left-radius: 0 !important;
}
.input-group .form-control:not(:last-child),
.input-group-addon:not(:last-child) {
    border-top-right-radius: 0 !important;
    border-bottom-right-radius: 0 !important;
}
.select2-dropdown,
.dropdown-menu {
    background: #3b2e29 !important;
    border: 1px solid var(--vic-rim) !important;
    border-radius: 14px !important;
    color: var(--vic-ink) !important;
}
.select2-container--default .select2-results__option--highlighted[aria-selected],
.dropdown-menu > li > a:hover {
    background: rgba(255, 214, 190, 0.2) !important;
    color: #fff !important;
}
.select2-container--default .select2-selection--single .select2-selection__rendered,
.dropdown-menu > li > a {
    color: var(--vic-ink) !important;
}
label,
.control-label {
    color: var(--vic-muted) !important;
}

/* buttons */
.btn {
    border-radius: 999px !important;
    font-weight: 750 !important;
    border: 1px solid transparent !important;
    transition: filter 0.25s, background 0.25s !important;
}
.btn-primary {
    background: #fff1e6 !important;
    color: #2a1d18 !important;
}
.btn-success {
    background: rgba(127, 220, 194, 0.2) !important;
    color: var(--vic-teal) !important;
    border-color: rgba(127, 220, 194, 0.35) !important;
}
.btn-danger {
    background: rgba(255, 150, 124, 0.18) !important;
    color: var(--vic-coral) !important;
    border-color: rgba(255, 150, 124, 0.35) !important;
}
.btn-warning {
    background: rgba(242, 192, 92, 0.18) !important;
    color: var(--vic-amber) !important;
    border-color: rgba(242, 192, 92, 0.35) !important;
}
.btn-default,
.btn-info {
    background: var(--vic-inner) !important;
    color: var(--vic-ink) !important;
    border-color: var(--vic-rim) !important;
}
.btn:hover {
    filter: brightness(1.12);
}

/* labels, alerts, pagination, small boxes */
.label {
    border-radius: 999px !important;
    padding: 3px 9px !important;
}
.label-success,
.bg-green {
    background: rgba(127, 220, 194, 0.2) !important;
    color: var(--vic-teal) !important;
}
.label-danger,
.bg-red {
    background: rgba(255, 150, 124, 0.2) !important;
    color: var(--vic-coral) !important;
}
.label-warning,
.bg-yellow {
    background: rgba(242, 192, 92, 0.2) !important;
    color: var(--vic-amber) !important;
}
.label-primary,
.label-info,
.label-default,
.bg-blue,
.bg-aqua {
    background: rgba(255, 207, 180, 0.2) !important;
    color: var(--vic-peach) !important;
}
.alert {
    border-radius: 16px !important;
    border: 1px solid var(--vic-rim) !important;
    background: var(--vic-inner) !important;
    color: var(--vic-ink) !important;
}
.alert-danger {
    border-color: rgba(255, 150, 124, 0.4) !important;
}
.alert-success {
    border-color: rgba(127, 220, 194, 0.4) !important;
}
.alert-warning {
    border-color: rgba(242, 192, 92, 0.4) !important;
}
.pagination > li > a,
.pagination > li > span {
    background: var(--vic-inner) !important;
    border-color: var(--vic-rim) !important;
    color: var(--vic-ink) !important;
}
.pagination > .active > a,
.pagination > .active > span {
    background: #fff1e6 !important;
    color: #2a1d18 !important;
}
.content-header > h1 > small {
    color: var(--vic-dim) !important;
}
.content-header > .breadcrumb > li > a,
.content-header > .breadcrumb > li.active {
    color: var(--vic-muted) !important;
}
.main-footer {
    border-top: 1px solid rgba(255, 230, 212, 0.08) !important;
    color: var(--vic-dim) !important;
}
.progress {
    background: rgba(255, 230, 212, 0.12) !important;
    border-radius: 99px !important;
}
.progress-bar {
    background: linear-gradient(90deg, #ffcfb4, #e9a585) !important;
}
::selection {
    background: rgba(255, 207, 180, 0.35);
}

/* ===== Vic dock layout: floating top pill + icon dock + glass stage (matches the client area) ===== */
.skin-blue .main-header { position: fixed !important; top: 14px; left: 104px; right: 24px; width: auto; max-width: 1200px; margin: 0 auto; height: 58px; border-radius: 999px; z-index: 1030;
  background: linear-gradient(160deg, rgba(255,214,190,.16), rgba(255,214,190,.05)) !important; border: 1px solid rgba(255,214,190,.3); box-shadow: inset 0 1px 0 rgba(255,255,255,.3), 0 14px 40px rgba(0,0,0,.4);
  -webkit-backdrop-filter: blur(18px) saturate(160%); backdrop-filter: blur(18px) saturate(160%); overflow: visible; }
.skin-blue .main-header .logo { background: transparent !important; width: 220px; height: 56px; line-height: 56px; border: 0 !important; }
.skin-blue .main-header .navbar { background: transparent !important; margin-left: 220px !important; min-height: 56px; border: 0; }
.skin-blue .main-header .navbar .sidebar-toggle { display: none !important; }
.skin-blue .main-header .navbar .nav > li > a { line-height: 26px; }
.skin-blue .main-sidebar { position: fixed !important; top: 50% !important; left: 20px !important; width: 64px !important; height: auto !important; max-height: calc(100vh - 40px);
  transform: translateY(-50%) !important; padding: 8px 0 !important; border-radius: 26px; z-index: 1031; overflow: visible;
  background: linear-gradient(160deg, rgba(255,214,190,.2), rgba(255,214,190,.06)) !important; border: 1px solid rgba(255,214,190,.35);
  box-shadow: inset 0 1px 0 rgba(255,255,255,.35), 0 18px 50px rgba(0,0,0,.45); -webkit-backdrop-filter: blur(18px) saturate(160%); backdrop-filter: blur(18px) saturate(160%); }
.skin-blue .main-sidebar .sidebar { padding: 0 !important; overflow: visible; }
.skin-blue .sidebar-menu { padding: 0 8px; }
.skin-blue .sidebar-menu > li.header { display: block; height: 1px; padding: 0 !important; margin: 6px 8px; font-size: 0; line-height: 0; background: rgba(255,214,190,.25) !important; }
.skin-blue .sidebar-menu > li > a { width: 46px; height: 46px; padding: 0 !important; margin: 3px 0; border-radius: 16px !important; display: flex; align-items: center; justify-content: center; position: relative; }
.skin-blue .sidebar-menu > li > a > i { margin: 0 !important; width: auto; font-size: 17px; }
.skin-blue .sidebar-menu > li > a > span { display: none !important; position: absolute; left: 60px; top: 50%; transform: translateY(-50%); white-space: nowrap; padding: 7px 12px; border-radius: 999px;
  background: rgba(20,12,9,.88); border: 1px solid rgba(255,214,190,.3); color: #fbeee4; font-size: 12px; font-weight: 700; pointer-events: none; }
.skin-blue .sidebar-menu > li > a:hover > span { display: block !important; }
.skin-blue .sidebar-menu > li.active > a { background: linear-gradient(145deg, #ffb08c, #d98a6a) !important; color: #2a1d18 !important; box-shadow: 0 6px 18px rgba(217,138,106,.45), inset 0 1px 0 rgba(255,255,255,.5); }
.skin-blue .content-wrapper, .skin-blue .main-footer, .content-wrapper { margin-left: 0 !important; padding: 96px 24px 24px 104px !important; background: transparent !important; }
.skin-blue .main-footer { padding: 16px 24px 24px 104px !important; }
.content-wrapper .content-header, .content-wrapper .content { max-width: 1200px; margin-left: auto; margin-right: auto; }
@media (max-width: 767px) {
  .skin-blue .main-header { left: 12px; right: 12px; } .skin-blue .main-header .logo { width: 120px; } .skin-blue .main-header .navbar { margin-left: 120px !important; }
  .skin-blue .main-sidebar { top: auto !important; bottom: 12px; left: 12px !important; right: 12px; width: auto !important; transform: none !important; padding: 6px !important; overflow-x: auto; }
  .skin-blue .sidebar-menu { display: flex; padding: 0 4px; } .skin-blue .sidebar-menu > li.header { width: 1px; height: 30px; margin: auto 6px; }
  .content-wrapper { padding: 84px 12px 96px 12px !important; }
}
.skin-blue .main-sidebar { bottom: auto !important; padding-top: 8px !important; min-height: 0 !important; }
.skin-blue .main-header { background: rgba(255,214,190,.09) !important; }

/* Tabs (admin & any nav-tabs): sliding-pill look */
.nav-tabs-custom > .nav-tabs, ul.nav.nav-tabs { display: inline-flex !important; flex-wrap: wrap; padding: 3px; border-radius: 999px; border: 1px solid rgba(255,214,190,.28) !important; background: rgba(255,214,190,.08); margin: 0 0 16px !important; max-width: 100%; }
.nav-tabs-custom > .nav-tabs > li, .nav-tabs > li { float: none; margin: 0 !important; }
.nav-tabs-custom > .nav-tabs > li > a, .nav-tabs > li > a { border: 0 !important; border-radius: 999px !important; min-height: 36px; padding: 9px 14px !important; margin: 0 !important; font-size: 12px; font-weight: 700; color: #cdb3a4 !important; background: transparent !important; transition: color .3s, background .35s; }
.nav-tabs-custom > .nav-tabs > li.active > a, .nav-tabs > li.active > a, .nav-tabs-custom > .nav-tabs > li.active > a:hover { background: #fff1e6 !important; color: #2a1d18 !important; box-shadow: inset 0 1px 0 #fff, 0 2px 8px rgba(0,0,0,.2); }
/* sliding pill under admin tabs (moved by the wrapper script) */
ul.nav-tabs.vic-slide > li.active > a, .nav-tabs-custom > .nav-tabs.vic-slide > li.active > a { background: transparent !important; box-shadow: none !important; color: #2a1d18 !important; }
ul.nav-tabs.vic-slide > li > a { position: relative; z-index: 1; }
.vic-tabpill { position: absolute; left: 0; top: 0; z-index: 0; border-radius: 999px; background: #fff1e6; box-shadow: inset 0 1px 0 #fff, 0 2px 8px rgba(0,0,0,.2);
  transition: transform .55s cubic-bezier(.65,0,.35,1), width .55s cubic-bezier(.65,0,.35,1), height .3s; pointer-events: none; }

/* button groups (e.g. "Admin only / All users"): spaced pills, never squashed together */
.btn-group, .btn-group-vertical { display: inline-flex !important; flex-wrap: wrap; gap: 6px; vertical-align: middle; }
.btn-group > .btn, .btn-group > .btn:first-child, .btn-group > .btn:last-child, .btn-group > .btn:not(:first-child):not(:last-child) {
  float: none !important; margin: 0 !important; border-radius: 999px !important; }
.btn-group > .btn.active, .btn-group > .btn:active { background: #fff1e6 !important; color: #2a1d18 !important; }
.btn-group .btn input[type='radio'] { display: none; }
.btn + .btn { margin-left: 6px; }
.box-footer .btn, .box-body .btn { margin-bottom: 4px; }

/* ===== exact client dock in admin (built by wrapper script from the sidebar links) ===== */
/* 10. Liquid dock -------------------------------------------------------------------- */
.vic-dock {
    position: fixed;
    z-index: 40;
    left: 20px;
    top: 50%;
    transform: translateY(-50%);
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 8px;
    border-radius: 26px;
    background: linear-gradient(160deg, rgba(255, 214, 190, 0.2), rgba(255, 214, 190, 0.06));
    border: 1px solid rgba(255, 214, 190, 0.35);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35), inset 0 -1px 0 rgba(0, 0, 0, 0.25), 0 18px 50px rgba(0, 0, 0, 0.45);
    -webkit-backdrop-filter: blur(18px) saturate(160%);
    backdrop-filter: blur(18px) saturate(160%);
}
.vic-dock-goo {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    z-index: 1;
    pointer-events: none;
    overflow: visible;
}
.vic-dock-goo path {
    fill: url(#vic-drop);
    filter: drop-shadow(0 4px 10px rgba(214, 140, 110, 0.35));
}
.vic-dock-sep {
    height: 1px;
    margin: 2px 8px;
    background: rgba(255, 214, 190, 0.35);
}
.vic-dock-item {
    position: relative;
    z-index: 2;
    width: 46px;
    height: 46px;
    flex: none;
    border-radius: 16px;
    display: grid;
    place-items: center;
    color: rgba(255, 235, 225, 0.72) !important;
    text-decoration: none !important;
}
.vic-dock-item::before {
    content: '';
    position: absolute;
    inset: 3px;
    border-radius: 50%;
    background: rgba(255, 214, 190, 0.16);
    opacity: 0;
    transform: scale(0.7);
    transition: opacity 0.3s, transform 0.3s;
}
.vic-dock-item:hover::before {
    opacity: 1;
    transform: scale(1);
}
.vic-dock-item[data-active='true']::before {
    opacity: 0;
}
.vic-dock-item:hover,
.vic-dock-item[data-active='true'] {
    color: #fff !important;
}
.vic-dock-item:focus-visible {
    outline: 2px solid #fff;
    outline-offset: 2px;
}
.vic-dock-icon {
    position: relative;
    z-index: 2;
    width: 21px;
    height: 21px;
    transition: transform 0.5s cubic-bezier(0.25, 1.25, 0.45, 1);
}
.vic-dock-tip {
    position: absolute;
    left: 58px;
    top: 50%;
    transform: translate(-4px, -50%);
    white-space: nowrap;
    font-size: 12px;
    font-weight: 700;
    padding: 4px 9px;
    border-radius: 8px;
    background: rgba(20, 12, 10, 0.9);
    color: #fff;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.15s, transform 0.15s;
}
.vic-dock-item:hover .vic-dock-tip {
    opacity: 1;
    transform: translate(0, -50%);
}
@media (min-width: 701px) and (max-height: 760px) {
    .vic-dock {
        gap: 2px;
        padding: 6px;
    }
    .vic-dock-item {
        width: 40px;
        height: 40px;
    }
}
@media (min-width: 701px) and (max-height: 600px) {
    .vic-dock {
        max-height: calc(100vh - 20px);
        overflow-y: auto;
        scrollbar-width: none;
    }
    .vic-dock-item {
        width: 36px;
        height: 36px;
    }
}


.skin-blue .main-sidebar { display: none !important; }
.vic-dock { z-index: 1040; }
.vic-dock-item { color: #e9d6c9; }
@media (max-width: 767px) {
  .vic-dock { top: auto; bottom: 12px; left: 50%; transform: translateX(-50%); flex-direction: row; max-width: calc(100vw - 24px); overflow-x: auto; }
  .vic-dock-sep { width: 1px !important; height: 26px !important; margin: auto 4px !important; }
  .vic-dock-tip { display: none !important; }
}

/* admin top bar: one clean pill, no rectangle behind it */
.skin-blue .main-header { background: transparent !important; border: 0 !important; box-shadow: none !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; border-radius: 0 !important; overflow: visible !important; }
.skin-blue .main-header::before { content: ''; position: absolute; inset: 0; z-index: 0; border-radius: 999px; background: linear-gradient(160deg, rgba(255,214,190,.18), rgba(255,214,190,.06)), rgba(44,32,29,.5); border: 1px solid rgba(255,214,190,.3);
  box-shadow: inset 0 1px 0 rgba(255,255,255,.3), 0 14px 40px rgba(0,0,0,.4); pointer-events: none; display: block; }
.skin-blue .main-header > * { position: relative; z-index: 1; }
.skin-blue .main-header .navbar, .skin-blue .main-header .logo { box-shadow: none !important; border: 0 !important; background: transparent !important; }
.skin-blue .main-header .navbar, .skin-blue .main-header .logo { -webkit-backdrop-filter: none !important; backdrop-filter: none !important; }

/* DreamNodes logo */
:root { --vic-logo: url(data:image/png;base64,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); }
.skin-blue .main-header .logo .logo-lg::before, .skin-blue .main-header .logo .logo-mini::before { content: ''; display: inline-block; vertical-align: -11px; width: 36px; height: 36px; margin-right: 10px; background: var(--vic-logo) center / contain no-repeat; filter: drop-shadow(0 2px 8px rgba(120,140,255,.35)); }
.skin-blue .main-header .logo .logo-mini { display: none !important; }
.skin-blue .main-header .logo, .skin-blue .main-header .logo .logo-lg { white-space: nowrap !important; overflow: visible !important; }
.skin-blue .main-header .logo .logo-lg { font-size: 18px !important; }

</style>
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

@endverbatim
