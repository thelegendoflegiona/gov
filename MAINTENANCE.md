# Maintenance Guide

This guide is for future edits to the government and ISC portals.

## Before Editing

1. Confirm the canonical GitHub repository and deployment domain.
2. Work from the repository, not a random exported copy.
3. Preview locally from `C:\` so `/gov/...` and `/isc/...` paths resolve
   correctly.
4. Keep a backup before large visual or data changes.

## Local Preview

```powershell
cd C:\
python -m http.server 8000
```

Open:

```text
http://localhost:8000/gov/
http://localhost:8000/isc/
```

---

## Canonical Design System

All portal pages must conform to these standards before publishing. Do not
deviate without updating this document.

### Topbar — six links in fixed order

| Position | Label | Path |
|----------|-------|------|
| 1 | GOVERNMENT | /gov/ |
| 2 | CITIZENSHIP | /gov/systems/citizenship/ |
| 3 | IDENTITY CARD | /gov/systems/id/ |
| 4 | ARCHIVES | /gov/systems/archives/ |

Links to the other sites (The LoL, ISC, Gallery, TL Railways, Paiz Corp) are in
the shared **network bar** above the topbar. It is drawn on every page by
`<script src="/brand/v1/network-bar.js"></script>` right after `<body>`, and its
links are edited in the root repo (`_data/navigation.yml`), not here.

All links omit `.html`. Do not add, remove, or reorder links without updating
every page that uses the topbar.

### Footer — three columns in fixed order

| Column | Label | Links |
|--------|-------|-------|
| 1 | Government | Absolute `/gov/#section` anchors for cross-page use; relative `#section` on `gov/index.html` only |
| 2 | Agencies | `/isc/`, `/isc/national/`, `/isc/search/` |
| 3 | Documents | `/gov/systems/id/`, `/gov/systems/archives/`, `/gov/finance/`, `/gov/about/` |

### Shared partials

Topbar and footer markup live in `_includes/topbar.html` and
`_includes/footer.html`. GitHub Pages builds them into each page with Jekyll
(`{% include topbar.html %}`), so they are in the HTML from the first paint (no
jump). Every page therefore starts with an empty front matter block (`---` /
`---`). `assets/js/partials.js` now only marks the current topbar link.
`assets/partials/*.html` are generated from the includes so old URLs still
work. Edit the include files, never hand-copy the markup into a page.

Every page also loads the shared design kit: `/brand/v1/lol.css` (before
`style.css`), `data-lol-register="state"` on `<body>`, and a
`<div data-lol-footer></div>` for the shared last line of the footer. Exceptions:
`systems/id/registry.html` and `systems/id/id-card.html` keep a
task-specific footer (Quick Verify / My ID Card links) instead of the
canonical one — intentional, not drift. `systems/dashboard/index.html` uses
the shared topbar partial but has no public footer (admin console).

### Fonts

Playfair Display, DM Mono, Outfit — loaded via CDN. Do not substitute.

### Colours

Gold accent: `#c8962a` (`var(--gold)`), the one national gold from `/brand/v1/lol.css`. Pure dark backgrounds. The ISC portal
uses the same gold. `systems/dashboard/index.html` links
the shared stylesheet and only keeps local `:root` tokens that have no exact
canonical equivalent (dashboard-only shades, or shades that differ from the
canonical value on purpose) — don't reintroduce a duplicate `--gold`,
`--emerald`, `--emerald-l`, `--emerald-dim`, `--gold-border`, or `--text`
definition there.

### Links

All internal links must omit `.html`. All external links opened with
`target="_blank"` must include `rel="noopener noreferrer"`.

### Disclaimer

Every page must include a disclaimer footer stating the site is not affiliated
with Kawaiisho, Mojang, Microsoft, or Minecraft, and that The LoL is a roleplay
community that is not a real government and not affiliated with the Government
of Malaysia (Malaysian-law review, Dec 2026). Link the root site's
`/legal/privacy/` and `/legal/terms/` pages.

### Personal data (PDPA 2010)

- Never put contact details (Discord, WhatsApp/phone, e-mail) or admin notes in
  a collection the public can `get`. Applications keep them in
  `applications_private/{ref}` (admin-only); `applications/{ref}` is public by
  reference for the status page.
- Every form that collects personal data needs a short notice + a link to
  `/legal/privacy/`, and a consent tick that also covers under-18 guardians.
