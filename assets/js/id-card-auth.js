/* ═══════════════════════════════════════════════════════
   id-card-auth.js — sign-in, one-time account claim and admin
   preview for the Digital ID card (a module). Used by both
   /gov/systems/id/id-card and /gov/ms/systems/id/id-card; load it
   AFTER id-card.js, which supplies window.ID_CARD_T (strings in the
   page's language), showState, showLoadError and renderCard.
═══════════════════════════════════════════════════════ */
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.12.1/firebase-app.js";
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.12.1/firebase-auth.js";
import {
  getFirestore, doc, getDoc, setDoc, updateDoc, collection, query, where, getDocs
} from "https://www.gstatic.com/firebasejs/12.12.1/firebase-firestore.js";

const T = window.ID_CARD_T;
const { showState, showLoadError, renderCard } = window;

const firebaseConfig = {
  apiKey:            "AIzaSyAgrLJDO8F6yyVLFubiZdRGiEl5ICRSAdQ",
  authDomain:        "the-legend-of-legiona-the-lol.firebaseapp.com",
  projectId:         "the-legend-of-legiona-the-lol",
  storageBucket:     "the-legend-of-legiona-the-lol.firebasestorage.app",
  messagingSenderId: "29247096448",
  appId:             "1:29247096448:web:370f536ad630c088b94865",
  measurementId:     "G-VX3M8X2P43"
};

const app      = initializeApp(firebaseConfig);
const auth     = getAuth(app);
const db       = getFirestore(app);
const provider = new GoogleAuthProvider();

window._idSignIn = () => {
  document.getElementById('signinErr').textContent = '';
  signInWithPopup(auth, provider).catch(e => {
    document.getElementById('signinErr').textContent = T.signInFailed;
    console.warn('[ID] sign-in failed:', e.message);
  });
};
window._idSignOut = () => signOut(auth);

// Admin preview: if the dashboard embeds this page with ?id=..., an
// ADMIN (checked server-side via isAdmin(), not just "someone's typed
// it into the URL") gets a direct read-only view of that citizen's
// card. A non-admin visiting with ?id= is silently dropped into their
// normal personal flow instead — arbitrary lookup by a regular citizen
// was exactly what the Phase 2 rebuild removed, and this doesn't
// reopen it.
const previewId = new URLSearchParams(location.search).get('id');

async function checkIsAdmin(uid) {
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch (e) { return false; }
}

async function loadCitizenForAdminPreview(id) {
  showState('stateLoading');
  try {
    const snap = await getDoc(doc(db, 'citizens_private', id));
    if (!snap.exists()) {
      showLoadError(...T.previewNotFound(id));
      return;
    }
    renderCard(id, snap.data());
    document.getElementById('adminPreviewBanner').style.display = 'flex';
  } catch (e) {
    showLoadError(...T.previewError(e.message));
  }
}

// Step (1): Firebase Auth check — react to sign-in state.
onAuthStateChanged(auth, async user => {
  if (!user) { showState('signinGate'); return; }
  if (previewId) {
    const admin = await checkIsAdmin(user.uid);
    if (admin) { loadCitizenForAdminPreview(previewId); return; }
    // Signed in but not an admin — ?id= is ignored, fall through below.
  }
  loadCitizenForUser(user);
});

// Step (2): fetch citizens_private/{id} where ownerUid === signed-in uid.
async function loadCitizenForUser(user) {
  showState('stateLoading');
  try {
    const q = query(collection(db, 'citizens_private'), where('ownerUid', '==', user.uid));
    const snap = await getDocs(q);
    if (snap.empty) { showState('claimGate'); return; }
    const d = snap.docs[0];
    // Step (3): call renderCard(id, data).
    renderCard(d.id, d.data());
  } catch (e) {
    showLoadError(...T.loadError(e.message));
  }
}

// One-time account linking. IMPORTANT: this never reads
// citizens_private/{id} before ownership is established — an unclaimed
// record's PII must not be visible to anyone who merely guesses the
// (sequential, guessable) ID. Instead this is a direct write attempt:
// the ID + claim code are sent as the update, and firestore.rules
// checks claimCodeGuess against the stored claimCode server-side,
// only allowing the write (and therefore the claim) if it matches. A
// wrong ID or wrong code both surface as the same permission-denied
// error, so neither can be probed separately.
window._claimId = async function (rawId, rawCode) {
  const errEl = document.getElementById('claimErr');
  const id = String(rawId || '').trim().toUpperCase();
  const code = String(rawCode || '').trim().toUpperCase();
  if (!/^THELOL-\d{4}-\d{5}$/.test(id)) {
    errEl.textContent = T.claimBadId;
    return;
  }
  if (!code) {
    errEl.textContent = T.claimNoCode;
    return;
  }
  if (!auth.currentUser) { errEl.textContent = T.claimSignIn; showState('signinGate'); return; }
  errEl.textContent = '';
  showState('stateLoading');
  try {
    const ref = doc(db, 'citizens_private', id);
    await updateDoc(ref, {
      ownerUid: auth.currentUser.uid,
      claimCode: null,
      claimCodeGuess: code
    });
    // Write succeeded, so the code was correct and we now own this
    // record — reading it is allowed from here on.
    const snap = await getDoc(ref);
    renderCard(id, snap.data());
  } catch (e) {
    // permission-denied covers: wrong ID, wrong code, already-claimed
    // record, or record doesn't exist — deliberately indistinguishable.
    showState('claimGate');
    errEl.textContent = T.claimNoMatch;
  }
};
