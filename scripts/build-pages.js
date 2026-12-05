'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const DATA_FILE = path.join(ROOT, 'data', 'site-data.json');
const DOCS_DIR = path.join(ROOT, 'docs');

const EXCLUDED_REL = new Set([
  'admin.html',
  path.join('css', 'admin.css'),
  path.join('js', 'admin.js'),
]);

function copyDirClean(src, dest, relBase = '') {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const rel = relBase ? path.join(relBase, entry.name) : entry.name;
    if (EXCLUDED_REL.has(rel)) continue;
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirClean(srcPath, destPath, rel);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function toRelativeUploads(value) {
  if (typeof value === 'string' && value.startsWith('/uploads/')) {
    return `./${value.slice(1)}`;
  }
  return value;
}

function buildStaticSiteJson() {
  const raw = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  const sanitized = {
    brand: raw.brand,
    home: {
      ...raw.home,
      heroSlides: (raw.home?.heroSlides || []).map((s) => ({
        ...s,
        image: toRelativeUploads(s.image),
      })),
    },
    projects: (raw.projects || []).map((p) => ({
      ...p,
      coverImage: toRelativeUploads(p.coverImage),
      gallery: (p.gallery || []).map(toRelativeUploads),
    })),
    about: {
      ...raw.about,
      images: (raw.about?.images || []).map((img) => ({
        ...img,
        image: toRelativeUploads(img.image),
      })),
    },
    contact: raw.contact,
    settings: { adminPinEnabled: false },
  };
  const outDir = path.join(DOCS_DIR, 'data');
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'site-data.json'), JSON.stringify(sanitized, null, 2), 'utf8');
}

function buildHtmlEntry() {
  const srcHtml = fs.readFileSync(path.join(PUBLIC_DIR, 'index.html'), 'utf8');
  const patched = srcHtml
    .replaceAll('href="/css/styles.css"', 'href="./css/styles.css"')
    .replaceAll('href="/" class="mobile-brand"', 'href="#/" class="mobile-brand"')
    .replaceAll('href="/" class="mobile-nav-link"', 'href="#/" class="mobile-nav-link"')
    .replaceAll('href="/work" class="mobile-nav-link"', 'href="#/work" class="mobile-nav-link"')
    .replaceAll('href="/about" class="mobile-nav-link"', 'href="#/about" class="mobile-nav-link"')
    .replaceAll('href="/contact" class="mobile-nav-link"', 'href="#/contact" class="mobile-nav-link"')
    .replaceAll('href="/" class="rail-brand"', 'href="#/" class="rail-brand"')
    .replaceAll('href="/work" class="rail-link"', 'href="#/work" class="rail-link"')
    .replaceAll('href="/about" class="rail-link"', 'href="#/about" class="rail-link"')
    .replaceAll('href="/contact" class="rail-link"', 'href="#/contact" class="rail-link"')
    .replace(
      '<script type="module" src="/js/app.js"></script>',
      '<script>window.__STATIC_SITE__ = true;</script>\n  <script type="module" src="./js/app.js"></script>'
    );

  fs.writeFileSync(path.join(DOCS_DIR, 'index.html'), patched, 'utf8');
  fs.writeFileSync(path.join(DOCS_DIR, '404.html'), patched, 'utf8');
  fs.writeFileSync(path.join(DOCS_DIR, '.nojekyll'), '', 'utf8');
}

if (fs.existsSync(DOCS_DIR)) {
  fs.rmSync(DOCS_DIR, { recursive: true, force: true });
}
copyDirClean(PUBLIC_DIR, DOCS_DIR);
buildStaticSiteJson();
buildHtmlEntry();

console.log('Generated GitHub Pages static bundle in docs/ (PIN & inquiries excluded safely).');