- Rejected applications are deleted within 90 days (dashboard: "Purge rejected
  > 90 days"). The Privacy Notice promises this, so run it at least monthly.
- Do not label anything "official government" without "roleplay"/"in-game",
  and never style a page or card so it could pass for a real Malaysian document.

### Naming rule BH-2026-0002

Always use "The Legend of Legiona" or "The LoL". Standalone "LoL" is strictly
prohibited on all public-facing content.

---

## Known Open Bugs

None currently tracked. (`loadActiveBanner()` is wired into `stats.js`'s
`initStats()`, which every public page loads, so dashboard announcements
surface automatically — this was fixed in the June 2026 performance audit.)

---

## Common Update Tasks

### Add A Legal Document

1. Add the document link or local file.
2. Add a card in `systems/archives/index.html`.
3. Include type, title, tags, date, language, and status.
4. Test search and filter behavior.
5. Update any related pAIz knowledge if needed.

### Bahasa Malaysia pages

BM copies live under `/gov/ms/` with the same slugs as the English pages:

| English page | BM copy |
|---|---|
| `index.html` | `ms/index.html` |
| `about/index.html` | `ms/about/index.html` |
| `economy/index.html` | `ms/economy/index.html` |
| `systems/citizenship/index.html` | `ms/systems/citizenship/index.html` |
| `systems/citizenship/apply.html` | `ms/systems/citizenship/apply.html` |
| `systems/citizenship/status.html` | `ms/systems/citizenship/status.html` |
| `systems/archives/index.html` | `ms/systems/archives/index.html` |
| `systems/id/index.html` | `ms/systems/id/index.html` |
| `systems/id/registry.html` | `ms/systems/id/registry.html` |
| `systems/id/id-card.html` | `ms/systems/id/id-card.html` |

Still English only: `finance/` (currency converter), `systems/transport/`,
`systems/publicworks/`, `login/` and the admin dashboard. Links to them from
a BM page get `hreflang="en"`.

- Front matter on a BM page: `lang: ms` and `alt_url:` pointing to the English
  page. The English page gets `alt_url:` pointing back. The topbar and footer
  includes then switch to BM labels and show the EN | BM switch.
- Both pages carry `<link rel="alternate" hreflang="en|ms|x-default">` (ISO 639)
  and `og:locale` / `og:locale:alternate` in the head. Keep them paired.
- When you change an English page that has a BM copy, change the BM copy in the
  same PR. Links from a BM page to a page that only exists in English get
  `hreflang="en"`.
- Logic is shared, never copied. Each script reads `<html lang>` and has an
  `en` and an `ms` string table; edit both tables together:
  - `assets/js/citizenship-apply.js` (apply form, Formspree + Firestore writes)
  - `assets/js/citizenship-status.js` (status checker)
  - `assets/js/id-registry.js` (Quick Verify)
  - `assets/js/id-card.js` + `assets/js/id-card-auth.js` (My ID Card)
  The Formspree e-mail and Firestore fields stay in English whatever the form
  language ("Form Language" in the e-mail says which form was used).
- Page styles that both copies need are Jekyll includes in
  `_includes/page-css/` (ID portal, Quick Verify, ID card, economy).
- The Legal Archive cards come from `_includes/archive-main.html` and
  `_data/archive.yml`. Give each new document an `ms:` map (title, summary,
  badge, issuer; optional sub) and each historic law `ms: { title, text }`;
  anything missing falls back to English. Labels are under `ui:`.
- Keep proper names in English: The LoL City, TLSRL, The Black House,
  Proclamation of Sovereignty, The Landen Accord. BM text keeps the same roleplay wording
  ("dalam permainan sahaja", no real value, not a real government).
- Write BM as standard Bahasa Melayu (DBP: PRPM / Kamus Dewan spelling and terms, the
  register used on gov.my sites), not a word-for-word translation. House terms: the
  language is "Bahasa Melayu"; the currency is "Dolar The LoL (TL$)" and the law
  "Akta Dolar The LoL 2026"; "masa nyata" for live; "RALAT" for error; Minecraft items
  in Malay (berlian, zamrud, jongkong emas, kotak shulker, trisula), with the English
  item name in brackets in price lists; month names Mac, Mei, Ogo/Ogos, Okt, Dis.
- Root site BM pages are under `/ms/` (see the root repo `_data/i18n.yml`);
  ISC BM pages are under `/isc/ms/`. Add new BM pages to the root `sitemap.xml`.

### Add An Announcement

Use the dashboard announcement tools when possible. If editing static content,
keep the announcement short and make sure the link is valid. Announcements
surface automatically on public pages via `loadActiveBanner()`.

### Update Citizenship Flow

Check all related pages:

- `systems/citizenship/index.html`
- `systems/citizenship/apply.html` (+ `ms/` copy, logic in `assets/js/citizenship-apply.js`)
- `systems/citizenship/status.html` (+ `ms/` copy, logic in `assets/js/citizenship-status.js`)
- `systems/dashboard/index.html`
- `systems/id/registry.html`
- `systems/id/id-card.html`

Any change to application fields must be mirrored in Firestore rules and the
dashboard review UI.

### Update Firebase Behavior

1. Review `SECURITY.md`.
2. Confirm Firestore rules before publishing.
3. Test public pages while logged out.
4. Test dashboard pages while logged in as an admin.
5. Confirm unauthorized users cannot write admin collections.

### Update stats.js

`stats.js` auto-detects the page from the URL. It deduplicates views via
`sessionStorage`/`localStorage` and tracks unique daily visitors and hourly
buckets (`h0`–`h23`).

**Critical placement rule:** the `<script>` tag for `stats.js` must be placed
at the bottom of `<body>`, after all other content. Placing it between
`</head>` and `<body>`, or at the top of `<body>`, causes Firebase
initialization conflicts and breaks tracking silently.

### Update ISC Portal

The ISC portal (`/isc/`) uses a unified asset directory at `/isc/assets/`
containing a single `style.css` and shared scripts for all four ISC pages
(index, intel, national, search).

Key behaviors to preserve when editing:

- Firebase email/password authentication gates the entire portal. Do not
  remove or bypass the `onAuthStateChanged` check on any ISC page.
- The citizen registry panel is read-only. ISC users must not be able to
  write to the `citizens` collection.
- Clearance level mapping: citizen → CL-1, senior → CL-2, elder → CL-3,
  founding → CL-F. Update this mapping only after confirming the change in
  the official citizen tier definitions.
- The ISC portal uses the classified terminal aesthetic: dark terminal style,
  gold `#c6a664`, Teko + Fira Code fonts, scanline overlays, viewport frame
  border, staggered animations, live MYT clock. Do not import gov portal
  styles into ISC pages.
- Do not publish ISC group chat content. It is classified and restricted to
  Faiz4224, ItzDynozz, Imii Kun, and Ikan (ikanuwu).

### Update pAIz Chatbot

The pAIz chatbot logic lives in `assets/js/pAIz-engine.js` in the faizzzlol/paizcorp repo:

```text
https://faizzzlol.github.io/paizcorp/assets/js/pAIz-engine.js
```

Other sites import it via this CDN URL. Do not duplicate the knowledge base
locally. When updating chatbot knowledge, edit `assets/js/pAIz-engine.js` in the Paiz
Corp repository only — the change propagates to all sites on next load.

---

## Quality Checklist

- Main gov pages load through `/gov/`.
- ISC portal loads through `/isc/` and requires login.
- Images load and have useful alt text.
- External links still work and use `rel="noopener noreferrer"`.
- Mobile nav opens and closes on both portals.
- Firebase features fail gracefully if offline.
- No private data is shipped in JSON or static files.
- stats.js `<script>` tag is at the bottom of `<body>` on every page that
  uses it.
- Topbar has exactly six links in the canonical order on every gov page.
- Footer has exactly three columns in the canonical order on every gov page.
- All internal links omit `.html`.
- Disclaimer footer is present on every page.
- No standalone "LoL" usage — always "The LoL" or "The Legend of Legiona".
- README and this guide still match the project structure.

### Accessibility and standards (Dec 2026)

The sites aim for **WCAG 2.0 level AA** (the same text as ISO/IEC 40500).
The public statement is on `/legal/#standards`; the internal security and
privacy files are in the root repo under `docs/security/`. We are **not**
certified to any ISO or Malaysian Standard (SIRIM QAS or anyone else): never
write "ISO certified" or "SIRIM certified" on a page.

- Small text must reach a 4.5:1 contrast ratio on its background (3:1 for
  text 24px+, or 18.5px+ bold). In practice: on the dark backgrounds use
  `--text-dim` (0.6 alpha) or brighter, and gold labels at 0.8 alpha or more.
  Do not fade text with `opacity` below about 0.8.
- No body text under 10px (`style.css` was raised to a 10px floor). The ID
  card art in `systems/id/id-card.html` is an exception. The staff dashboard
  (`systems/dashboard/`) still has 7-9px labels: raise them when someone can
  check the layout while signed in.
- Links inside paragraphs stay underlined (`p a:not([class])`), so they are not
  marked by colour alone.
- Every page keeps the skip link and `#main-content` target that come with the
  topbar include, and the `:focus-visible` outline.
- Big decorative numbers (step and project numbers) carry `aria-hidden="true"`.
- Bahasa Malaysia text sits in an element with `lang="ms"` (or the page sets
  `document.documentElement.lang`).
- Check with axe-core (WCAG 2.0/2.1 A + AA rules) after any restyle.
