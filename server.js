// ==========================================================
// server.js
// Application entry point.
//
// Boot order matters here:
// 1. Load env vars
// 2. Connect to MongoDB (non-blocking — see config/db.js)
// 3. Configure Express (security, parsing, static files, views)
// 4. Mount routes
// 5. 404 + error handlers (must be LAST)
// ==========================================================

import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import mongoSanitize from 'express-mongo-sanitize';

import connectDB from './config/db.js';
import { company, navLinks } from './config/site.js';
import pagesRoutes from './routes/pages.routes.js';
import contactRoutes from './routes/contact.routes.js';
import { render404 } from './controllers/pages.controller.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// --- 1. Database -------------------------------------------------
await connectDB();

// --- 2. View engine ------------------------------------------------
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// --- 3. Security & performance middleware ---------------------------
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        // Unsplash-hosted stock imagery + Google Maps embed.
        imgSrc: ["'self'", 'data:', 'https://images.unsplash.com'],
        frameSrc: ["'self'", 'https://www.google.com'],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        connectSrc: ["'self'"],
      },
    },
  })
);
app.use(compression());
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(mongoSanitize());

// --- 4. Body parsing -------------------------------------------------
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// --- 5. Static assets (cached aggressively — filenames should be
//        versioned/cache-busted at deploy time if they change often) --
app.use(
  express.static(path.join(__dirname, 'public'), {
    maxAge: process.env.NODE_ENV === 'production' ? '30d' : 0,
  })
);

// --- 6. Global template locals ---------------------------------------
// Available in EVERY view without each controller repeating itself.
app.use((req, res, next) => {
  res.locals.company = company;
  res.locals.navLinks = navLinks;
  res.locals.currentPath = req.path;
  res.locals.currentYear = new Date().getFullYear();
  next();
});

// --- 7. Routes ---------------------------------------------------------
app.use('/', pagesRoutes);
app.use('/', contactRoutes);

// Lightweight health check — useful for uptime monitors / load balancers.
app.get('/healthz', (req, res) => res.status(200).json({ status: 'ok' }));

// robots.txt & sitemap.xml are served as static-like routes so search
// engines always get a fast, correct response.
app.get('/robots.txt', (req, res) => {
  res.type('text/plain').send(`User-agent: *\nAllow: /\nSitemap: ${process.env.SITE_URL || ''}/sitemap.xml`);
});

app.get('/sitemap.xml', (req, res) => {
  const base = process.env.SITE_URL || `${req.protocol}://${req.get('host')}`;
  const pages = ['/', '/services', '/why-us', '/pricing', '/about', '/contact'];
  const urls = pages
    .map((p) => `  <url><loc>${base}${p}</loc><changefreq>weekly</changefreq></url>`)
    .join('\n');
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`);
});

// --- 8. 404 handler (must come after all real routes) -------------------
app.use(render404);

// --- 9. Central error handler (must have 4 args for Express to
//        recognize it as an error handler) --------------------------------
app.use((err, req, res, next) => {
  console.error('🔥 Unhandled error:', err);
  res.status(err.status || 500).render('errors/404', {
    meta: {
      title: 'Something Went Wrong | Graham Construction',
      description: 'An unexpected error occurred.',
      path: req.originalUrl,
    },
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Graham Construction site running at http://localhost:${PORT}`);
});

export default app;
