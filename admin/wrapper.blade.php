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
