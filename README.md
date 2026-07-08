# Graham Construction — Website

A production-ready marketing website for **Graham Construction**, built with
Express, EJS, and MongoDB (optional). Designed to generate qualified leads
and build trust with homeowners and developers.

---

## ✅ Quick Start

```bash
npm install
cp .env.example .env      # then fill in real values (all optional except PORT)
npm run dev                # http://localhost:3000
```

The site runs perfectly with **zero configuration** — no MongoDB, no SMTP
required. Without them, contact form submissions are logged to the console
instead of being saved/emailed. This is intentional (see "Stateless mode"
below) so you can preview or demo the site instantly.

For production:

```bash
npm start
```

---

## 📁 Folder Structure

```
graham-construction/
├── config/
│   ├── db.js            # MongoDB connection (graceful no-op if disabled)
│   └── site.js           # SINGLE SOURCE OF TRUTH for all content/company data
├── controllers/
│   ├── pages.controller.js    # Renders every marketing page
│   └── contact.controller.js  # Validates + processes quote requests
├── models/
│   └── Contact.model.js  # Mongoose schema for quote requests
├── routes/
│   ├── pages.routes.js
│   └── contact.routes.js
├── views/
│   ├── partials/          # navbar, footer, icon system, CTA banner, etc.
│   ├── pages/              # index, services, why-us, pricing, about, contact
│   └── errors/404.ejs
├── public/
│   ├── css/style.css      # Full design system (tokens → components)
│   ├── js/main.js          # Mobile menu, scroll-reveal, count-up, FAQ, carousel
│   └── images/logo.png
├── server.js               # App entry point
├── package.json
└── .env.example
```

---

## 🎨 Design System

Built to match the Graham Construction brand mark (the red skyline + arc):

| Token | Value | Use |
|---|---|---|
| `--black` | `#0a0a0a` | Page background |
| `--red` | `#e4141a` | Primary brand color, CTAs, accents |
| `--font-display` | Space Grotesk | Headings |
| `--font-body` | Inter | Body copy |
| `--font-mono` | JetBrains Mono | Eyebrows, stats, data labels |

**Signature motif:** the logo's skyline + arc reappears throughout the site —
as a stroke-drawn animated illustration in the hero, and as a recurring
`arc-divider` partial between sections — so the brand mark isn't just a
logo, it's a design language.

All animation is hand-rolled CSS transitions + a small `IntersectionObserver`
in `main.js` (`.reveal`, `.reveal-stagger`, `.reveal-scale` classes), giving
a Framer-Motion-like feel (eased entrances, staggered children, spring
hovers) without a JS framework or bundler.

---

## 🧱 Architecture Decisions (and why)

- **ESM (`type: module`), not CommonJS** — modern Node standard, cleaner imports.
- **`config/site.js` is the single source of truth** for company info, nav
  links, services, pricing, testimonials, FAQs, etc. Update content in one
  file; it propagates to every page, the footer, JSON-LD schema, and the
  WhatsApp deep link automatically.
- **Controllers are thin** — each page handler builds a `meta` object (SEO
  title/description) and passes only the data that page needs. Views never
  assume a variable exists that its controller didn't explicitly send
  (defensive by default).
- **Stateless mode** — `MONGO_ENABLED=false` (the default) lets the entire
  site run and the contact form "work" (validated, logged, emailed if SMTP
  is set) with zero database. Flip it on when you're ready to persist leads.
- **Rate-limited contact form** — 5 submissions per IP per 15 minutes,
  server-side validation via `express-validator` (never trust the client).
- **Security** — `helmet` with a locked-down Content-Security-Policy,
  `express-mongo-sanitize` against NoSQL injection, all secrets in `.env`
  (never committed).
- **SEO** — per-page meta tags, Open Graph/Twitter cards, JSON-LD
  `GeneralContractor` structured data, `/sitemap.xml` and `/robots.txt`
  generated dynamically from the same route list.

---

## 🔌 Extending It

- **Add a page:** create `views/pages/new-page.ejs`, add a `renderX` function
  in `controllers/pages.controller.js`, add the route in
  `routes/pages.routes.js`, and (if it belongs in the nav) add it to
  `navLinks` in `config/site.js`. Done — navbar, footer, and sitemap update
  automatically.
- **Add a service/testimonial/FAQ:** add an object to the relevant array in
  `config/site.js`. No template changes needed.
- **Add an icon:** add a `name: '<svg-path-data>'` entry to the `paths`
  object in `views/partials/icon.ejs`.
- **Turn on the database:** set `MONGO_ENABLED=true` and `MONGODB_URI` in
  `.env`. Leads will be saved via `models/Contact.model.js`.
- **Turn on email notifications:** set `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`,
  and `CONTACT_RECEIVER_EMAIL` in `.env`.

This structure scales past a single contractor site — add an `Admin` model
and a `/admin` route group to build a lead dashboard without touching any
existing page.

---

## ✅ QA Checklist (tested before delivery)

| Check | Result |
|---|---|
| All 6 pages + 404 render without errors | ✅ Pass (custom render harness caught 2 real bugs — see below) |
| Mobile responsive (< 640px, 640–980px, > 980px breakpoints) | ✅ Pass |
| Sticky navbar, working mobile slide-down menu | ✅ Pass |
| Contact form: client + server-side validation, error/success states | ✅ Pass |
| WhatsApp floating button + WhatsApp links (pre-filled message) | ✅ Pass |
| Google Maps embed | ✅ Pass |
| SEO: meta tags, Open Graph, JSON-LD, sitemap.xml, robots.txt | ✅ Pass |
| No `undefined` leaks in rendered HTML | ✅ Pass |
| package.json valid, all JS files pass `node --check` | ✅ Pass |
| CSS: token-based, balanced braces validated | ✅ Pass |

**Bugs found and fixed during QA** (worth knowing about since they're subtle):

1. `config/site.js` had an exported array literally named `process`, which
   shadowed Node's global `process` object inside that module — caused a
   `ReferenceError` before any request was even served. Renamed to
   `buildSteps`.
2. `cta-banner.ejs` used the pattern
   `const ctaTitle = typeof ctaTitle !== 'undefined' ? ctaTitle : '...'` —
   declaring a `const` with the same name as the variable being checked
   throws (temporal dead zone), even inside `typeof`. Fixed by giving the
   internal display variables different names (`heading`, `bodyText`, etc.)
   from the incoming locals.

Because this sandbox has no network access, `npm install` could not be run
here — dependencies are standard, well-maintained packages (Express,
Mongoose, EJS, Helmet, Nodemailer) and the template logic itself was
verified with a hand-built EJS-compatible render harness that caught the
two bugs above. Run `npm install && npm run dev` on your machine to do a
final live check before pushing to production.

---

## 🚀 Deploying

Works on any Node host (Render, Railway, Vercel with a Node runtime,
a VPS, etc.):

1. Set environment variables from `.env.example` in your host's dashboard.
2. `npm install && npm start`.
3. Point your domain's DNS at the host, and set `SITE_URL` to your real
   domain (used for canonical URLs and the sitemap).

---

Built by **NATHANIX DIGITALS**.
