/* ═══════════════════════════════════════════════════════
   id-card.js — draws the signed-in citizen's Digital ID card.
   Used by BOTH language versions of the page:
     /gov/systems/id/id-card      (English, <html lang="en">)
     /gov/ms/systems/id/id-card   (Bahasa Malaysia, <html lang="ms">)
   The page's <html lang> picks the strings below; keep the two
   tables in step. The sign-in / claim / admin-preview logic is in
   id-card-auth.js (a module), which calls the functions exported
   at the bottom of this file.

   The machine-readable zone (MRZ) at the bottom of the card always
   uses the English tier name, whatever the page language.
═══════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const BM = (document.documentElement.lang || '').toLowerCase().startsWith('ms');
  const P = BM ? '/gov/ms' : '/gov';

  const STRINGS = {
    en: {
      status: {
        active:    { text: 'ACTIVE',       tierCard: 'Citizen' },
        revoked:   { text: 'REVOKED',      tierCard: 'Revoked' },
        suspended: { text: 'UNDER REVIEW', tierCard: 'Suspended' }
      },
      tier: {
        citizen:  { label: 'Citizen',          cardLabel: 'Standard Citizen' },
        senior:   { label: 'Senior Citizen',   cardLabel: 'Senior Citizen' },
        elder:    { label: 'Elder',            cardLabel: 'Elder Citizen' },
        founding: { label: 'Founding Citizen', cardLabel: 'Founding Citizen' }
      },
      revokedNotice: 'NOTICE: This citizenship has been revoked. This card is no longer valid for official use.',
      suspendedNotice: 'NOTICE: This citizenship is currently suspended and under review by The Black House.',
      territory: 'Mainland Legiona',
      walletLinked: 'TL$ Linked',
      walletNone: 'Not Linked',
      invalidated: 'Invalidated',
      underReview: 'Under Review',
      underReviewLc: 'Under review',
      liveRegistry: 'Live Registry',
      noExpiry: 'No expiry',
      retrieved: 'Retrieved',
      preparing: 'Preparing PNG…',
      rendererFailed: 'Renderer failed.',
      exportFailed: 'Export failed — try Print instead.',
      downloaded: (f) => `Downloaded ${f}`,
      failed: (m) => `Failed: ${m}`,
      copied: 'Copied',
      copiedTo: (id) => `Copied ${id} to clipboard`,
      // used by id-card-auth.js
      signInFailed: 'Sign-in failed — please try again.',
      previewNotFound: (id) => ['PREVIEW-404', 'Record Not Found', `No citizen record exists for ${id}.`],
      previewError: (m) => ['PREVIEW-ERR', 'Unable to Load Preview', m],
      loadError: (m) => ['LOAD-ERR', 'Unable to Load Card', m],
      claimBadId: 'Enter your ID as THELOL-YYYY-#####.',
      claimNoCode: 'Enter the claim code from your approval DM.',
      claimSignIn: 'Please sign in again.',
      claimNoMatch: "That ID and code don't match an unclaimed record. Double-check both, or contact The Black House."
    },
    ms: {
      status: {
        active:    { text: 'AKTIF',          tierCard: 'Rakyat' },
        revoked:   { text: 'DITARIK BALIK',  tierCard: 'Ditarik balik' },
        suspended: { text: 'DALAM SEMAKAN',  tierCard: 'Digantung' }
      },
      tier: {
        citizen:  { label: 'Rakyat',          cardLabel: 'Rakyat Biasa' },
        senior:   { label: 'Rakyat Kanan',    cardLabel: 'Rakyat Kanan' },
        elder:    { label: 'Rakyat Veteran',  cardLabel: 'Rakyat Veteran' },
        founding: { label: 'Rakyat Pengasas', cardLabel: 'Rakyat Pengasas' }
      },
      revokedNotice: 'NOTIS: Kewarganegaraan ini telah ditarik balik. Kad ini tidak lagi sah untuk kegunaan rasmi dalam permainan.',
      suspendedNotice: 'NOTIS: Kewarganegaraan ini sedang digantung dan dalam semakan The Black House.',
      territory: 'Tanah Besar Legiona',
      walletLinked: 'TL$ Dipautkan',
      walletNone: 'Tidak Dipautkan',
      invalidated: 'Tidak Sah',
      underReview: 'Dalam Semakan',
      underReviewLc: 'Dalam semakan',
      liveRegistry: 'Daftar Masa Nyata',
      noExpiry: 'Tiada tarikh luput',
      retrieved: 'Diambil',
      preparing: 'Menyediakan PNG…',
      rendererFailed: 'Pemapar gagal dimuatkan.',
      exportFailed: 'Eksport gagal. Cuba Cetak.',
      downloaded: (f) => `Dimuat turun: ${f}`,
      failed: (m) => `Gagal: ${m}`,
      copied: 'Disalin',
      copiedTo: (id) => `${id} disalin ke papan keratan`,
      signInFailed: 'Log masuk gagal. Sila cuba lagi.',
      previewNotFound: (id) => ['PRATONTON-404', 'Rekod Tidak Ditemui', `Tiada rekod rakyat untuk ${id}.`],
      previewError: (m) => ['RALAT PRATONTON', 'Pratonton Tidak Dapat Dimuatkan', m],
      loadError: (m) => ['RALAT MEMUATKAN', 'Kad Tidak Dapat Dimuatkan', m],
      claimBadId: 'Masukkan ID anda dalam format THELOL-YYYY-#####.',
      claimNoCode: 'Masukkan kod tuntutan daripada mesej kelulusan anda.',
      claimSignIn: 'Sila log masuk semula.',
      claimNoMatch: 'ID dan kod itu tidak sepadan dengan mana-mana rekod yang belum dituntut. Semak kedua-duanya, atau hubungi The Black House.'
    }
  };
  const T = STRINGS[BM ? 'ms' : 'en'];
  const EN = STRINGS.en;

  const STATUS_CFG = {
    active:    { chip: 'active',    bar: '' },
    revoked:   { chip: 'revoked',   bar: 'revoked' },
    suspended: { chip: 'suspended', bar: 'suspended' }
  };
  const TIER_BADGE = { citizen: 'citizen', senior: 'senior', elder: 'elder', founding: 'founding' };
  const $ = (id) => document.getElementById(id);

  function toggleMenu() { $('mobileMenu').classList.toggle('open'); }

  function showState(id) {
    ['signinGate', 'claimGate', 'stateLoading', 'stateError', 'stateResult'].forEach((x) => {
      const el = $(x);
      if (!el) return;
      el.style.display = (x === id) ? (id === 'stateResult' ? 'flex' : 'block') : 'none';
    });
  }

  function showLoadError(code, msg, sub) {
    $('errCode').textContent = code;
    $('errMsg').textContent = msg;
    $('errSub').textContent = sub || '';
    showState('stateError');
  }

  function formatDateLike(v) { return v || null; }
  function hashID(id) { let h = 0; for (let i = 0; i < id.length; i++) { h = (h * 31 + id.charCodeAt(i)) | 0; } return Math.abs(h); }
  function makeVerifyCode(id) { return 'NIS-' + String(hashID(id)).slice(0, 6).padStart(6, '0'); }

  function renderCard(id, data) {
    $('adminPreviewBanner').style.display = 'none';
    const parts = id.split('-'), year = parts[1] || '????', seq = parts[2] || '?????';
    const status = String(data.status || 'active').toLowerCase();
    const tier = String(data.tier || 'citizen').toLowerCase();
    const sKey = STATUS_CFG[status] ? status : 'active';
    const tKey = TIER_BADGE[tier] ? tier : 'citizen';
    const sCfg = STATUS_CFG[sKey], sTxt = T.status[sKey], tTxt = T.tier[tKey];

    const bar = $('cardStatusBar'); bar.className = 'id-card-status-bar' + (sCfg.bar ? ' ' + sCfg.bar : '');
    const chip = $('cardStatusChip'); chip.className = 'id-card-status-chip ' + sCfg.chip;
    $('cardStatusText').textContent = sTxt.text;

    const stamp = $('cardStatusStamp'); stamp.className = 'id-card-status-stamp'; stamp.textContent = '';
    if (status === 'revoked' || status === 'suspended') { stamp.classList.add('show', status); stamp.textContent = sTxt.text; }

    const rb = $('revokedBanner'); rb.style.borderColor = ''; rb.style.background = ''; rb.querySelector('.revoked-banner-text').style.color = '';
    if (status === 'revoked') { rb.classList.add('show'); $('revokedText').textContent = T.revokedNotice; }
    else if (status === 'suspended') { rb.classList.add('show'); $('revokedText').textContent = T.suspendedNotice; rb.style.borderColor = 'var(--gold)'; rb.style.background = 'var(--gold-dim)'; rb.querySelector('.revoked-banner-text').style.color = 'var(--gold)'; }
    else { rb.classList.remove('show'); }

    const tb = $('cardTierBadge'); tb.className = 'id-card-tier-badge ' + TIER_BADGE[tKey]; tb.textContent = tTxt.label;
    $('cardTierText').textContent = tTxt.cardLabel;
    $('cardUsername').textContent = data.username || '—';
    $('cardIssued').textContent = data.issuedDate || '—';
    $('cardTerritory').textContent = data.territory || T.territory;
    const wEl = $('cardWallet'); wEl.textContent = data.walletLinked ? T.walletLinked : T.walletNone; wEl.className = 'id-card-field-val ' + (data.walletLinked ? 'em' : '');
    $('cardVerification').textContent = status === 'revoked' ? T.invalidated : status === 'suspended' ? T.underReview : T.liveRegistry;
    $('cardValidUntil').textContent = formatDateLike(data.validUntil || data.expiryDate || data.expiresAt) || (status === 'revoked' ? T.invalidated : status === 'suspended' ? T.underReviewLc : T.noExpiry);

    $('cardVerifyCode').textContent = makeVerifyCode(id);
    const qrSeed = hashID(id); $('cardQr').style.backgroundPosition = `${qrSeed % 8}px ${qrSeed % 6}px, ${qrSeed % 10}px ${qrSeed % 7}px, ${qrSeed % 14}px 0`;
    $('cardIdYear').textContent = year; $('cardIdSeq').textContent = seq;

    const uname = String(data.username || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const mrz = `THELOL${uname.padEnd(10, '<').slice(0, 10)}${year}${seq}<<${EN.tier[tKey].label.replace(/ /g, '<').toUpperCase()}`;
    $('cardMrz').textContent = mrz + '<'.repeat(Math.max(0, 80 - mrz.length));

    const img = $('cardAvatarImg'), ph = $('cardAvatarPlaceholder');
    img.style.display = 'none'; img.removeAttribute('src'); ph.style.display = 'flex';
    if (data.username) {
      img.crossOrigin = 'anonymous';
      img.src = (!data.platform || data.platform === 'java')
        ? `https://tabavatars.net/avatar/?username=${encodeURIComponent(data.username)}&type=helm`
        : `https://tabavatars.net/avatar/?username=${encodeURIComponent(data.username)}&type=helm&platform=bedrock`;
      img.onload = () => { img.style.display = 'block'; ph.style.display = 'none'; };
      img.onerror = () => { img.style.display = 'none'; ph.style.display = 'flex'; };
    }
    $('registryLink').href = `${P}/systems/id/registry?id=${encodeURIComponent(id)}`;
    $('actionMeta').textContent = `${T.retrieved}: ${new Date().toUTCString()}`;
    showState('stateResult');
  }

  function statsPrint() { window.statsTrackEvent?.('id_card_prints'); window.print(); }

  async function downloadCardPNG() {
    const card = $('theCard'), meta = $('actionMeta'); if (!card) return;
    const fid = `THELOL-${$('cardIdYear').textContent}-${$('cardIdSeq').textContent}`;
    meta.textContent = T.preparing;
    try {
      if (!window.html2canvas) {
        await new Promise((res, rej) => {
          const s = document.createElement('script');
          s.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
          s.onload = res; s.onerror = () => rej(new Error(T.rendererFailed));
          document.head.appendChild(s);
        });
      }
      await document.fonts?.ready;
      const pt = card.style.transition, pf = card.style.transform; card.style.transition = 'none'; card.style.transform = 'none';
      const canvas = await window.html2canvas(card, { scale: 3, useCORS: true, allowTaint: false, backgroundColor: '#111111', logging: false, imageTimeout: 10000 });
      card.style.transition = pt; card.style.transform = pf;
      canvas.toBlob((blob) => {
        if (!blob) { meta.textContent = T.exportFailed; return; }
        const url = URL.createObjectURL(blob), a = document.createElement('a');
        a.href = url; a.download = `${fid}-card.png`; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        meta.textContent = T.downloaded(`${fid}-card.png`);
        window.statsTrackEvent?.('id_card_downloads');
      }, 'image/png');
    } catch (err) { meta.textContent = T.failed(err.message); }
  }

  function copyID(evt) {
    const year = $('cardIdYear').textContent, seq = $('cardIdSeq').textContent;
    if (year && seq && year !== '????') {
      const cid = `THELOL-${year}-${seq}`;
      navigator.clipboard.writeText(cid).then(() => {
        const btn = evt?.target?.closest('button'), meta = $('actionMeta');
        if (!btn) return;
        const orig = btn.innerHTML;
        btn.textContent = T.copied; meta.textContent = T.copiedTo(cid);
        setTimeout(() => { btn.innerHTML = orig; }, 1600);
      });
    }
  }

  // Used by the page's onclick attributes and by id-card-auth.js.
  window.ID_CARD_T = T;
  window.toggleMenu = toggleMenu;
  window.showState = showState;
  window.showLoadError = showLoadError;
  window.renderCard = renderCard;
  window.statsPrint = statsPrint;
  window.downloadCardPNG = downloadCardPNG;
  window.copyID = copyID;
})();
