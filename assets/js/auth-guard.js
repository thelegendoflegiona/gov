/**
 * auth-guard.js — shared RBAC gate for The Legend of Legiona admin surfaces
 * Used by both thelegendoflegiona/gov (admin dashboard) and thelegendoflegiona/isc (ISC portal)
 *
 * Matches the real Firestore schema: an account is an admin if a doc exists
 * at admins/{uid}. Since 8 Dec 2026 this check FAILS CLOSED: an admin doc
 * with no `role` field gets no access. Every admins/{uid} doc needs an
 * explicit role: "super-admin", "dept-admin" or "isc-officer" (set it in the
 * Firebase Console). The denial screen names the missing field and uid.
 *
 * Same-origin deployment (gov and isc served from the same domain, different
 * paths/repos) means Firebase Auth's session is already shared between them —
 * no token exchange needed. This script just standardizes the role check.
 *
 * IMPORTANT — this file takes NO Firebase imports of its own. Pass in the
 * auth/db instances and doc/getDoc functions your page already imported.
 * Reason: Firebase SDK modules are versioned by CDN URL — if this file
 * imported its own copy of firebase-auth.js at a different version than
 * your page uses, calling getAuth() here would look for a "default app" in
 * the wrong module instance and throw "No Firebase App '[DEFAULT]' has been
 * created" even though your page already initialized one correctly. Taking
 * everything as parameters instead sidesteps version mismatches entirely.
 *
 * USAGE (on any page you want gated):
 *   <script type="module">
 *     import { initializeApp } from "https://www.gstatic.com/firebasejs/12.12.1/firebase-app.js";
 *     import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.12.1/firebase-auth.js";
 *     import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/12.12.1/firebase-firestore.js";
 *     import { requireRole } from "/gov/assets/js/auth-guard.js";
 *
 *     const app  = initializeApp({ ...your config... });
 *     const auth = getAuth(app);
 *     const db   = getFirestore(app);
 *
 *     requireRole(["super-admin", "isc-officer"], {
 *       auth, db, onAuthStateChanged, doc, getDoc,
 *       loginPath: "/gov/login/",
 *       onAuthorized: (admin) => { ... },
 *     });
 *   </script>
 */

/**
 * Gate the current page behind Firebase auth + a role check against
 * the `admins/{uid}` Firestore doc. A missing `role` field is denied.
 *
 * @param {string[]} allowedRoles - roles permitted on this page, e.g. ["super-admin","isc-officer"]
 * @param {object} opts
 * @param {object} opts.auth - the page's already-initialized Firebase Auth instance
 * @param {object} opts.db - the page's already-initialized Firestore instance
 * @param {Function} opts.onAuthStateChanged - the onAuthStateChanged function from the SAME firebase-auth.js the page imported
 * @param {Function} opts.doc - the doc() function from the SAME firebase-firestore.js the page imported
 * @param {Function} opts.getDoc - the getDoc() function from the SAME firebase-firestore.js the page imported
 * @param {string} opts.loginPath - where to send unauthenticated users, with ?redirect= back here
 * @param {string} [opts.deniedPath] - where to send authenticated-but-wrong-role users (defaults to an inline message)
 * @param {(adminDoc: object) => void} [opts.onAuthorized] - callback once access is confirmed, receives the admin doc
 * @param {(info: {reason: string, code: string, email: string, role: string|null}) => void} [opts.onDenied]
 *        - draw your own denial screen instead of the built-in one. code is one of
 *          "not-admin", "no-role", "wrong-role", "lookup-failed".
 */
