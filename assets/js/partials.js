/**
 * partials.js
 * Marks the current page in the government bar, and (for any page that still
 * has a placeholder div) loads the topbar/footer from /gov/assets/partials/.
 * Pages now get both from Jekyll: {% include topbar.html %} and
 * {% include footer.html %}, edited in gov/_includes/.
 *
 * IMPORTANT: the `.notice-banner` div is intentionally NOT part of the
 * fetched topbar partial — it stays as static markup on every page, right
 * after the `#topbar-placeholder` div. stats.js's loadActiveBanner() runs on
 * DOMContentLoaded and does `document.querySelector('.notice-banner')`; if
 * that element only existed inside a partial that hasn't finished fetching
 * yet, the banner would silently fail to render on a slow connection. Keep
 * `<div class="notice-banner"></div>` in the page HTML itself.
 *
 * Usage on a page:
 *   <div id="topbar-placeholder"></div>
 *   <div class="notice-banner"></div>
 *   <script src="/gov/assets/js/partials.js"></script>
 *   ... page content ...
 *   <div id="footer-placeholder"></div>
 *
 * Edit the actual topbar/footer markup in assets/partials/*.html — never
 * inline it back into individual pages. See MAINTENANCE.md.
 */

async function loadPartial(url, mountId) {
  const mount = document.getElementById(mountId);
  if (!mount) return false;
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    mount.outerHTML = await res.text();
    return true;
  } catch (err) {
    // Fails closed: on a broken fetch the placeholder div is simply left
    // empty rather than breaking the rest of the page.
    console.warn(`[partials] failed to load ${url}:`, err);
    return false;
  }
}

function markActiveTopbarLink() {
  const path = window.location.pathname;
  const links = Array.from(document.querySelectorAll('#topbar .topbar-inner a'));
  if (!links.length) return;

  // Longest href first, so a specific match (e.g. /gov/systems/id/) wins
  // over a shorter generic one (e.g. /gov/) that would otherwise also match.
  const sorted = links.slice().sort(
    (a, b) => b.getAttribute('href').length - a.getAttribute('href').length
  );

  let matched = null;
  for (const a of sorted) {
    const href = a.getAttribute('href');
    // The home link (English /gov/ or Bahasa Malaysia /gov/ms/) only
    // matches its own page; every other link matches its whole section.
    const isHomeLink = href === '/gov/' || href === '/gov/ms/';
    const isMatch = isHomeLink
      ? (path === href || path === href + 'index.html')
      : path.startsWith(href);
    if (isMatch) {
      matched = a;
      break;
    }
  }

  links.forEach((a) => a.classList.remove('active'));
  if (matched) matched.classList.add('active');
}

(async function initPartials() {
  // The topbar and footer are now built into each page by Jekyll
  // (gov/_includes/). The fetch below only runs on a page that still has an
  // old placeholder div, so nothing breaks while pages move over.
  await loadPartial('/gov/assets/partials/topbar.html', 'topbar-placeholder');
  markActiveTopbarLink();

  await loadPartial('/gov/assets/partials/footer.html', 'footer-placeholder');

  document.dispatchEvent(new CustomEvent('partials:loaded'));
})();
