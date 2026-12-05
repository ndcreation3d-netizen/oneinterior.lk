'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = __dirname;
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const UPLOADS_DIR = process.env.UPLOADS_DIR
  ? path.resolve(process.env.UPLOADS_DIR)
  : path.join(PUBLIC_DIR, 'uploads');
const SEED_DIR = path.join(PUBLIC_DIR, 'uploads', 'seed');
const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(ROOT_DIR, 'data');
const DATA_FILE = path.join(DATA_DIR, 'site-data.json');

const MAX_JSON_BYTES = 2 * 1024 * 1024;
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

const ALLOWED_IMAGE_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.avif']);

function ensureDirectories() {
  for (const dir of [PUBLIC_DIR, UPLOADS_DIR, SEED_DIR, DATA_DIR]) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function getDefaultData() {
  return {
    brand: {
      name: 'ONE INTERIOR',
      descriptor: 'Interior Design Studio',
      domain: 'oneinterior.lk',
      pillars: 'Design • Build • Create',
      servicesLine: 'Interior Design | Furniture | Turn key Projects',
      tagline: 'From Concept to Completion.',
      location: 'Sri Lanka',
    },
    home: {
      heroTitle: 'ONE INTERIOR',
      heroSubtitle: 'Interior Design Studio',
      heroPillar: 'Design • Build • Create',
      heroServices: 'Interior Design | Furniture | Turn key Projects',
      heroTagline: 'From Concept to Completion.',
      heroLocation: 'Sri Lanka',
      heroSlides: [],
    },
    projects: [],
    about: {
      headline: 'Calm, timeless spaces crafted from concept to completion.',
      intro:
        'ONE INTERIOR is an architectural interior design studio in Sri Lanka dedicated to shaping warm, considered environments through interior architecture, bespoke furniture, and complete turnkey execution.',
      story:
        'Rooted in Sri Lankan craft, natural light, and honest materials—warm lime plaster, seasoned timber, travertine stone, and botanical tones—our studio approaches every commission with quiet precision. Whether shaping a private residence, a boutique hospitality space, or a signature piece of furniture, we guide every detail seamlessly from initial spatial concept to final handover.',
      philosophy: 'Design • Build • Create — From Concept to Completion.',
      images: [],
      services: [
        {
          title: 'Interior Design',
          description:
            'Thoughtful spatial planning, architectural detailing, material specification, and warm lighting curation tailored to the rhythm of daily life and tropical climate.',
        },
        {
          title: 'Furniture',
          description:
            'Custom-designed and locally handcrafted furniture pieces—dining tables, seating, cabinetry, and joinery crafted in solid Sri Lankan timber, woven cane, stone, and natural textiles.',
        },
        {
          title: 'Turn key Projects',
          description:
            'Single-point responsibility from initial drawings and procurement to site construction, finishing, and final styling—delivering complete spaces ready to inhabit.',
        },
      ],
      process: [
        {
          step: '01',
          title: 'Concept & Dialogue',
          description: 'Listening closely to your spatial needs, site context, light, and lifestyle to establish a clear architectural direction.',
        },
        {
          step: '02',
          title: 'Design & Materiality',
          description: 'Developing measured layouts, custom joinery drawings, and curated tactile palettes in plaster, wood, stone, and woven fabric.',
        },
        {
          step: '03',
          title: 'Craft & Build',
          description: 'Fabricating bespoke furniture and coordinating trusted artisans, engineers, and site teams with disciplined quality oversight.',
        },
        {
          step: '04',
          title: 'Completion',
          description: 'Installing every bespoke piece, tuning lighting and finishes, and handing over a serene, fully realized space.',
        },
      ],
      footerAbout:
        'ONE INTERIOR is a Sri Lanka-based Interior Design Studio crafting architectural interiors, bespoke furniture, and complete turnkey projects — from concept to completion.',
    },
    contact: {
      studioName: 'ONE INTERIOR',
      descriptor: 'Interior Design Studio',
      website: 'oneinterior.lk',
      country: 'Sri Lanka',
      address: 'Colombo, Sri Lanka',
      email: 'hello@oneinterior.lk',
      phone: '+94 11 269 0410',
      whatsapp: '+94 77 450 0410',
      hours: 'Monday – Saturday, 9:00 AM – 6:00 PM',
      instagram: '@oneinterior.lk',
      note: 'Available for residential, hospitality, commercial interiors, bespoke furniture, and turnkey commissions across Sri Lanka.',
    },
    settings: {
      adminPinEnabled: false,
      adminPin: '1234',
    },
    inquiries: [],
  };
}

function loadSiteData() {
  ensureDirectories();
  if (!fs.existsSync(DATA_FILE)) {
    const initial = getDefaultData();
    saveSiteData(initial);
    return initial;
  }
  const raw = fs.readFileSync(DATA_FILE, 'utf8');
  return JSON.parse(raw);
}

function saveSiteData(data) {
  ensureDirectories();
  const tempPath = `${DATA_FILE}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tempPath, DATA_FILE);
}

function publicSitePayload(data) {
  return {
    brand: data.brand,
    home: data.home,
    projects: data.projects,
    about: data.about,
    contact: data.contact,
    settings: {
      adminPinEnabled: Boolean(data.settings && data.settings.adminPinEnabled),
    },
  };
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_JSON_BYTES) {
        reject(Object.assign(new Error('Request body too large'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(Object.assign(new Error('Invalid JSON payload'), { statusCode: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function readBinaryBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(Object.assign(new Error('Image exceeds 15 MB upload limit'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function sanitizeSlug(value, fallback = 'image') {
  const cleaned = String(value || fallback)
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || fallback;
}

function extFromHeaders(fileNameHeader, contentTypeHeader) {
  const rawExt = path.extname(String(fileNameHeader || '')).toLowerCase();
  if (ALLOWED_IMAGE_EXT.has(rawExt)) return rawExt;
  const mime = String(contentTypeHeader || '').split(';')[0].trim().toLowerCase();
  const mimeMap = {
    'image/png': '.png',
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/webp': '.webp',
    'image/gif': '.gif',
    'image/avif': '.avif',
  };
  return mimeMap[mime] || '';
}

function getExpectedPin(data) {
  if (process.env.ADMIN_PIN) return String(process.env.ADMIN_PIN);
  return String((data.settings && data.settings.adminPin) || '1234');
}

function isAuthorized(req, data) {
  if (!data.settings || !data.settings.adminPinEnabled) return true;
  const provided = String(req.headers['x-studio-pin'] || '');
  return provided === getExpectedPin(data);
}

function makeId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
}

function normalizeStringArray(input) {
  if (Array.isArray(input)) {
    return input.map((v) => String(v).trim()).filter(Boolean);
  }
  if (typeof input === 'string') {
    return input
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);
  }
  return [];
}

function serveStaticFile(res, filePath, allowedRoot = PUBLIC_DIR) {
  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(path.resolve(allowedRoot))) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  fs.stat(resolved, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(resolved).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const isUpload = resolved.startsWith(UPLOADS_DIR);
    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': isUpload ? 'public, max-age=604800' : 'no-cache',
    });
    fs.createReadStream(resolved).pipe(res);
  });
}

async function handleApi(req, res, pathname) {
  const data = loadSiteData();
  const method = req.method || 'GET';

  // Public site payload
  if (method === 'GET' && pathname === '/api/site') {
    return sendJson(res, 200, publicSitePayload(data));
  }

  // Public inquiry submission
  if (method === 'POST' && pathname === '/api/inquiries') {
    const body = await readJsonBody(req);
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim();
    const phone = String(body.phone || '').trim();
    const service = String(body.service || 'Interior Design').trim();
    const projectRef = String(body.projectRef || '').trim();
    const message = String(body.message || '').trim();

    if (!name || (!email && !phone) || !message) {
      return sendJson(res, 400, {
        error: 'Please enter your name, email or phone, and a brief message.',
      });
    }

    const inquiry = {
      id: makeId('inq'),
      name,
      email,
      phone,
      service,
      projectRef,
      message,
      status: 'new',
      notes: '',
      createdAt: new Date().toISOString(),
    };
    data.inquiries = [inquiry, ...(data.inquiries || [])];
    saveSiteData(data);
    return sendJson(res, 201, { ok: true, inquiry });
  }

  // PIN verification
  if (method === 'POST' && pathname === '/api/auth/verify') {
    const body = await readJsonBody(req);
    if (!data.settings || !data.settings.adminPinEnabled) {
      return sendJson(res, 200, { authorized: true, adminPinEnabled: false });
    }
    const valid = String(body.pin || '') === getExpectedPin(data);
    return sendJson(res, valid ? 200 : 401, {
      authorized: valid,
      adminPinEnabled: true,
      error: valid ? undefined : 'Incorrect Studio PIN.',
    });
  }

  // All remaining management routes enforce optional Studio PIN
  if (!isAuthorized(req, data)) {
    return sendJson(res, 401, { error: 'Studio PIN required.' });
  }

  // Upload image file
  if (method === 'POST' && pathname === '/api/upload') {
    let rawName = 'upload';
    try {
      rawName = decodeURIComponent(String(req.headers['x-file-name'] || 'upload'));
    } catch {
      rawName = 'upload';
    }
    const ext = extFromHeaders(rawName, req.headers['content-type']);
    if (!ext) {
      return sendJson(res, 400, {
        error: 'Unsupported file type. Please upload PNG, JPG, WEBP, GIF, or AVIF images.',
      });
    }
    const buffer = await readBinaryBody(req, MAX_UPLOAD_BYTES);
    if (!buffer.length) {
      return sendJson(res, 400, { error: 'Uploaded file was empty.' });
    }
    const base = sanitizeSlug(path.basename(rawName, path.extname(rawName)), 'studio-photo');
    const filename = `${Date.now()}-${crypto.randomBytes(3).toString('hex')}-${base}${ext}`;
    const dest = path.join(UPLOADS_DIR, filename);
    fs.writeFileSync(dest, buffer);
    return sendJson(res, 201, { url: `/uploads/${filename}`, filename });
  }

  // Projects CRUD
  if (method === 'POST' && pathname === '/api/projects') {
    const body = await readJsonBody(req);
    const title = String(body.title || '').trim();
    const gallery = normalizeStringArray(body.gallery);
    const coverImage = String(body.coverImage || gallery[0] || '').trim();
    if (!title || !coverImage) {
      return sendJson(res, 400, { error: 'Project title and at least one image are required.' });
    }
    const mergedGallery = gallery.includes(coverImage) ? gallery : [coverImage, ...gallery];
    const project = {
      id: makeId('proj'),
      title,
      category: String(body.category || 'Interior Design').trim(),
      location: String(body.location || 'Sri Lanka').trim(),
      year: String(body.year || new Date().getFullYear()).trim(),
      area: String(body.area || '').trim(),
      client: String(body.client || 'Private Commission').trim(),
      featuredOnHome: Boolean(body.featuredOnHome),
      summary: String(body.summary || '').trim(),
      description: String(body.description || body.summary || '').trim(),
      scope: normalizeStringArray(body.scope),
      coverImage,
      gallery: mergedGallery,
      createdAt: new Date().toISOString(),
    };
    data.projects = [project, ...(data.projects || [])];
    saveSiteData(data);
    return sendJson(res, 201, { ok: true, project, site: publicSitePayload(data) });
  }

  // Reorder projects
  if (method === 'POST' && pathname === '/api/projects/reorder') {
    const body = await readJsonBody(req);
    const id = String(body.id || '');
    const dir = String(body.direction || '');
    const list = data.projects || [];
    const idx = list.findIndex((p) => p.id === id);
    if (idx === -1) return sendJson(res, 404, { error: 'Project not found.' });
    const swapIdx = dir === 'up' ? idx - 1 : dir === 'down' ? idx + 1 : -1;
    if (swapIdx >= 0 && swapIdx < list.length) {
      [list[idx], list[swapIdx]] = [list[swapIdx], list[idx]];
      data.projects = list;
      saveSiteData(data);
    }
    return sendJson(res, 200, { ok: true, site: publicSitePayload(data) });
  }

  // Duplicate project
  if (method === 'POST' && pathname.startsWith('/api/projects/') && pathname.endsWith('/duplicate')) {
    const id = decodeURIComponent(pathname.slice('/api/projects/'.length, -'/duplicate'.length));
    const source = (data.projects || []).find((p) => p.id === id);
    if (!source) return sendJson(res, 404, { error: 'Project not found.' });
    const copy = {
      ...source,
      id: makeId('proj'),
      title: `${source.title} (Copy)`,
      featuredOnHome: false,
      createdAt: new Date().toISOString(),
    };
    data.projects = [copy, ...(data.projects || [])];
    saveSiteData(data);
    return sendJson(res, 201, { ok: true, project: copy, site: publicSitePayload(data) });
  }

  if (pathname.startsWith('/api/projects/')) {
    const id = decodeURIComponent(pathname.slice('/api/projects/'.length));
    const idx = (data.projects || []).findIndex((p) => p.id === id);
    if (idx === -1) {
      return sendJson(res, 404, { error: 'Project not found.' });
    }

    if (method === 'PUT') {
      const body = await readJsonBody(req);
      const current = data.projects[idx];
      const nextGallery = body.gallery !== undefined ? normalizeStringArray(body.gallery) : current.gallery;
      const nextCover =
        body.coverImage !== undefined
          ? String(body.coverImage || nextGallery[0] || '').trim()
          : current.coverImage;
      const ensuredGallery =
        nextCover && !nextGallery.includes(nextCover) ? [nextCover, ...nextGallery] : nextGallery;

      data.projects[idx] = {
        ...current,
        title: body.title !== undefined ? String(body.title).trim() : current.title,
        category: body.category !== undefined ? String(body.category).trim() : current.category,
        location: body.location !== undefined ? String(body.location).trim() : current.location,
        year: body.year !== undefined ? String(body.year).trim() : current.year,
        area: body.area !== undefined ? String(body.area).trim() : current.area,
        client: body.client !== undefined ? String(body.client).trim() : current.client,
        featuredOnHome:
          body.featuredOnHome !== undefined ? Boolean(body.featuredOnHome) : current.featuredOnHome,
        summary: body.summary !== undefined ? String(body.summary).trim() : current.summary,
        description: body.description !== undefined ? String(body.description).trim() : current.description,
        scope: body.scope !== undefined ? normalizeStringArray(body.scope) : current.scope,
        coverImage: nextCover || ensuredGallery[0] || '',
        gallery: ensuredGallery,
      };
      saveSiteData(data);
      return sendJson(res, 200, { ok: true, project: data.projects[idx], site: publicSitePayload(data) });
    }

    if (method === 'DELETE') {
      data.projects.splice(idx, 1);
      saveSiteData(data);
      return sendJson(res, 200, { ok: true, site: publicSitePayload(data) });
    }
  }

  // Home slides & text
  if (method === 'POST' && pathname === '/api/home/slides') {
    const body = await readJsonBody(req);
    const image = String(body.image || '').trim();
    if (!image) {
      return sendJson(res, 400, { error: 'Image is required for a Home showcase slide.' });
    }
    const slide = {
      id: makeId('hero'),
      image,
      caption: String(body.caption || 'ONE INTERIOR — Featured Space').trim(),
      category: String(body.category || 'Interior Design').trim(),
    };
    data.home.heroSlides = [slide, ...(data.home.heroSlides || [])];
    saveSiteData(data);
    return sendJson(res, 201, { ok: true, slide, site: publicSitePayload(data) });
  }

  if (method === 'POST' && pathname === '/api/home/slides/reorder') {
    const body = await readJsonBody(req);
    const id = String(body.id || '');
    const dir = String(body.direction || '');
    const list = data.home.heroSlides || [];
    const idx = list.findIndex((s) => s.id === id);
    if (idx === -1) return sendJson(res, 404, { error: 'Slide not found.' });
    const swapIdx = dir === 'up' ? idx - 1 : dir === 'down' ? idx + 1 : -1;
    if (swapIdx >= 0 && swapIdx < list.length) {
      [list[idx], list[swapIdx]] = [list[swapIdx], list[idx]];
      data.home.heroSlides = list;
      saveSiteData(data);
    }
    return sendJson(res, 200, { ok: true, site: publicSitePayload(data) });
  }

  if (method === 'DELETE' && pathname.startsWith('/api/home/slides/')) {
    const id = decodeURIComponent(pathname.slice('/api/home/slides/'.length));
    data.home.heroSlides = (data.home.heroSlides || []).filter((s) => s.id !== id);
    saveSiteData(data);
    return sendJson(res, 200, { ok: true, site: publicSitePayload(data) });
  }

  if (method === 'PUT' && pathname === '/api/home') {
    const body = await readJsonBody(req);
    data.home = {
      ...data.home,
      heroTitle: body.heroTitle !== undefined ? String(body.heroTitle).trim() : data.home.heroTitle,
      heroSubtitle: body.heroSubtitle !== undefined ? String(body.heroSubtitle).trim() : data.home.heroSubtitle,
      heroPillar: body.heroPillar !== undefined ? String(body.heroPillar).trim() : data.home.heroPillar,
      heroServices: body.heroServices !== undefined ? String(body.heroServices).trim() : data.home.heroServices,
      heroTagline: body.heroTagline !== undefined ? String(body.heroTagline).trim() : data.home.heroTagline,
      heroLocation: body.heroLocation !== undefined ? String(body.heroLocation).trim() : data.home.heroLocation,
    };
    saveSiteData(data);
    return sendJson(res, 200, { ok: true, site: publicSitePayload(data) });
  }

  // About images & copy
  if (method === 'POST' && pathname === '/api/about/images') {
    const body = await readJsonBody(req);
    const image = String(body.image || '').trim();
    if (!image) {
      return sendJson(res, 400, { error: 'Image is required for the About page.' });
    }
    const item = {
      id: makeId('about'),
      image,
      caption: String(body.caption || 'ONE INTERIOR Studio').trim(),
    };
    data.about.images = [item, ...(data.about.images || [])];
    saveSiteData(data);
    return sendJson(res, 201, { ok: true, item, site: publicSitePayload(data) });
  }

  if (method === 'DELETE' && pathname.startsWith('/api/about/images/')) {
    const id = decodeURIComponent(pathname.slice('/api/about/images/'.length));
    data.about.images = (data.about.images || []).filter((img) => img.id !== id);
    saveSiteData(data);
    return sendJson(res, 200, { ok: true, site: publicSitePayload(data) });
  }

  if (method === 'PUT' && pathname === '/api/about') {
    const body = await readJsonBody(req);
    data.about = {
      ...data.about,
      headline: body.headline !== undefined ? String(body.headline).trim() : data.about.headline,
      intro: body.intro !== undefined ? String(body.intro).trim() : data.about.intro,
      story: body.story !== undefined ? String(body.story).trim() : data.about.story,
      philosophy: body.philosophy !== undefined ? String(body.philosophy).trim() : data.about.philosophy,
      footerAbout: body.footerAbout !== undefined ? String(body.footerAbout).trim() : data.about.footerAbout,
      services: Array.isArray(body.services) ? body.services : data.about.services,
      process: Array.isArray(body.process) ? body.process : data.about.process,
    };
    saveSiteData(data);
    return sendJson(res, 200, { ok: true, site: publicSitePayload(data) });
  }

  // Contact details
  if (method === 'PUT' && pathname === '/api/contact') {
    const body = await readJsonBody(req);
    data.contact = {
      ...data.contact,
      studioName: body.studioName !== undefined ? String(body.studioName).trim() : data.contact.studioName,
      descriptor: body.descriptor !== undefined ? String(body.descriptor).trim() : data.contact.descriptor,
      website: body.website !== undefined ? String(body.website).trim() : data.contact.website,
      country: body.country !== undefined ? String(body.country).trim() : data.contact.country,
      address: body.address !== undefined ? String(body.address).trim() : data.contact.address,
      email: body.email !== undefined ? String(body.email).trim() : data.contact.email,
      phone: body.phone !== undefined ? String(body.phone).trim() : data.contact.phone,
      whatsapp: body.whatsapp !== undefined ? String(body.whatsapp).trim() : data.contact.whatsapp,
      hours: body.hours !== undefined ? String(body.hours).trim() : data.contact.hours,
      instagram: body.instagram !== undefined ? String(body.instagram).trim() : data.contact.instagram,
      note: body.note !== undefined ? String(body.note).trim() : data.contact.note,
    };
    saveSiteData(data);
    return sendJson(res, 200, { ok: true, site: publicSitePayload(data) });
  }

  // Inquiries management
  if (method === 'GET' && pathname === '/api/inquiries') {
    return sendJson(res, 200, { inquiries: data.inquiries || [] });
  }

  if (method === 'PATCH' && pathname.startsWith('/api/inquiries/')) {
    const id = decodeURIComponent(pathname.slice('/api/inquiries/'.length));
    const idx = (data.inquiries || []).findIndex((inq) => inq.id === id);
    if (idx === -1) return sendJson(res, 404, { error: 'Inquiry not found.' });
    const body = await readJsonBody(req);
    const allowedStatuses = new Set(['new', 'contacted', 'archived']);
    const nextStatus = allowedStatuses.has(body.status) ? body.status : data.inquiries[idx].status || 'new';
    data.inquiries[idx] = {
      ...data.inquiries[idx],
      status: nextStatus,
      notes: body.notes !== undefined ? String(body.notes) : data.inquiries[idx].notes || '',
    };
    saveSiteData(data);
    return sendJson(res, 200, { ok: true, inquiry: data.inquiries[idx], inquiries: data.inquiries });
  }

  if (method === 'DELETE' && pathname.startsWith('/api/inquiries/')) {
    const id = decodeURIComponent(pathname.slice('/api/inquiries/'.length));
    data.inquiries = (data.inquiries || []).filter((inq) => inq.id !== id);
    saveSiteData(data);
    return sendJson(res, 200, { ok: true, inquiries: data.inquiries });
  }

  // Media Library listing & safe cleanup
  if (method === 'GET' && pathname === '/api/media') {
    const collectFiles = (dirPath, urlPrefix, isSeed) => {
      if (!fs.existsSync(dirPath)) return [];
      return fs
        .readdirSync(dirPath, { withFileTypes: true })
        .filter((d) => d.isFile() && ALLOWED_IMAGE_EXT.has(path.extname(d.name).toLowerCase()))
        .map((d) => {
          const full = path.join(dirPath, d.name);
          const stat = fs.statSync(full);
          const url = `${urlPrefix}/${d.name}`;
          const usedBy = [];
          for (const p of data.projects || []) {
            if (p.coverImage === url || (p.gallery || []).includes(url)) usedBy.push(`Work: ${p.title}`);
          }
          for (const s of data.home?.heroSlides || []) {
            if (s.image === url) usedBy.push('Home Showcase');
          }
          for (const a of data.about?.images || []) {
            if (a.image === url) usedBy.push('About Studio');
          }
          return {
            url,
            filename: d.name,
            isSeed,
            sizeBytes: stat.size,
            modifiedAt: stat.mtime.toISOString(),
            usedBy,
          };
        });
    };
    const customFiles = collectFiles(UPLOADS_DIR, '/uploads', false);
    const seedFiles = collectFiles(SEED_DIR, '/uploads/seed', true);
    const all = [...customFiles.sort((a, b) => b.modifiedAt.localeCompare(a.modifiedAt)), ...seedFiles];
    return sendJson(res, 200, { files: all });
  }

  if (method === 'DELETE' && pathname === '/api/media') {
    const body = await readJsonBody(req);
    const url = String(body.url || '');
    if (!url.startsWith('/uploads/') || url.startsWith('/uploads/seed/')) {
      return sendJson(res, 400, { error: 'Only custom uploaded images can be deleted from disk.' });
    }
    const rel = path.basename(url);
    const target = path.resolve(path.join(UPLOADS_DIR, rel));
    if (!target.startsWith(UPLOADS_DIR) || !fs.existsSync(target)) {
      return sendJson(res, 404, { error: 'Image file not found.' });
    }
    fs.unlinkSync(target);
    return sendJson(res, 200, { ok: true });
  }

  // Backup export & restore
  if (method === 'GET' && pathname === '/api/backup') {
    return sendJson(res, 200, {
      exportedAt: new Date().toISOString(),
      ...publicSitePayload(data),
      inquiries: data.inquiries || [],
    });
  }

  if (method === 'POST' && pathname === '/api/backup/restore') {
    const body = await readJsonBody(req);
    if (!body || !body.brand || !Array.isArray(body.projects) || !body.about || !body.contact) {
      return sendJson(res, 400, { error: 'Invalid ONE INTERIOR backup file format.' });
    }
    const restored = {
      ...data,
      brand: body.brand,
      home: body.home || data.home,
      projects: body.projects,
      about: body.about,
      contact: body.contact,
      inquiries: Array.isArray(body.inquiries) ? body.inquiries : data.inquiries,
    };
    saveSiteData(restored);
    return sendJson(res, 200, { ok: true, site: publicSitePayload(restored) });
  }

  // Studio Manager PIN settings
  if (method === 'PUT' && pathname === '/api/settings') {
    const body = await readJsonBody(req);
    const adminPinEnabled = Boolean(body.adminPinEnabled);
    const nextPin = body.adminPin !== undefined ? String(body.adminPin).trim() : data.settings.adminPin;
    if (adminPinEnabled && (!nextPin || nextPin.length < 4)) {
      return sendJson(res, 400, { error: 'Studio PIN must be at least 4 characters.' });
    }
    data.settings = {
      adminPinEnabled,
      adminPin: nextPin || '1234',
    };
    saveSiteData(data);
    return sendJson(res, 200, {
      ok: true,
      settings: { adminPinEnabled: data.settings.adminPinEnabled },
    });
  }

  return sendJson(res, 404, { error: 'API endpoint not found.' });
}

const server = http.createServer(async (req, res) => {
  try {
    const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = decodeURIComponent(parsedUrl.pathname);

    if (pathname.startsWith('/api/')) {
      await handleApi(req, res, pathname);
      return;
    }

    // Serve dedicated standalone Studio Admin portal (/admin)
    if (pathname === '/admin' || pathname === '/admin/') {
      serveStaticFile(res, path.join(PUBLIC_DIR, 'admin.html'));
      return;
    }

    // Serve uploaded files even if UPLOADS_DIR is on an external persistent volume
    if (pathname.startsWith('/uploads/') && !pathname.startsWith('/uploads/seed/')) {
      const fileName = path.basename(pathname);
      const uploadCandidate = path.resolve(path.join(UPLOADS_DIR, fileName));
      if (uploadCandidate.startsWith(UPLOADS_DIR) && fs.existsSync(uploadCandidate) && fs.statSync(uploadCandidate).isFile()) {
        serveStaticFile(res, uploadCandidate, UPLOADS_DIR);
        return;
      }
    }

    // Serve static files or public SPA index.html
    const cleanRel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    const candidate = path.join(PUBLIC_DIR, cleanRel);
    const resolved = path.resolve(candidate);

    if (resolved.startsWith(PUBLIC_DIR) && fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
      serveStaticFile(res, resolved);
      return;
    }

    // Public SPA routes (/, /work, /about, /contact)
    const indexPath = path.join(PUBLIC_DIR, 'index.html');
    if (fs.existsSync(indexPath)) {
      serveStaticFile(res, indexPath);
      return;
    }

    res.writeHead(404);
    res.end('Not found');
  } catch (err) {
    const status = err.statusCode || 500;
    if (!res.headersSent) {
      sendJson(res, status, { error: err.message || 'Server error' });
    } else {
      res.end();
    }
  }
});

ensureDirectories();
server.listen(PORT, () => {
  console.log(`ONE INTERIOR Studio running at http://localhost:${PORT}`);
});
