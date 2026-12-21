/* ═══════════════════════════════════════════════════════
   citizenship-status.js — the application status checker.
   Used by BOTH language versions of the page:
     /gov/systems/citizenship/status      (English, <html lang="en">)
     /gov/ms/systems/citizenship/status   (Bahasa Malaysia, <html lang="ms">)
   The page's <html lang> picks the strings below; keep the two
   tables in step.

   Needs, on the page: avatar.js (mcSetAvatar), the Firebase module
   that sets window._statusDB / _statusFire / _fbReady, and stats.js
   (statsTrackEvent, optional).

   Every value read from Firestore or the URL is escaped before it
   goes into innerHTML (an applicant chooses their own IGN, and ?ref=
   comes from whoever wrote the link).
═══════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const BM = (document.documentElement.lang || '').toLowerCase().startsWith('ms');
  const P = BM ? '/gov/ms' : '/gov';
  const ACT_URL = 'https://drive.google.com/file/d/1Wm2S_fShn2nM1zVSt51FC5neLia5VxOK/view?usp=drive_link';
  const REF_RE = /^THELOL-CTZN-\d{4}-\d{4}$/;

  const STRINGS = {
    en: {
      status: {
        approved: {
          label: 'Approved',
          message: 'Your citizenship application has been <strong>approved</strong> by the Office of the President. You are now a recognised citizen of The Legend of Legiona for the current Kawaiisho: Season 3. Welcome — uphold your obligations and represent the nation with pride.',
          actions: [
            { label: 'Read Your Rights & Obligations →', href: P + '/systems/citizenship/#obligations', primary: true },
            { label: 'View Citizenship Act', href: ACT_URL, primary: false, ext: true }
          ]
        },
        rejected: {
          label: 'Rejected',
          message: "Your citizenship application has been <strong>rejected</strong> by the Office of the President. The Government's decision on all applications is final. If you believe this is an error, contact the Government via the method provided in your application. Do not resubmit without contacting us first.",
          actions: [{ label: '← Back to Citizenship Info', href: P + '/systems/citizenship/', primary: false }]
        },
        pending: {
          label: 'Pending Review',
          message: 'Your application has been <strong>received</strong> by the Office of the President and is awaiting review. No action is required from you at this time. Do not resubmit. You will be contacted once a decision has been made.',
          actions: [{ label: '← Back to Citizenship Info', href: P + '/systems/citizenship/', primary: false }]
        },
        under_review: {
          label: 'Under Review',
          message: 'Your application is <strong>actively being reviewed</strong> by the Office of the President. A decision is expected soon. No further action is required. You will be notified via your contact details once the review is complete.',
          actions: [{ label: '← Back to Citizenship Info', href: P + '/systems/citizenship/', primary: false }]
        },
        not_found: {
          label: 'Not Found',
          message: `No application matching this reference number was found in the official registry. This may mean:<br><br>
            &nbsp;&nbsp;· The reference number was entered incorrectly — check for typos<br>
            &nbsp;&nbsp;· Your application has not yet been entered into the registry<br>
            &nbsp;&nbsp;· The reference number does not exist<br><br>
            If you submitted recently, allow some time before checking again.`,
          actions: [
            { label: 'Submit New Application →', href: P + '/systems/citizenship/apply', primary: true },
            { label: '← Citizenship Info', href: P + '/systems/citizenship/', primary: false }
          ]
        }
      },
      nisIssued: 'THELOLGOV-NIS · National ID Issued',
      nisActive: 'ACTIVE',
      nisLabel: 'Your The LoL National ID Number',
      nisDesc: 'This is your National Identification number for The Legend of Legiona. Use it to access your Digital ID Card and all linked government services including the TL$ Digital Wallet. First time opening your card: sign in with Google, then enter this ID once to link it to your account.',
      viewCard: 'View Digital ID Card →',
      verify: 'Verify in Registry →',
      copyId: '⧉ Copy ID',
      copied: '✓ Copied!',
      nisPending: '<strong>National ID Pending Issuance —</strong> Your citizenship has been approved. The Black House will issue your The LoL National ID shortly. Check back here — your ID number will appear once issued.',
      cells: { ref: 'Reference', ign: 'IGN', type: 'Type', submitted: 'Submitted', processed: 'Processed', era: 'Era' },
      typeRenew: 'Renewal',
      typeNew: 'New Application',
      noteFrom: 'Note from the Office of the President',
      cardTitle: 'Citizenship Application',
      checkAnother: 'Check Another',
      badFormat: 'The format entered does not match a valid reference number. Expected: THELOL-CTZN-YYYY-####',
      unavailable: 'The status registry is currently unavailable. If you submitted recently, your application is being processed. Please try again shortly.',
      registryError: 'A registry error occurred. Check your connection and try again.'
    },
    ms: {
      status: {
        approved: {
          label: 'Diluluskan',
          message: 'Permohonan kewarganegaraan anda telah <strong>diluluskan</strong> oleh Pejabat Presiden. Anda kini rakyat The Legend of Legiona yang diiktiraf (dalam permainan) bagi Kawaiisho: Season 3 semasa. Selamat datang: tunaikan tanggungjawab anda dan wakili negara dengan bangga.',
          actions: [
            { label: 'Baca Hak & Tanggungjawab Anda →', href: P + '/systems/citizenship/#obligations', primary: true },
            { label: 'Lihat Akta Kewarganegaraan (EN)', href: ACT_URL, primary: false, ext: true, hreflang: 'en' }
          ]
        },
        rejected: {
          label: 'Ditolak',
          message: 'Permohonan kewarganegaraan anda telah <strong>ditolak</strong> oleh Pejabat Presiden. Keputusan Kerajaan bagi semua permohonan adalah muktamad. Jika anda percaya ini satu kesilapan, hubungi Kerajaan melalui cara yang anda berikan dalam permohonan. Jangan hantar semula tanpa menghubungi kami terlebih dahulu.',
          actions: [{ label: '← Kembali ke Maklumat Kewarganegaraan', href: P + '/systems/citizenship/', primary: false }]
        },
        pending: {
          label: 'Menunggu Semakan',
          message: 'Permohonan anda telah <strong>diterima</strong> oleh Pejabat Presiden dan sedang menunggu semakan. Tiada tindakan diperlukan daripada anda buat masa ini. Jangan hantar semula. Anda akan dihubungi apabila keputusan dibuat.',
          actions: [{ label: '← Kembali ke Maklumat Kewarganegaraan', href: P + '/systems/citizenship/', primary: false }]
        },
        under_review: {
          label: 'Dalam Semakan',
          message: 'Permohonan anda <strong>sedang disemak</strong> oleh Pejabat Presiden. Keputusan dijangka tidak lama lagi. Tiada tindakan lanjut diperlukan. Anda akan dimaklumkan melalui butiran hubungan anda apabila semakan selesai.',
          actions: [{ label: '← Kembali ke Maklumat Kewarganegaraan', href: P + '/systems/citizenship/', primary: false }]
        },
        not_found: {
          label: 'Tidak Ditemui',
          message: `Tiada permohonan yang sepadan dengan nombor rujukan ini ditemui dalam daftar rasmi. Ini mungkin bermaksud:<br><br>
            &nbsp;&nbsp;· Nombor rujukan dimasukkan dengan salah: semak kesilapan ejaan<br>
            &nbsp;&nbsp;· Permohonan anda belum dimasukkan ke dalam daftar<br>
            &nbsp;&nbsp;· Nombor rujukan itu tidak wujud<br><br>
            Jika anda baru sahaja menghantar, tunggu sebentar sebelum menyemak semula.`,
          actions: [
            { label: 'Hantar Permohonan Baharu →', href: P + '/systems/citizenship/apply', primary: true },
            { label: '← Maklumat Kewarganegaraan', href: P + '/systems/citizenship/', primary: false }
          ]
        }
      },
      nisIssued: 'THELOLGOV-NIS · ID Kebangsaan Dikeluarkan',
      nisActive: 'AKTIF',
      nisLabel: 'Nombor ID Kebangsaan The LoL Anda',
      nisDesc: 'Ini nombor Pengenalan Kebangsaan (dalam permainan) anda bagi The Legend of Legiona. Gunakannya untuk membuka Kad ID Digital anda dan semua perkhidmatan kerajaan yang berkaitan, termasuk Dompet Digital TL$. Kali pertama membuka kad anda: log masuk dengan Google, kemudian masukkan ID ini sekali untuk memautkannya ke akaun anda.',
      viewCard: 'Lihat Kad ID Digital →',
      verify: 'Sahkan dalam Daftar →',
      copyId: '⧉ Salin ID',
      copied: '✓ Disalin!',
      nisPending: '<strong>ID Kebangsaan Belum Dikeluarkan —</strong> Kewarganegaraan anda telah diluluskan. The Black House akan mengeluarkan ID Kebangsaan The LoL anda tidak lama lagi. Semak semula di sini: nombor ID anda akan dipaparkan sebaik sahaja dikeluarkan.',
      cells: { ref: 'Rujukan', ign: 'IGN', type: 'Jenis', submitted: 'Dihantar', processed: 'Diproses', era: 'Era' },
      typeRenew: 'Pembaharuan',
      typeNew: 'Permohonan Baharu',
      noteFrom: 'Nota daripada Pejabat Presiden',
      cardTitle: 'Permohonan Kewarganegaraan',
      checkAnother: 'Semak Rujukan Lain',
      badFormat: 'Format yang dimasukkan tidak sepadan dengan nombor rujukan yang sah. Format yang betul: THELOL-CTZN-YYYY-####',
      unavailable: 'Daftar status tidak dapat dicapai buat masa ini. Jika anda baru sahaja menghantar, permohonan anda sedang diproses. Sila cuba lagi sebentar nanti.',
      registryError: 'Berlaku ralat daftar. Semak sambungan anda dan cuba lagi.'
    }
  };
  const T = STRINGS[BM ? 'ms' : 'en'];
  const CLASSES = {
    approved: 'approved', rejected: 'rejected', pending: 'pending', under_review: 'under_review', not_found: 'not_found'
  };

  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const $ = (id) => document.getElementById(id);

  function buildNisBlock(entry) {
    if (entry.status === 'approved' && entry.thelol_id) {
      const id = String(entry.thelol_id).toUpperCase();
      return `
        <div class="nis-block">
          <div class="nis-block-header">
            <span class="nis-block-header-dot"></span>
            <span class="nis-block-header-label">${T.nisIssued}</span>
            <span class="nis-block-header-badge">${T.nisActive}</span>
          </div>
          <div class="nis-block-body">
            <span class="nis-id-label">${T.nisLabel}</span>
            <span class="nis-id-number">${esc(id)}</span>
            <p class="nis-id-desc">${T.nisDesc}</p>
            <div class="nis-actions">
              <a href="${P}/systems/id/id-card" class="nis-btn nis-btn-primary">${T.viewCard}</a>
              <a href="${P}/systems/id/registry?id=${encodeURIComponent(id)}" class="nis-btn nis-btn-ghost">${T.verify}</a>
              <button type="button" class="nis-btn nis-copy-btn" data-copy-id="${esc(id)}">${T.copyId}</button>
            </div>
          </div>
        </div>`;
    }
    if (entry.status === 'approved') {
      return `
        <div class="nis-pending">
          <span class="nis-pending-icon">⏳</span>
          <span class="nis-pending-text">${T.nisPending}</span>
        </div>`;
    }
    return '';
  }

  function copyNisId(id, btn) {
    navigator.clipboard.writeText(id).then(() => {
      btn.classList.add('copied'); btn.textContent = T.copied;
      setTimeout(() => { btn.classList.remove('copied'); btn.textContent = T.copyId; }, 2400);
    });
  }

  function renderResult(entry) {
    const panel = $('resultPanel');
    const key = CLASSES[entry.status] ? entry.status : 'not_found';
    const config = T.status[key];
    const how = $('howSection');

    if (entry.ref && REF_RE.test(entry.ref)) {
      history.replaceState(null, '', `?ref=${encodeURIComponent(entry.ref)}`);
    }

    window.statsTrackEvent?.('status_checks');
    if (entry.status && entry.status !== 'not_found') {
      window.statsTrackEvent?.('status_result_' + entry.status);
    }

    const C = T.cells;
    const cells = [];
    if (entry.ref)       cells.push({ lbl: C.ref,       val: entry.ref });
    if (entry.ign)       cells.push({ lbl: C.ign,       val: entry.ign });
    if (entry.type)      cells.push({ lbl: C.type,      val: entry.type === 'renew' ? T.typeRenew : T.typeNew });
    if (entry.submitted) cells.push({ lbl: C.submitted, val: entry.submitted });
    if (entry.processed) cells.push({ lbl: C.processed, val: entry.processed });
    if (entry.era)       cells.push({ lbl: C.era,       val: entry.era });

    const metaHTML = cells.length ? `<div class="result-meta-grid">${cells.map((c) => `<div class="meta-cell"><span class="meta-lbl">${c.lbl}</span><span class="meta-val">${esc(c.val)}</span></div>`).join('')}</div>` : '';
    // The public note is written by an admin in the dashboard (English or BM,
    // whichever they typed); it is shown as plain text.
    const publicNote = String(entry.public_note || '').trim();
    const noteHTML = publicNote ? `<div class="result-public-note"><span class="note-lbl">${T.noteFrom}</span>${esc(publicNote)}</div>` : '';
    const actionsHTML = config.actions.map((a) => `<a href="${a.href}" class="action-btn ${a.primary ? 'action-btn-primary' : 'action-btn-ghost'}"${a.ext ? ' target="_blank" rel="noopener noreferrer"' : ''}${a.hreflang ? ` hreflang="${a.hreflang}"` : ''}>${a.label}</a>`).join('');
    const nisHTML = buildNisBlock(entry);
    const ign = String(entry.ign || '');
    const avatarHTML = ign ? `
          <div class="mc-avatar" id="statusAvatar" style="margin-right:14px;">
            <img class="mc-avatar-img" alt="">
            <span class="mc-avatar-ph">${esc(ign[0])}</span>
          </div>` : '';

    panel.innerHTML = `
      <div class="result-card status-${key}">
        <div class="result-top">
          <div style="display:flex; align-items:center;">
            ${avatarHTML}
            <div>
              <div class="result-ref">${esc(entry.ref || '—')}</div>
              <div class="result-title">${T.cardTitle}</div>
            </div>
          </div>
          <div class="status-badge badge-${key}">
            <span class="dot"></span>${config.label}
          </div>
        </div>
        <div class="result-body">
          ${metaHTML}
          <div class="result-message">${config.message}</div>
          ${noteHTML}
          ${nisHTML}
          <div class="result-actions">
            ${actionsHTML}
            <button type="button" class="action-btn action-btn-ghost" data-reset>${T.checkAnother}</button>
          </div>
        </div>
      </div>`;

    panel.querySelector('[data-reset]').addEventListener('click', resetSearch);
    const copyBtn = panel.querySelector('[data-copy-id]');
    if (copyBtn) copyBtn.addEventListener('click', () => copyNisId(copyBtn.dataset.copyId, copyBtn));
    if (ign && window.mcSetAvatar) window.mcSetAvatar($('statusAvatar'), ign, entry.platform || 'java');
    panel.classList.add('show');
    how.style.display = 'none';
    panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function checkStatus() {
    const input = $('refInput').value.trim().toUpperCase();
    const btn = $('checkBtn');
    const panel = $('resultPanel');
    if (!input) { $('refInput').focus(); return; }
    if (!REF_RE.test(input)) {
      renderResult({ status: 'not_found', ref: input, public_note: T.badFormat });
      return;
    }
    btn.classList.add('loading'); btn.disabled = true;
    panel.classList.remove('show');

    let attempts = 0;
    while (!window._fbReady && attempts < 40) { await new Promise((r) => setTimeout(r, 100)); attempts++; }
    if (!window._fbReady || !window._statusDB) {
      renderResult({ status: 'not_found', ref: input, public_note: T.unavailable });
      btn.classList.remove('loading'); btn.disabled = false;
      return;
    }
    try {
      const { doc, getDoc } = window._statusFire;
      const snap = await getDoc(doc(window._statusDB, 'applications', input));
      if (!snap.exists()) renderResult({ status: 'not_found', ref: input });
      else renderResult({ ...snap.data(), ref: input });
    } catch (err) {
      renderResult({ status: 'not_found', ref: input, public_note: T.registryError });
    }
    btn.classList.remove('loading'); btn.disabled = false;
  }

  function resetSearch() {
    const panel = $('resultPanel');
    history.replaceState(null, '', location.pathname);
    panel.classList.remove('show'); panel.innerHTML = '';
    $('howSection').style.display = '';
    $('refInput').value = '';
    $('refInput').focus();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  $('refInput').addEventListener('input', function () {
    const pos = this.selectionStart;
    this.value = this.value.toUpperCase();
    this.setSelectionRange(pos, pos);
  });

  // The page's button and Enter key call these.
  window.checkStatus = checkStatus;
  window.resetSearch = resetSearch;

  const ref = new URLSearchParams(window.location.search).get('ref');
  if (ref) {
    $('refInput').value = ref.toUpperCase();
    setTimeout(checkStatus, 300);
  }
})();
