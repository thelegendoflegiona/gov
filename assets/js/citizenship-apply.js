/* ═══════════════════════════════════════════════════════
   citizenship-apply.js — the citizenship application form.
   Used by BOTH language versions of the form:
     /gov/systems/citizenship/apply      (English, <html lang="en">)
     /gov/ms/systems/citizenship/apply   (Bahasa Malaysia, <html lang="ms">)
   The page's <html lang> picks the strings below. Keep the two
   string tables in step, and keep the form markup of both pages
   in step (same ids, same .decl-check boxes).

   Needs, on the page: avatar.js (mcSetAvatar), the Firebase module
   that sets window._nisDB / _nisQuery / _nisWrite / _nisReady, and
   stats.js (statsTrackEvent, optional).

   What gets stored is the same whatever the language: the
   Formspree e-mail and the Firestore documents use the English
   field names and values the dashboard expects.
═══════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const BM = (document.documentElement.lang || '').toLowerCase().startsWith('ms');
  // Base path of this language's gov pages: /gov or /gov/ms.
  const P = BM ? '/gov/ms' : '/gov';

  const STRINGS = {
    en: {
      submitApply: 'Submit Application →',
      submitRenew: 'Submit Renewal →',
      phDiscord: 'Discord username (e.g. faiz4224)',
      phWhatsapp: 'WhatsApp number with country code (e.g. +60123456789)',
      checking: '// Checking NIS registry...',
      statusActive: 'Active',
      statusSuspended: 'Suspended',
      foundTag: (s) => `// NIS Record Found · ${s}`,
      alreadyRegistered: (u) => `${u} is already registered`,
      alreadyBody: 'This Minecraft username already holds a citizenship record in the NIS.',
      nationalId: 'National ID',
      suspendedNote: 'Note: this citizenship is currently <strong>suspended</strong> and under review by The Black House.',
      ifYou: 'If this is you, use the links below to view your ID card or submit a renewal. If this is not you, contact the Government — username conflicts must be resolved before applying.',
      checkRegistry: 'Check Registry',
      submitRenewal: 'Submit Renewal →',
      revokedTag: '// NIS Record Found · Revoked',
      revokedTitle: 'Previous citizenship revoked',
      revokedBody: 'A previous citizenship record was found for this username but it has been <strong>revoked</strong>. You may still submit a new application — however, your prior record will be visible to The Government during review.',
      understand: 'I Understand — Continue',
      copy: 'Copy Reference',
      copied: 'Copied!',
      serverRejected: 'Submission rejected by server. Check your details and try again.',
      genericError: 'An error occurred. Check your connection and try again.'
    },
    ms: {
      submitApply: 'Hantar Permohonan →',
      submitRenew: 'Hantar Pembaharuan →',
      phDiscord: 'Nama pengguna Discord (cth. faiz4224)',
      phWhatsapp: 'Nombor WhatsApp dengan kod negara (cth. +60123456789)',
      checking: '// Menyemak daftar NIS...',
      statusActive: 'Aktif',
      statusSuspended: 'Digantung',
      foundTag: (s) => `// Rekod NIS Ditemui · ${s}`,
      alreadyRegistered: (u) => `${u} sudah berdaftar`,
      alreadyBody: 'Nama pengguna Minecraft ini sudah mempunyai rekod kewarganegaraan dalam NIS.',
      nationalId: 'ID Kebangsaan',
      suspendedNote: 'Nota: kewarganegaraan ini sedang <strong>digantung</strong> dan dalam semakan The Black House.',
      ifYou: 'Jika ini anda, gunakan pautan di bawah untuk melihat kad ID anda atau menghantar pembaharuan. Jika ini bukan anda, hubungi Kerajaan: percanggahan nama pengguna mesti diselesaikan sebelum memohon.',
      checkRegistry: 'Semak Daftar',
      submitRenewal: 'Hantar Pembaharuan →',
      revokedTag: '// Rekod NIS Ditemui · Ditarik Balik',
      revokedTitle: 'Kewarganegaraan terdahulu telah ditarik balik',
      revokedBody: 'Rekod kewarganegaraan terdahulu ditemui untuk nama pengguna ini tetapi ia telah <strong>ditarik balik</strong>. Anda masih boleh menghantar permohonan baharu, tetapi rekod lama anda akan dapat dilihat oleh Kerajaan semasa semakan.',
      understand: 'Saya Faham, Teruskan',
      copy: 'Salin Rujukan',
      copied: 'Disalin!',
      serverRejected: 'Penghantaran ditolak oleh pelayan. Semak butiran anda dan cuba lagi.',
      genericError: 'Berlaku ralat. Semak sambungan anda dan cuba lagi.'
    }
  };
  const T = STRINGS[BM ? 'ms' : 'en'];

  // Anything typed by a visitor is escaped before it goes into innerHTML.
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const $ = (id) => document.getElementById(id);

  function selectType(type) {
    $('appType').value = type;
    document.querySelectorAll('.type-btn').forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.type === type);
      btn.setAttribute('aria-pressed', btn.dataset.type === type ? 'true' : 'false');
    });
    $('submitLabel').textContent = type === 'renew' ? T.submitRenew : T.submitApply;
  }

  function setContact(method) {
    $('contactMethod').value = method;
    $('ctDiscord').classList.toggle('active', method === 'discord');
    $('ctWhatsapp').classList.toggle('active', method === 'whatsapp');
    $('ctDiscord').setAttribute('aria-pressed', method === 'discord' ? 'true' : 'false');
    $('ctWhatsapp').setAttribute('aria-pressed', method === 'whatsapp' ? 'true' : 'false');
    const input = $('contactInput');
    if (method === 'discord') {
      input.type = 'text';
      input.placeholder = T.phDiscord;
    } else {
      input.type = 'tel';
      input.placeholder = T.phWhatsapp;
    }
  }

  function setFieldError(id, msg) {
    const el = $(id);
    el.classList.add('invalid');
    if (msg) { const errEl = el.querySelector('.field-error'); if (errEl) errEl.textContent = msg; }
  }
  function clearFieldError(id) { $(id)?.classList.remove('invalid'); }

  function validateForm() {
    let valid = true;
    const callName = $('callName').value.trim();
    if (!callName) { setFieldError('fieldCallName'); valid = false; } else clearFieldError('fieldCallName');
    const ign = $('ign').value.trim();
    if (!ign) { setFieldError('fieldIGN'); valid = false; } else clearFieldError('fieldIGN');
    const contact = $('contactInput').value.trim();
    if (!contact) { $('fieldContact').classList.add('invalid'); valid = false; } else clearFieldError('fieldContact');
    const checks = document.querySelectorAll('.decl-check');
    const allChecked = Array.from(checks).every((c) => c.checked);
    if (!allChecked) { $('declError').style.display = 'block'; valid = false; }
    else $('declError').style.display = 'none';
    return valid;
  }

  /* ── IGN check against the public NIS index ── */
  let ignCheckTimer = null, ignBlocked = false;
  const ignInput = $('ign');
  const ignResult = $('ignCheckResult');
  const ignField = $('fieldIGN');

  async function checkIgnExists(username) {
    if (!username || username.length < 3) { ignResult.style.display = 'none'; ignBlocked = false; return; }
    ignResult.style.display = 'block';
    ignResult.innerHTML = `<div class="ign-check-box checking"><span class="ign-check-tag">${T.checking}</span></div>`;
    let attempts = 0;
    while (!window._nisReady && attempts < 30) { await new Promise((r) => setTimeout(r, 100)); attempts++; }
    if (!window._nisReady) { ignResult.style.display = 'none'; ignBlocked = false; return; }
    try {
      const { doc, getDoc } = window._nisQuery;
      // Looks up citizen_usernames/{lowercased username}: a minimal
      // public index of { id, status }, NOT the private citizens
      // collection (which is admin-only). A single getDoc, not a query.
      const snap = await getDoc(doc(window._nisDB, 'citizen_usernames', username.toLowerCase()));
      if (!snap.exists()) { ignResult.style.display = 'none'; ignBlocked = false; ignField.classList.remove('ign-blocked'); return; }
      const docData = snap.data();
      const docId = String(docData.id || '');
      const status = String(docData.status || 'active').toLowerCase();
      if (status === 'active' || status === 'suspended') {
        ignBlocked = true; ignField.classList.add('ign-blocked');
        const statusLabel = status === 'suspended' ? T.statusSuspended : T.statusActive;
        const statusColor = status === 'suspended' ? 'color:var(--amber,#c8962a)' : 'color:var(--gold)';
        window.statsTrackEvent?.('ign_check_hits');
        ignResult.innerHTML = `
          <div class="ign-check-box found-active">
            <span class="ign-check-tag">${T.foundTag(statusLabel)}</span>
            <div class="ign-check-title">${T.alreadyRegistered(esc(username))}</div>
            <p class="ign-check-body">
              ${T.alreadyBody}<br>
              ${T.nationalId}: <strong style="font-family:var(--fm);${statusColor}">${esc(docId)}</strong>
              ${status === 'suspended' ? '<br><br>' + T.suspendedNote : ''}
              <br><br>${T.ifYou}
            </p>
            <div class="ign-check-actions">
              <a href="${P}/systems/id/registry?id=${encodeURIComponent(docId)}" class="ign-check-btn ign-check-btn-gold" target="_blank" rel="noopener noreferrer">${T.checkRegistry}</a>
              <a href="${P}/systems/citizenship/apply?type=renew" class="ign-check-btn ign-check-btn-ghost">${T.submitRenewal}</a>
            </div>
          </div>`;
      } else if (status === 'revoked') {
        ignBlocked = false; ignField.classList.remove('ign-blocked');
        ignResult.innerHTML = `
          <div class="ign-check-box found-revoked">
            <span class="ign-check-tag">${T.revokedTag}</span>
            <div class="ign-check-title">${T.revokedTitle}</div>
            <p class="ign-check-body">${T.revokedBody}</p>
            <div class="ign-check-actions">
              <button type="button" class="ign-check-btn ign-check-btn-red" onclick="this.closest('.ign-check-box').style.display='none'">${T.understand}</button>
            </div>
          </div>`;
      }
    } catch (err) { ignResult.style.display = 'none'; ignBlocked = false; }
  }

  const ignAvatar = $('ignAvatar');
  function updateIgnAvatar() {
    const val = ignInput.value.trim();
    if (val.length >= 3 && window.mcSetAvatar) { ignAvatar.style.display = 'inline-flex'; window.mcSetAvatar(ignAvatar, val, 'java', val[0]); }
    else { ignAvatar.style.display = 'none'; }
  }

  ignInput.addEventListener('input', () => {
    clearTimeout(ignCheckTimer); ignField.classList.remove('ign-blocked'); ignBlocked = false; ignResult.style.display = 'none';
    const val = ignInput.value.trim();
    updateIgnAvatar();
    if (val.length >= 3) ignCheckTimer = setTimeout(() => checkIgnExists(val), 600);
  });
  ignInput.addEventListener('blur', () => { clearTimeout(ignCheckTimer); const val = ignInput.value.trim(); if (val.length >= 3) checkIgnExists(val); });
  updateIgnAvatar();

  /* ── Submit ── */
  const PRIVACY_VERSION = '1.1'; // keep in step with site.legal.privacy_version on the root site

  function genRef() {
    const year = new Date().getFullYear();
    const num = String(Math.floor(1000 + Math.random() * 8999 + (Date.now() % 97))).slice(0, 4);
    return `THELOL-CTZN-${year}-${num}`;
  }

  function copyRef() {
    const ref = $('successRef').textContent;
    navigator.clipboard.writeText(ref).then(() => {
      const btn = $('copyBtn'), icon = $('copyIcon'), txt = $('copyTxt');
      btn.classList.add('copied'); icon.textContent = '✓'; txt.textContent = T.copied;
      setTimeout(() => { btn.classList.remove('copied'); icon.textContent = '⧉'; txt.textContent = T.copy; }, 2500);
    });
  }

  async function writeApplicationToFirestore(data) {
    try {
      let attempts = 0;
      while (!window._nisReady && attempts < 20) { await new Promise((r) => setTimeout(r, 100)); attempts++; }
      if (!window._nisReady || !window._nisWrite) return;
      const { doc, setDoc } = window._nisWrite;
      // PDPA: contact details go in applications_private/{ref}, which only
      // admins can read. applications/{ref} stays publicly readable by ref
      // (the status page needs it), so it must not hold contact details.
      let contactStoredPrivately = false;
      try {
        await setDoc(doc(window._nisDB, 'applications_private', data.ref), {
          ref: data.ref, contact: data.contact, contactMethod: data.contactMethod,
          admin_note: '', privacy_version: PRIVACY_VERSION, consented_at: new Date().toISOString(),
        });
        contactStoredPrivately = true;
      } catch (e) {
        // Rules for applications_private not published yet: keep the old
        // behaviour so no application loses its contact details.
        console.warn('[NIS] applications_private write failed, using fallback:', e.message);
      }
      await setDoc(doc(window._nisDB, 'applications', data.ref), {
        ref: data.ref, status: 'pending', ign: data.ign, callName: data.callName,
        type: data.type,
        ...(contactStoredPrivately ? {} : { contact: data.contact, contactMethod: data.contactMethod }),
        submitted: new Date().toISOString().split('T')[0], processed: '',
        era: 'KAWAIISHO: SEASON 3', thelol_id: '', public_note: '',
      });
    } catch (e) { console.warn('[NIS] Application Firestore write failed:', e.message); }
  }

  $('citizenForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    if (!validateForm()) return;
    if (ignBlocked) { ignInput.focus(); ignResult.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }

    const submitBtn = $('submitBtn');
    submitBtn.classList.add('loading'); submitBtn.disabled = true;

    const ref = genRef();
    const type = $('appType').value;
    const callName = $('callName').value.trim();
    const ign = $('ign').value.trim();
    const contactMethodVal = $('contactMethod').value;
    const contact = $('contactInput').value.trim();

    // The e-mail to the Government inbox stays in English whatever the
    // form language; "Form Language" tells the reviewer which one was used.
    const fd = new FormData();
    fd.append('Application Type', type === 'renew' ? 'RENEWAL' : 'NEW APPLICATION');
    fd.append('Reference Number', ref);
    fd.append('Call Name', callName);
    fd.append('Minecraft IGN', ign);
    fd.append('Contact Method', contactMethodVal === 'discord' ? 'Discord' : 'WhatsApp');
    fd.append('Contact Details', contact);
    fd.append('Era', 'KAWAIISHO: SEASON 3');
    fd.append('Form Language', BM ? 'Bahasa Melayu' : 'English');
    fd.append('Privacy Notice', `Accepted v${PRIVACY_VERSION} on ${new Date().toISOString()}`);
    fd.append('_subject', `[${type === 'renew' ? 'RENEWAL' : 'NEW APPLICATION'}] The LoL Citizenship — ${callName} (${ign}) // ${ref}`);

    try {
      const res = await fetch('https://formspree.io/f/xvzldagr', { method: 'POST', body: fd, headers: { 'Accept': 'application/json' } });
      const data = await res.json();
      if (res.ok && data.ok) {
        writeApplicationToFirestore({ ref, ign, callName, type, contact, contactMethod: contactMethodVal });
        window.statsTrackEvent?.('app_submissions');
        $('formWrapper').style.display = 'none';
        $('successRef').textContent = ref;
        $('statusLink').href = `${P}/systems/citizenship/status?ref=${encodeURIComponent(ref)}`;
        $('panelSuccess').classList.add('show');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        const errMsg = (data.errors && data.errors.length) ? data.errors.map((err) => err.message).join(' ') : T.serverRejected;
        throw new Error(errMsg);
      }
    } catch (err) {
      $('panelError').classList.add('show');
      $('errorMsg').textContent = err.message || T.genericError;
      submitBtn.classList.remove('loading'); submitBtn.disabled = false;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });

  function resetError() {
    $('panelError').classList.remove('show');
    const submitBtn = $('submitBtn');
    submitBtn.classList.remove('loading'); submitBtn.disabled = false;
  }

  $('callName').addEventListener('input', () => clearFieldError('fieldCallName'));
  $('ign').addEventListener('input', () => clearFieldError('fieldIGN'));
  $('contactInput').addEventListener('input', () => clearFieldError('fieldContact'));
  document.querySelectorAll('.decl-check').forEach((c) => {
    c.addEventListener('change', () => {
      const all = Array.from(document.querySelectorAll('.decl-check')).every((x) => x.checked);
      if (all) $('declError').style.display = 'none';
    });
  });

  // The page's buttons call these from onclick attributes.
  window.selectType = selectType;
  window.setContact = setContact;
  window.copyRef = copyRef;
  window.resetError = resetError;

  if (new URLSearchParams(window.location.search).get('type') === 'renew') selectType('renew');
})();
