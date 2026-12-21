/* ═══════════════════════════════════════════════════════
   id-registry.js — Quick Verify (public ID status check).
   Used by BOTH language versions of the page:
     /gov/systems/id/registry      (English, <html lang="en">)
     /gov/ms/systems/id/registry   (Bahasa Malaysia, <html lang="ms">)
   The page's <html lang> picks the strings below; keep the two
   tables in step.

   Needs the Firebase module on the page (window._db, _firetop,
   _fbReady). Reads citizens_public/{id}, which holds { status } only.
═══════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const BM = (document.documentElement.lang || '').toLowerCase().startsWith('ms');
  const LOCALE = BM ? 'ms-MY' : 'en-GB';

  const STRINGS = {
    en: {
      status: {
        active:    { label: 'VERIFIED · ACTIVE CITIZEN',   valText: 'Active' },
        revoked:   { label: 'REVOKED · CITIZENSHIP ENDED', valText: 'Revoked' },
        suspended: { label: 'SUSPENDED · UNDER REVIEW',    valText: 'Suspended' }
      },
      queried: 'Queried',
      badFormat: ['ERROR · INVALID FORMAT', 'Invalid ID Format', 'Expected format: YYYY-##### (e.g. 2026-00001)'],
      noDb: ['ERROR · DB UNAVAILABLE', 'Database Not Configured', 'The registry database is not connected.'],
      notFound: (id) => ['ERROR · 404 NOT FOUND', 'No Record Found', `"${id}" does not exist in the registry.`],
      failed: (msg) => ['ERROR · QUERY FAILED', 'Registry Unavailable', msg]
    },
    ms: {
      status: {
        active:    { label: 'DISAHKAN · RAKYAT AKTIF',            valText: 'Aktif' },
        revoked:   { label: 'DITARIK BALIK · KEWARGANEGARAAN TAMAT', valText: 'Ditarik balik' },
        suspended: { label: 'DIGANTUNG · DALAM SEMAKAN',          valText: 'Digantung' }
      },
      queried: 'Disemak',
      badFormat: ['RALAT · FORMAT TIDAK SAH', 'Format ID Tidak Sah', 'Format yang betul: YYYY-##### (cth. 2026-00001)'],
      noDb: ['RALAT · PANGKALAN DATA TIDAK TERSEDIA', 'Pangkalan Data Tidak Dikonfigurasi', 'Pangkalan data daftar tidak bersambung.'],
      notFound: (id) => ['RALAT · 404 TIDAK DITEMUI', 'Tiada Rekod Ditemui', `"${id}" tiada dalam daftar.`],
      failed: (msg) => ['RALAT · SEMAKAN GAGAL', 'Daftar Tidak Tersedia', msg]
    }
  };
  const T = STRINGS[BM ? 'ms' : 'en'];
  const STATUS_CFG = {
    active:    { cls: 'active',    valCls: 'emerald' },
    revoked:   { cls: 'revoked',   valCls: 'red' },
    suspended: { cls: 'suspended', valCls: 'gold' }
  };
  const label = (s) => T.status[s] || T.status.active;
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const $ = (id) => document.getElementById(id);

  function toggleMenu() { $('mobileMenu').classList.toggle('open'); }

  const inp = $('idInput');
  inp.addEventListener('input', function () { this.value = this.value.toUpperCase().replace(/[^0-9-]/g, ''); });
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') lookupID(); });

  function showState(name) {
    ['stateIdle', 'stateLoading', 'stateError', 'stateResult'].forEach((id) => {
      const el = $(id);
      el.style.display = id === name ? (id === 'stateLoading' ? 'flex' : 'block') : 'none';
    });
  }
  function showError(parts) {
    $('errCode').textContent = parts[0];
    $('errMsg').textContent = parts[1];
    $('errSub').textContent = parts[2];
    showState('stateError');
  }

  // Session-only, ID + status. No names: nothing personal ever
  // enters this page's memory in the first place.
  const session = [];
  function addRecent(id, status) {
    if (session.find((r) => r.id === id)) return;
    session.unshift({ id, status, ts: new Date() });
    const list = $('recentList'), empty = $('recentEmpty');
    if (empty) empty.style.display = 'none';
    list.innerHTML = '';
    session.slice(0, 8).forEach((r) => {
      const div = document.createElement('div'); div.className = 'recent-item';
      div.onclick = () => { inp.value = r.id.replace('THELOL-', ''); lookupID(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
      const ts = r.ts.toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' });
      div.innerHTML = `<span class="recent-item-id">${esc(r.id)}</span><span class="recent-item-ts">${esc(label(r.status).valText)} · ${esc(ts)}</span>`;
      list.appendChild(div);
    });
  }

  function renderResult(id, data) {
    const parts = id.split('-'), year = parts[1] || '????', seq = parts[2] || '?????';
    const status = String(data.status || 'active').toLowerCase();
    const sCfg = STATUS_CFG[status] || STATUS_CFG.active;
    $('resBadge').className = `result-verified-badge ${sCfg.cls}`;
    $('resBadgeText').textContent = label(status).label;
    $('resIdYear').textContent = year;
    $('resIdSeq').textContent = seq;
    const sEl = $('resStatus'); sEl.textContent = label(status).valText; sEl.className = `result-field-val ${sCfg.valCls}`;
    $('resFooterTs').textContent = `${T.queried}: ${new Date().toUTCString()}`;
    showState('stateResult');
    addRecent(id, status);
    window.statsTrackEvent?.('registry_searches');
  }

  async function lookupID() {
    const raw = inp.value.trim().toUpperCase(); if (!raw) return;
    let fullID;
    if (/^THELOL-\d{4}-\d{5}$/.test(raw)) fullID = raw;
    else if (/^\d{4}-\d{5}$/.test(raw)) fullID = 'THELOL-' + raw;
    else { showError(T.badFormat); return; }
    showState('stateLoading');
    let attempts = 0; while (!window._fbReady && attempts < 30) { await new Promise((r) => setTimeout(r, 100)); attempts++; }
    if (!window._fbReady || !window._db) { showError(T.noDb); return; }
    try {
      const { doc, getDoc } = window._firetop;
      // Reads citizens_public: only { status } lives there.
      const snap = await getDoc(doc(window._db, 'citizens_public', fullID));
      if (!snap.exists()) { showError(T.notFound(fullID)); return; }
      renderResult(fullID, snap.data());
    } catch (err) { showError(T.failed(String(err && err.message || err))); }
  }

  window.toggleMenu = toggleMenu;
  window.lookupID = lookupID;

  const queryID = new URLSearchParams(window.location.search).get('id');
  if (queryID) { inp.value = queryID.toUpperCase().replace('THELOL-', ''); setTimeout(() => lookupID(), 600); }
})();