export function requireRole(allowedRoles, opts) {
  const { auth, db, onAuthStateChanged, doc, getDoc, loginPath, deniedPath, onAuthorized, onDenied } = opts;

  if (!auth || !db || !onAuthStateChanged || !doc || !getDoc) {
    console.error(
      "auth-guard: requireRole() is missing required opts. Pass auth, db, " +
      "onAuthStateChanged, doc, and getDoc from the SAME Firebase SDK " +
      "version/module your page already imported. See the usage example " +
      "at the top of auth-guard.js."
    );
    return;
  }

  document.documentElement.setAttribute("data-auth-checking", "true");

  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      redirectToLogin();
      return;
    }

    try {
      const adminSnap = await getDoc(doc(db, "admins", user.uid));

      if (!adminSnap.exists()) {
        denyAccess("This account is not registered as an admin.", "not-admin", user);
        return;
      }

      const adminData = adminSnap.data();
      const role = adminData.role;

      // Fail closed: an admin doc with no role gets no access. Give every
      // admins/{uid} doc an explicit role (e.g. "super-admin").
      if (!role) {
        denyAccess(
          'This admin account has no role assigned. A super-admin must set the field role = "' +
          allowedRoles[0] + '" on admins/' + user.uid + " in Firestore.",
          "no-role", user);
        return;
      }

      if (!allowedRoles.includes(role)) {
        denyAccess(
          'Role "' + role + '" is not authorized for this portal. Allowed: ' + allowedRoles.join(", ") + ".",
          "wrong-role", user, role);
        return;
      }

      document.documentElement.removeAttribute("data-auth-checking");
      if (typeof onAuthorized === "function") {
        onAuthorized({ ...adminData, role });
      }
    } catch (err) {
      console.error("auth-guard: admin lookup failed", err);
      denyAccess("Could not verify authorization (" + ((err && err.code) || "network error") + "). Try again.", "lookup-failed", user);
    }
  });

  function redirectToLogin() {
    const redirectBack = encodeURIComponent(window.location.pathname + window.location.search);
    window.location.href = `${loginPath}?redirect=${redirectBack}`;
  }

  function denyAccess(reason, code, user, role) {
    if (deniedPath) {
      window.location.href = deniedPath;
      return;
    }
    document.documentElement.removeAttribute("data-auth-checking");
    const info = { reason, code: code || "denied", email: (user && user.email) || "", role: role || null };
    if (typeof onDenied === "function") {
      onDenied(info);
      return;
    }
    renderDenied(info);
  }

  // Built-in denial screen. Built with textContent (never innerHTML) because
  // the role string comes from Firestore. Always offers a way out: sign out
  // (to switch account) or go back to the public site.
  function renderDenied(info) {
    const el = (tag, css, text) => {
      const n = document.createElement(tag);
      if (css) n.style.cssText = css;
      if (text) n.textContent = text;
      return n;
    };
    const btnCss = "font:inherit;font-size:.85rem;padding:.6rem 1rem;border:1px solid #c8962a;" +
                   "background:transparent;color:#c8962a;cursor:pointer;text-decoration:none;display:inline-block;";
    const wrap = el("main", "min-height:100vh;display:flex;align-items:center;justify-content:center;" +
                    "font-family:system-ui,sans-serif;text-align:center;padding:2rem;background:#0a0a0a;color:#eee;");
    wrap.setAttribute("role", "alert");
    const box = el("div", "max-width:34rem;");
    box.appendChild(el("h1", "font-size:1.25rem;margin:0 0 .75rem;", "Access Denied"));
    box.appendChild(el("p", "opacity:.75;line-height:1.5;margin:0 0 .5rem;", info.reason));
    if (info.email) box.appendChild(el("p", "opacity:.5;font-size:.85rem;margin:0 0 1.5rem;", "Signed in as " + info.email));
    const row = el("div", "display:flex;gap:.75rem;justify-content:center;flex-wrap:wrap;");
    const back = window.location.pathname + window.location.search;
    const out = el("button", btnCss, "Sign out / switch account");
    out.type = "button";
    out.addEventListener("click", () => {
      Promise.resolve(auth.signOut && auth.signOut()).finally(() => {
        window.location.href = loginPath + "?redirect=" + encodeURIComponent(back);
      });
    });
    const home = el("a", btnCss.replace("#c8962a;cursor", "#888;cursor").replace("color:#c8962a", "color:#bbb"), "Back to site");
    home.href = "/";
    row.append(out, home);
    if (info.code === "lookup-failed") {
      const retry = el("button", btnCss, "Retry");
      retry.type = "button";
      retry.addEventListener("click", () => window.location.reload());
      row.prepend(retry);
    }
    box.appendChild(row);
    wrap.appendChild(box);
    document.body.replaceChildren(wrap);
  }
}

/**
 * Convenience helper: fetch the current user's role without gating the page.
 * Useful for conditionally showing/hiding UI (e.g. "ISC" nav link only for
 * isc-officer/super-admin). Returns null if not signed in or not an admin.
 * Same rule as requireRole: pass your page's own auth/db/doc/getDoc.
 */
export async function getCurrentRole({ auth, db, doc, getDoc }) {
  const user = auth.currentUser;
  if (!user) return null;
  const adminSnap = await getDoc(doc(db, "admins", user.uid));
  if (!adminSnap.exists()) return null;
  return adminSnap.data().role || null;
}
