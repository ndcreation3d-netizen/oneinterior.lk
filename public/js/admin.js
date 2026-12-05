import { escapeHtml, showToast, formatShortDate } from './utils.js';
import { api } from './api.js';
import { state, setStudioPin } from './state.js';

const I18N = {
  en: {
    studioAdmin: 'Studio Workspace',
    liveOnline: 'Website Connected',
    navOverview: 'Dashboard',
    navAdd: 'Add & Update Page',
    navLibrary: 'Portfolio & Pages',
    navMedia: 'Media Library',
    navInquiries: 'Client Inquiries',
    navServices: 'Services & Process',
    navSettings: 'Backup & Security',
    statProjects: 'Completed Works',
    statSlides: 'Home Slides',
    statMedia: 'Studio Photos',
    statInquiries: 'New Inquiries',
    quickActionsTitle: 'Quick Actions',
    qaWorkTitle: 'Add New Work',
    qaWorkDesc: 'Upload photos & project details to Work gallery.',
    qaHomeTitle: 'Update First Page',
    qaHomeDesc: 'Add full-screen photo or change centered name.',
    qaAboutTitle: 'Edit Studio About',
    qaAboutDesc: 'Update studio story, photos & footer bio.',
    qaContactTitle: 'Contact Details',
    qaContactDesc: 'Update phone, WhatsApp, email & hours.',
    choosePageTitle: 'Choose Which Page to Update',
    livePreview: 'Live Card Preview (Hover for Color)',
    liveHeroPreview: 'First Page Full-Screen Preview',
    recentProjects: 'Recent Projects',
    recentInquiries: 'Latest Inquiries',
  },
  si: {
    studioAdmin: 'පාලන පුවරුව (CMS)',
    liveOnline: 'වෙබ් අඩවිය සම්බන්ධයි',
    navOverview: 'මුල් පුවරුව (Dashboard)',
    navAdd: 'පිටු වලට එක් කරන්න',
    navLibrary: 'Projects සහ පිටු',
    navMedia: 'පිංතූර ගබඩාව (Media)',
    navInquiries: 'පාරිභෝගික පණිවිඩ',
    navServices: 'සේවා සහ ක්‍රියාවලිය',
    navSettings: 'Backup සහ ආරක්ෂාව',
    statProjects: 'සම්පූර්ණ කළ වැඩ',
    statSlides: 'Home පිංතූර',
    statMedia: 'මුළු පිංතූර ගණන',
    statInquiries: 'අලුත් පණිවිඩ',
    quickActionsTitle: 'ඉක්මන් පියවර',
    qaWorkTitle: 'නව Project එකක් දාන්න',
    qaWorkDesc: 'Work පිටුවට photos සහ විස්තර එක් කරන්න.',
    qaHomeTitle: 'මුල් පිටුව වෙනස් කරන්න',
    qaHomeDesc: 'Full-screen පිංතූර හා මැද වචන වෙනස් කරන්න.',
    qaAboutTitle: 'About විස්තර සංස්කරණය',
    qaAboutDesc: 'Studio විස්තර, photos හා footer text වෙනස් කරන්න.',
    qaContactTitle: 'Contact තොරතුරු',
    qaContactDesc: 'දුරකථන, WhatsApp, email සහ වේලාවන් වෙනස් කරන්න.',
    choosePageTitle: 'Update කිරීමට අවශ්‍ය පිටුව තෝරන්න',
    livePreview: 'සජීවී පෙරදසුන (Hover කර Color බලන්න)',
    liveHeroPreview: 'මුල් පිටුවේ Full-Screen පෙරදසුන',
    recentProjects: 'මෑත කළ වැඩ',
    recentInquiries: 'නවතම පණිවිඩ',
  },
};

const adminState = {
  section: 'overview',
  addTarget: 'work',
  lang: localStorage.getItem('one_interior_admin_lang') || 'en',
  searchQuery: '',
  categoryFilter: 'All',
  inquiryFilter: 'all',
  mediaList: [],
  draftImages: [],
  draftCover: '',
};

function t(key) {
  return (I18N[adminState.lang] || I18N.en)[key] || I18N.en[key] || key;
}

function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function wireDropzone({ zoneId, inputId, multiple, onUploaded }) {
  const zone = document.getElementById(zoneId);
  const input = document.getElementById(inputId);
  if (!zone || !input) return;

  const processFiles = async (fileList) => {
    const files = Array.from(fileList || []).filter(
      (f) => f.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|avif)$/i.test(f.name)
    );
    if (!files.length) {
      showToast('Please select valid image files (JPG, PNG, WEBP).', true);
      return;
    }
    const titleEl = zone.querySelector('.dropzone-title');
    const orig = titleEl ? titleEl.textContent : '';
    if (titleEl) titleEl.textContent = `Uploading ${files.length} photo${files.length > 1 ? 's' : ''}...`;

    try {
      const urls = [];
      for (const file of files) {
        const res = await api.uploadImage(file);
        if (res.url) urls.push(res.url);
      }
      onUploaded(urls);
      showToast(`Uploaded ${urls.length} photo${urls.length > 1 ? 's' : ''}.`);
    } catch (err) {
      showToast(err.message || 'Image upload failed.', true);
    } finally {
      if (titleEl) titleEl.textContent = orig;
      input.value = '';
    }
  };

  input.addEventListener('change', (e) => processFiles(e.target.files));
  zone.addEventListener('dragover', (e) => {
    e.preventDefault();
    zone.classList.add('is-dragover');
  });
  zone.addEventListener('dragleave', () => zone.classList.remove('is-dragover'));
  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    zone.classList.remove('is-dragover');
    processFiles(multiple ? e.dataTransfer?.files : [e.dataTransfer?.files?.[0]].filter(Boolean));
  });
}

function renderPreviewStrip(containerId, images, coverUrl, onChange) {
  const wrap = document.getElementById(containerId);
  if (!wrap) return;
  if (!images.length) {
    wrap.innerHTML = '';
    return;
  }

  wrap.innerHTML = images
    .map((url) => {
      const isCover = url === coverUrl;
      return `
        <div class="upload-preview-item${isCover ? ' is-cover' : ''}">
          <img src="${escapeHtml(url)}" alt="Preview" />
          <div class="upload-preview-actions">
            <button type="button" class="preview-mini-btn${isCover ? ' is-cover-btn' : ''}" data-set-cover="${escapeHtml(url)}">
              ${isCover ? 'Cover' : 'Set Cover'}
            </button>
            <button type="button" class="preview-mini-btn" data-remove-img="${escapeHtml(url)}" style="color:#8f2d26;">
              Remove
            </button>
          </div>
        </div>
      `;
    })
    .join('');

  wrap.querySelectorAll('[data-set-cover]').forEach((btn) => {
    btn.addEventListener('click', () => onChange(images, btn.getAttribute('data-set-cover')));
  });
  wrap.querySelectorAll('[data-remove-img]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const url = btn.getAttribute('data-remove-img');
      const next = images.filter((u) => u !== url);
      onChange(next, coverUrl === url ? next[0] || '' : coverUrl);
    });
  });
}

function renderPinGate(container) {
  container.innerHTML = `
    <div style="min-height:100vh; display:flex; align-items:center; justify-content:center; padding:24px; background:var(--bg-cream);">
      <div class="pin-gate-card" style="margin:0; width:100%;">
        <span class="eyebrow" style="justify-content:center;">ONE INTERIOR</span>
        <h1 class="page-title" style="font-size: 36px;">Studio Workspace</h1>
        <p style="color: var(--ink-muted); margin-bottom: 24px;">
          Enter your Studio PIN to access content management and media uploads.
        </p>
        <form id="pin-unlock-form" style="display:flex; flex-direction:column; gap:14px;">
          <input
            type="password"
            id="studio-pin-input"
            class="form-input"
            placeholder="Enter Studio PIN"
            required
            autocomplete="current-password"
            style="text-align:center; letter-spacing:0.25em;"
          />
          <button type="submit" class="btn btn-olive">Unlock Workspace</button>
        </form>
      </div>
    </div>
  `;

  document.getElementById('pin-unlock-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const pin = document.getElementById('studio-pin-input')?.value || '';
    try {
      const res = await api.verifyPin(pin);
      if (res.authorized) {
        setStudioPin(pin);
        state.pinUnlocked = true;
        showToast('Workspace unlocked.');
        renderAdminApp();
      }
    } catch (err) {
      showToast(err.message || 'Incorrect PIN.', true);
    }
  });
}

function renderOverviewSection(site) {
  const projects = site.projects || [];
  const slides = site.home?.heroSlides || [];
  const inquiries = state.inquiries || [];
  const newInquiries = inquiries.filter((i) => (i.status || 'new') === 'new');

  return `
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-label">${t('statProjects')}</div>
        <div class="stat-value">${projects.length}</div>
        <div class="stat-sub">${projects.filter((p) => p.featuredOnHome).length} featured on Home</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">${t('statSlides')}</div>
        <div class="stat-value">${slides.length}</div>
        <div class="stat-sub">Full-screen showcase</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">${t('statMedia')}</div>
        <div class="stat-value">${adminState.mediaList.length}</div>
        <div class="stat-sub">Saved on server</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">${t('statInquiries')}</div>
        <div class="stat-value">${newInquiries.length}</div>
        <div class="stat-sub">${inquiries.length} total messages</div>
      </div>
    </div>

    <div style="margin-bottom: 12px; font-size: 11px; font-weight: 600; letter-spacing: 0.16em; text-transform: uppercase; color: var(--accent-olive-dark);">
      ${t('quickActionsTitle')}
    </div>
    <div class="quick-actions-grid">
      <button type="button" class="quick-action-card" data-jump-add="work">
        <div class="quick-action-kicker">Work Page</div>
        <div class="quick-action-title">${t('qaWorkTitle')}</div>
        <div class="quick-action-desc">${t('qaWorkDesc')}</div>
      </button>
      <button type="button" class="quick-action-card" data-jump-add="home">
        <div class="quick-action-kicker">First Page</div>
        <div class="quick-action-title">${t('qaHomeTitle')}</div>
        <div class="quick-action-desc">${t('qaHomeDesc')}</div>
      </button>
      <button type="button" class="quick-action-card" data-jump-add="about">
        <div class="quick-action-kicker">About Page</div>
        <div class="quick-action-title">${t('qaAboutTitle')}</div>
        <div class="quick-action-desc">${t('qaAboutDesc')}</div>
      </button>
      <button type="button" class="quick-action-card" data-jump-add="contact">
        <div class="quick-action-kicker">Contact Page</div>
        <div class="quick-action-title">${t('qaContactTitle')}</div>
        <div class="quick-action-desc">${t('qaContactDesc')}</div>
      </button>
    </div>

    <div class="editor-split">
      <div class="cms-panel">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
          <h2 style="margin:0;">${t('recentProjects')}</h2>
          <button type="button" class="btn btn-ghost btn-sm" data-nav="library">Manage All &rarr;</button>
        </div>
        <div class="cms-list">
          ${projects
            .slice(0, 4)
            .map(
              (p) => `
            <div class="cms-list-row" style="grid-template-columns: 76px 1fr auto;">
              <img class="cms-list-thumb" style="width:76px; height:54px;" src="${escapeHtml(p.coverImage)}" alt="${escapeHtml(p.title)}" />
              <div>
                <h3 class="cms-list-title" style="font-size:19px;">${escapeHtml(p.title)}</h3>
                <div class="cms-list-meta">${escapeHtml(p.category)} &bull; ${escapeHtml(p.location)}</div>
              </div>
              <button type="button" class="btn btn-outline-dark btn-sm" data-edit-project="${escapeHtml(p.id)}">Edit</button>
            </div>
          `
            )
            .join('')}
        </div>
      </div>

      <div class="cms-panel">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
          <h2 style="margin:0;">${t('recentInquiries')}</h2>
          <button type="button" class="btn btn-ghost btn-sm" data-nav="inquiries">Open Inbox &rarr;</button>
        </div>
        <div class="cms-list">
          ${
            inquiries.length
              ? inquiries
                  .slice(0, 4)
                  .map(
                    (inq) => `
            <div style="padding:12px 14px; background:var(--bg-cream-soft); border:1px solid var(--border-hairline); border-radius:4px;">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:4px;">
                <strong style="font-size:14px;">${escapeHtml(inq.name)}</strong>
                <span class="status-badge is-${escapeHtml(inq.status || 'new')}">${escapeHtml(inq.status || 'new')}</span>
              </div>
              <div style="font-size:12px; color:var(--ink-muted);">${escapeHtml(inq.service)} &bull; ${formatShortDate(inq.createdAt)}</div>
            </div>
          `
                  )
                  .join('')
              : `<p style="margin:0; color:var(--ink-muted); font-size:14px;">No client inquiries yet. Messages sent from Contact page appear here.</p>`
          }
        </div>
      </div>
    </div>
  `;
}

function renderWorkTargetPanel(site) {
  const editing = state.editingProjectId
    ? (site.projects || []).find((p) => p.id === state.editingProjectId)
    : null;
  const previewImg = adminState.draftCover || adminState.draftImages[0] || editing?.coverImage || '';

  return `
    <div class="editor-split">
      <div class="cms-panel">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px;">
          <div>
            <h2>${editing ? 'Edit Work Project' : 'Add Project to Work Page'}</h2>
            <p class="cms-panel-sub">Upload photos and project details — auto-published to the Work gallery.</p>
          </div>
          ${editing ? `<button type="button" class="btn btn-ghost btn-sm" id="cancel-edit-project">Cancel Edit</button>` : ''}
        </div>

        <form id="cms-work-form" class="form-grid">
          <div class="form-field is-full">
            <label>Project Photos * (Multiple photos allowed)</label>
            <div class="dropzone" id="work-dropzone">
              <input type="file" id="work-file-input" accept="image/*" multiple />
              <div class="dropzone-title">Click to choose photos or drag &amp; drop here</div>
              <div class="dropzone-hint">JPG, PNG, WEBP up to 15 MB. Hover preview card on right to test B&amp;W &rarr; Color effect.</div>
            </div>
            <div class="upload-preview-list" id="work-upload-previews"></div>
          </div>

          <div class="form-field">
            <label for="proj-title">Project Title *</label>
            <input class="form-input" id="proj-title" name="title" required value="${escapeHtml(editing?.title || '')}" placeholder="e.g., Cinnamon Gardens Residence" />
          </div>

          <div class="form-field">
            <label for="proj-category">Category *</label>
            <select class="form-select" id="proj-category" name="category">
              ${['Interior Design', 'Furniture', 'Turn key Projects']
                .map((c) => `<option value="${c}"${(editing?.category || 'Interior Design') === c ? ' selected' : ''}>${c}</option>`)
                .join('')}
            </select>
          </div>

          <div class="form-field">
            <label for="proj-location">Location</label>
            <input class="form-input" id="proj-location" name="location" value="${escapeHtml(editing?.location || 'Colombo, Sri Lanka')}" />
          </div>

          <div class="form-field">
            <label for="proj-year">Year</label>
            <input class="form-input" id="proj-year" name="year" value="${escapeHtml(editing?.year || new Date().getFullYear())}" />
          </div>

          <div class="form-field">
            <label for="proj-client">Client / Space Type</label>
            <input class="form-input" id="proj-client" name="client" value="${escapeHtml(editing?.client || 'Private Residence')}" />
          </div>

          <div class="form-field">
            <label for="proj-area">Area / Edition</label>
            <input class="form-input" id="proj-area" name="area" value="${escapeHtml(editing?.area || '')}" placeholder="e.g., 3,500 sq ft" />
          </div>

          <div class="form-field is-full">
            <label for="proj-scope">Scope Tags (comma-separated)</label>
            <input class="form-input" id="proj-scope" name="scope" value="${escapeHtml((editing?.scope || []).join(', '))}" placeholder="Spatial Planning, Custom Furniture, Lighting" />
          </div>

          <div class="form-field is-full">
            <label for="proj-summary">Short Summary</label>
            <input class="form-input" id="proj-summary" name="summary" value="${escapeHtml(editing?.summary || '')}" placeholder="Brief architectural highlight..." />
          </div>

          <div class="form-field is-full">
            <label for="proj-description">Full Project Details</label>
            <textarea class="form-textarea" id="proj-description" name="description">${escapeHtml(editing?.description || '')}</textarea>
          </div>

          <div class="form-field is-full">
            <label class="checkbox-row">
              <input type="checkbox" name="featuredOnHome" ${editing ? (editing.featuredOnHome ? 'checked' : '') : 'checked'} />
              <span>Include in First Page (Home) full-screen background showcase</span>
            </label>
          </div>

          <div class="form-field is-full" style="display:flex; gap:12px; flex-wrap:wrap;">
            <button type="submit" class="btn btn-olive" id="save-project-btn">
              ${editing ? 'Save Project Changes' : 'Publish to Work Page'}
            </button>
            <a href="/work" target="_blank" rel="noopener" class="btn btn-ghost">Open Work Page &nearr;</a>
          </div>
        </form>
      </div>

      <aside class="live-preview-sticky">
        <div class="preview-label">
          <span>${t('livePreview')}</span>
          <span>B&amp;W &rarr; Color</span>
        </div>
        <div class="preview-card-mock">
          <div class="preview-card-mock-img" id="live-work-img-box">
            ${
              previewImg
                ? `<img src="${escapeHtml(previewImg)}" alt="Preview" />`
                : `<span>Upload a photo to preview</span>`
            }
          </div>
          <div style="padding:16px 18px;">
            <div style="font-size:10px; letter-spacing:0.14em; text-transform:uppercase; color:var(--accent-olive-dark); margin-bottom:4px;" id="live-prev-cat">
              ${escapeHtml(editing?.category || 'Interior Design')}
            </div>
            <div style="font-family:var(--font-display); font-size:24px; font-weight:500; line-height:1.15;" id="live-prev-title">
              ${escapeHtml(editing?.title || 'Project Title')}
            </div>
            <div style="font-size:12px; color:var(--ink-muted); margin-top:4px;" id="live-prev-loc">
              ${escapeHtml(editing?.location || 'Colombo, Sri Lanka')} &bull; ${escapeHtml(editing?.year || new Date().getFullYear())}
            </div>
          </div>
        </div>
      </aside>
    </div>
  `;
}

function renderHomeTargetPanel(site) {
  const home = site.home || {};
  const previewHero = adminState.draftImages[0] || home.heroSlides?.[0]?.image || '';

  return `
    <div class="editor-split">
      <div class="cms-panel">
        <h2>First Page (Home) Full-Screen Showcase</h2>
        <p class="cms-panel-sub">Upload full-screen photos and customize the centered studio typography.</p>

        <form id="cms-home-slide-form" class="form-grid" style="margin-bottom:32px; padding-bottom:26px; border-bottom:1px solid var(--border-hairline);">
          <div class="form-field is-full">
            <label>Upload Full-Screen Photo *</label>
            <div class="dropzone" id="home-dropzone">
              <input type="file" id="home-file-input" accept="image/*" />
              <div class="dropzone-title">Drop a wide interior photo here or click to browse</div>
              <div class="dropzone-hint">Landscape (16:9) high-resolution photographs look crisp full-screen.</div>
            </div>
            <div class="upload-preview-list" id="home-upload-previews"></div>
          </div>
          <div class="form-field">
            <label for="hero-slide-caption">Caption (Bottom left)</label>
            <input class="form-input" id="hero-slide-caption" name="caption" placeholder="e.g., Galle Coast Villa — Colombo" />
          </div>
          <div class="form-field">
            <label for="hero-slide-category">Category</label>
            <select class="form-select" id="hero-slide-category" name="category">
              <option value="Interior Design">Interior Design</option>
              <option value="Furniture">Furniture</option>
              <option value="Turn key Projects">Turn key Projects</option>
            </select>
          </div>
          <div class="form-field is-full">
            <button type="submit" class="btn btn-olive">Add to Home Full-Screen</button>
          </div>
        </form>

        <h3 style="margin:0 0 14px; font-family:var(--font-display); font-size:24px;">Centered Hero Headlines</h3>
        <form id="cms-home-text-form" class="form-grid">
          <div class="form-field">
            <label for="home-title">Centered Main Name</label>
            <input class="form-input" id="home-title" name="heroTitle" value="${escapeHtml(home.heroTitle || 'ONE INTERIOR')}" />
          </div>
          <div class="form-field">
            <label for="home-sub">Descriptor</label>
            <input class="form-input" id="home-sub" name="heroSubtitle" value="${escapeHtml(home.heroSubtitle || 'Interior Design Studio')}" />
          </div>
          <div class="form-field">
            <label for="home-pillar">Pillars Line</label>
            <input class="form-input" id="home-pillar" name="heroPillar" value="${escapeHtml(home.heroPillar || 'Design • Build • Create')}" />
          </div>
          <div class="form-field">
            <label for="home-tagline">Tagline</label>
            <input class="form-input" id="home-tagline" name="heroTagline" value="${escapeHtml(home.heroTagline || 'From Concept to Completion.')}" />
          </div>
          <div class="form-field">
            <label for="home-loc">Location</label>
            <input class="form-input" id="home-loc" name="heroLocation" value="${escapeHtml(home.heroLocation || 'Sri Lanka')}" />
          </div>
          <div class="form-field is-full">
            <button type="submit" class="btn btn-outline-dark">Save Home Headlines</button>
          </div>
        </form>
      </div>

      <aside class="live-preview-sticky">
        <div class="preview-label"><span>${t('liveHeroPreview')}</span></div>
        <div class="preview-hero-mock">
          ${previewHero ? `<img src="${escapeHtml(previewHero)}" alt="Hero preview" />` : ''}
          <div class="preview-hero-mock-overlay">
            <div style="font-size:9px; letter-spacing:0.22em; text-transform:uppercase; opacity:0.85;" id="live-hero-sub">
              ${escapeHtml(home.heroSubtitle || 'Interior Design Studio')} &bull; ${escapeHtml(home.heroLocation || 'Sri Lanka')}
            </div>
            <div style="font-family:var(--font-display); font-size:28px; letter-spacing:0.12em; margin:6px 0;" id="live-hero-title">
              ${escapeHtml(home.heroTitle || 'ONE INTERIOR')}
            </div>
            <div style="width:32px; height:2px; background:var(--accent-olive); margin:6px auto;"></div>
            <div style="font-size:10px; letter-spacing:0.18em; text-transform:uppercase;" id="live-hero-pillar">
              ${escapeHtml(home.heroPillar || 'Design • Build • Create')}
            </div>
          </div>
        </div>
      </aside>
    </div>
  `;
}

function renderAboutTargetPanel(site) {
  const about = site.about || {};
  return `
    <div class="cms-panel">
      <h2>About Page — Studio Photos &amp; Company Details</h2>
      <p class="cms-panel-sub">Add studio photography and edit your company narrative and centered footer bio.</p>

      <form id="cms-about-photo-form" class="form-grid" style="margin-bottom:32px; padding-bottom:26px; border-bottom:1px solid var(--border-hairline);">
        <div class="form-field is-full">
          <label>Upload Studio Photo to About Page *</label>
          <div class="dropzone" id="about-dropzone">
            <input type="file" id="about-file-input" accept="image/*" />
            <div class="dropzone-title">Drop studio photo here or click to browse</div>
            <div class="dropzone-hint">Appears automatically on the About page gallery.</div>
          </div>
          <div class="upload-preview-list" id="about-upload-previews"></div>
        </div>
        <div class="form-field is-full">
          <label for="about-img-caption">Photo Caption</label>
          <input class="form-input" id="about-img-caption" name="caption" placeholder="e.g., Material Library & Workshop — Colombo" />
        </div>
        <div class="form-field is-full">
          <button type="submit" class="btn btn-olive">Add Photo to About Page</button>
        </div>
      </form>

      <form id="cms-about-copy-form" class="form-grid">
        <div class="form-field is-full">
          <label for="about-headline">About Headline</label>
          <input class="form-input" id="about-headline" name="headline" value="${escapeHtml(about.headline || '')}" />
        </div>
        <div class="form-field is-full">
          <label for="about-intro">Introduction</label>
          <textarea class="form-textarea" id="about-intro" name="intro" style="min-height:80px;">${escapeHtml(about.intro || '')}</textarea>
        </div>
        <div class="form-field is-full">
          <label for="about-story">Full Studio Story</label>
          <textarea class="form-textarea" id="about-story" name="story">${escapeHtml(about.story || '')}</textarea>
        </div>
        <div class="form-field is-full">
          <label for="about-footer">Bottom Centered Footer About (Shown at bottom middle of Work &amp; About)</label>
          <textarea class="form-textarea" id="about-footer" name="footerAbout" style="min-height:80px;">${escapeHtml(about.footerAbout || '')}</textarea>
        </div>
        <div class="form-field is-full">
          <button type="submit" class="btn btn-outline-dark">Save About Details</button>
        </div>
      </form>
    </div>
  `;
}

function renderContactTargetPanel(site) {
  const c = site.contact || {};
  return `
    <div class="cms-panel">
      <h2>Contact Page Details</h2>
      <p class="cms-panel-sub">Update Sri Lanka studio address, phone, WhatsApp, email, Instagram, and operating hours.</p>
      <form id="cms-contact-form" class="form-grid">
        <div class="form-field">
          <label for="c-name">Studio Name</label>
          <input class="form-input" id="c-name" name="studioName" value="${escapeHtml(c.studioName || 'ONE INTERIOR')}" />
        </div>
        <div class="form-field">
          <label for="c-web">Website</label>
          <input class="form-input" id="c-web" name="website" value="${escapeHtml(c.website || 'oneinterior.lk')}" />
        </div>
        <div class="form-field">
          <label for="c-email">Email</label>
          <input class="form-input" id="c-email" name="email" value="${escapeHtml(c.email || '')}" />
        </div>
        <div class="form-field">
          <label for="c-phone">Telephone</label>
          <input class="form-input" id="c-phone" name="phone" value="${escapeHtml(c.phone || '')}" />
        </div>
        <div class="form-field">
          <label for="c-wa">WhatsApp</label>
          <input class="form-input" id="c-wa" name="whatsapp" value="${escapeHtml(c.whatsapp || '')}" />
        </div>
        <div class="form-field">
          <label for="c-ig">Instagram</label>
          <input class="form-input" id="c-ig" name="instagram" value="${escapeHtml(c.instagram || '')}" />
        </div>
        <div class="form-field">
          <label for="c-address">Studio Address</label>
          <input class="form-input" id="c-address" name="address" value="${escapeHtml(c.address || 'Colombo, Sri Lanka')}" />
        </div>
        <div class="form-field">
          <label for="c-hours">Studio Hours</label>
          <input class="form-input" id="c-hours" name="hours" value="${escapeHtml(c.hours || '')}" />
        </div>
        <div class="form-field is-full">
          <label for="c-note">Intro Note</label>
          <textarea class="form-textarea" id="c-note" name="note" style="min-height:80px;">${escapeHtml(c.note || '')}</textarea>
        </div>
        <div class="form-field is-full">
          <button type="submit" class="btn btn-olive">Save Contact Information</button>
        </div>
      </form>
    </div>
  `;
}

function renderAddSection(site) {
  const targets = [
    { id: 'work', tag: 'Work Page', title: 'Project & Photos', desc: 'B&W -> Color gallery + click details' },
    { id: 'home', tag: 'First Page', title: 'Home Full-Screen', desc: 'Full-screen slides & centered titles' },
    { id: 'about', tag: 'About Page', title: 'Studio & Story', desc: 'Studio photos & company details' },
    { id: 'contact', tag: 'Contact Page', title: 'Contact Details', desc: 'Phone, WhatsApp, email & hours' },
  ];

  let body = '';
  if (adminState.addTarget === 'work') body = renderWorkTargetPanel(site);
  else if (adminState.addTarget === 'home') body = renderHomeTargetPanel(site);
  else if (adminState.addTarget === 'about') body = renderAboutTargetPanel(site);
  else if (adminState.addTarget === 'contact') body = renderContactTargetPanel(site);

  return `
    <div style="margin-bottom:10px; font-size:11px; font-weight:600; letter-spacing:0.16em; text-transform:uppercase; color:var(--accent-olive-dark);">
      ${t('choosePageTitle')}
    </div>
    <div class="target-grid">
      ${targets
        .map(
          (item) => `
        <button type="button" class="target-card${adminState.addTarget === item.id ? ' is-selected' : ''}" data-select-target="${item.id}">
          <span class="target-card-tag">${item.tag}</span>
          <span class="target-card-title">${item.title}</span>
          <span class="target-card-desc">${item.desc}</span>
        </button>
      `
        )
        .join('')}
    </div>
    ${body}
  `;
}

function renderLibrarySection(site) {
  const allProjects = site.projects || [];
  const q = adminState.searchQuery.trim().toLowerCase();
  const filteredProjects = allProjects.filter((p) => {
    const matchCat = adminState.categoryFilter === 'All' || p.category === adminState.categoryFilter;
    const matchSearch =
      !q ||
      p.title.toLowerCase().includes(q) ||
      (p.location || '').toLowerCase().includes(q) ||
      (p.category || '').toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  const slides = site.home?.heroSlides || [];
  const aboutImgs = site.about?.images || [];

  return `
    <div style="display:grid; gap:26px;">
      <div class="cms-panel">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:16px;">
          <div>
            <h2 style="margin:0;">Work Projects (${filteredProjects.length}/${allProjects.length})</h2>
            <p class="cms-panel-sub" style="margin:4px 0 0;">Search, reorder display sequence, duplicate, edit, or toggle Home showcase.</p>
          </div>
          <button type="button" class="btn btn-olive btn-sm" data-jump-add="work">+ New Project</button>
        </div>

        <div class="toolbar-row">
          <div class="search-input-wrap">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path>
            </svg>
            <input type="search" id="library-search" placeholder="Search projects by title or location..." value="${escapeHtml(adminState.searchQuery)}" />
          </div>
          <select class="form-select" id="library-cat-filter" style="width:auto; min-width:180px;">
            ${['All', 'Interior Design', 'Furniture', 'Turn key Projects']
              .map((c) => `<option value="${c}"${adminState.categoryFilter === c ? ' selected' : ''}>${c}</option>`)
              .join('')}
          </select>
        </div>

        <div class="cms-list">
          ${
            filteredProjects.length
              ? filteredProjects
                  .map(
                    (p) => `
            <div class="cms-list-row">
              <img class="cms-list-thumb" src="${escapeHtml(p.coverImage)}" alt="${escapeHtml(p.title)}" />
              <div>
                <h3 class="cms-list-title">${escapeHtml(p.title)}</h3>
                <div class="cms-list-meta">
                  ${escapeHtml(p.category)} &bull; ${escapeHtml(p.location)} &bull; ${escapeHtml(p.year)} &bull; ${(p.gallery || []).length} Photo(s)
                  ${p.featuredOnHome ? ' &bull; <strong style="color:var(--accent-olive-dark);">In Home Showcase</strong>' : ''}
                </div>
              </div>
              <div class="cms-row-actions">
                <button type="button" class="btn btn-ghost btn-sm" data-move-proj="${escapeHtml(p.id)}" data-dir="up" title="Move Up">&uarr;</button>
                <button type="button" class="btn btn-ghost btn-sm" data-move-proj="${escapeHtml(p.id)}" data-dir="down" title="Move Down">&darr;</button>
                <button type="button" class="btn btn-ghost btn-sm" data-toggle-home="${escapeHtml(p.id)}">
                  ${p.featuredOnHome ? 'Hide Home' : 'Show Home'}
                </button>
                <button type="button" class="btn btn-ghost btn-sm" data-dup-proj="${escapeHtml(p.id)}">Duplicate</button>
                <button type="button" class="btn btn-outline-dark btn-sm" data-edit-project="${escapeHtml(p.id)}">Edit</button>
                <button type="button" class="btn btn-danger btn-sm" data-delete-project="${escapeHtml(p.id)}">Delete</button>
              </div>
            </div>
          `
                  )
                  .join('')
              : `<p style="color:var(--ink-muted); margin:0;">No matching projects found.</p>`
          }
        </div>
      </div>

      <div class="cms-panel">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
          <h2 style="margin:0;">Home Full-Screen Slides (${slides.length})</h2>
          <button type="button" class="btn btn-outline-dark btn-sm" data-jump-add="home">+ Add Slide</button>
        </div>
        <div class="cms-list">
          ${slides
            .map(
              (s) => `
            <div class="cms-list-row">
              <img class="cms-list-thumb" src="${escapeHtml(s.image)}" alt="${escapeHtml(s.caption)}" />
              <div>
                <h3 class="cms-list-title">${escapeHtml(s.caption || 'Hero Slide')}</h3>
                <div class="cms-list-meta">${escapeHtml(s.category || 'Showcase')}</div>
              </div>
              <div class="cms-row-actions">
                <button type="button" class="btn btn-ghost btn-sm" data-move-slide="${escapeHtml(s.id)}" data-dir="up">&uarr;</button>
                <button type="button" class="btn btn-ghost btn-sm" data-move-slide="${escapeHtml(s.id)}" data-dir="down">&darr;</button>
                <button type="button" class="btn btn-danger btn-sm" data-delete-slide="${escapeHtml(s.id)}">Remove</button>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>

      <div class="cms-panel">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
          <h2 style="margin:0;">About Page Gallery (${aboutImgs.length})</h2>
          <button type="button" class="btn btn-outline-dark btn-sm" data-jump-add="about">+ Add Studio Photo</button>
        </div>
        <div class="cms-list">
          ${aboutImgs
            .map(
              (img) => `
            <div class="cms-list-row">
              <img class="cms-list-thumb" src="${escapeHtml(img.image)}" alt="${escapeHtml(img.caption)}" />
              <div><h3 class="cms-list-title">${escapeHtml(img.caption || 'Studio Photo')}</h3></div>
              <div class="cms-row-actions">
                <button type="button" class="btn btn-danger btn-sm" data-delete-about-img="${escapeHtml(img.id)}">Remove</button>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    </div>
  `;
}

function renderMediaSection() {
  const files = adminState.mediaList || [];
  return `
    <div class="cms-panel">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:20px;">
        <div>
          <h2 style="margin:0;">Studio Media Library (${files.length})</h2>
          <p class="cms-panel-sub" style="margin:4px 0 0;">All uploaded &amp; studio photographs on disk. Reuse any photo in a project or clean up unused uploads.</p>
        </div>
        <div style="position:relative;">
          <label class="btn btn-olive btn-sm" style="cursor:pointer;">
            + Upload Photos to Library
            <input type="file" id="media-lib-upload" accept="image/*" multiple style="display:none;" />
          </label>
        </div>
      </div>

      <div class="media-grid">
        ${files
          .map((f) => {
            const used = f.usedBy && f.usedBy.length > 0;
            return `
          <article class="media-card">
            <div class="media-card-thumb">
              <img src="${escapeHtml(f.url)}" alt="${escapeHtml(f.filename)}" loading="lazy" />
            </div>
            <div class="media-card-body">
              <div class="media-card-name" title="${escapeHtml(f.filename)}">${escapeHtml(f.filename)}</div>
              <div class="media-card-meta">${formatBytes(f.sizeBytes)} &bull; ${f.isSeed ? 'Studio Seed' : 'Custom Upload'}</div>
              <div>
                ${
                  used
                    ? `<span class="media-tag">${escapeHtml(f.usedBy[0])}${f.usedBy.length > 1 ? ` +${f.usedBy.length - 1}` : ''}</span>`
                    : `<span class="media-tag is-unused">Unused</span>`
                }
              </div>
              <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:auto; padding-top:6px;">
                <button type="button" class="btn btn-ghost btn-sm" data-use-media="${escapeHtml(f.url)}">Use in Project</button>
                ${
                  !f.isSeed && !used
                    ? `<button type="button" class="btn btn-danger btn-sm" data-del-media="${escapeHtml(f.url)}">Delete</button>`
                    : ''
                }
              </div>
            </div>
          </article>
        `;
          })
          .join('')}
      </div>
    </div>
  `;
}

function renderInquiriesSection() {
  const all = state.inquiries || [];
  const filtered =
    adminState.inquiryFilter === 'all'
      ? all
      : all.filter((i) => (i.status || 'new') === adminState.inquiryFilter);

  return `
    <div class="cms-panel">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:20px;">
        <div>
          <h2 style="margin:0;">Client Inquiries (${filtered.length})</h2>
          <p class="cms-panel-sub" style="margin:4px 0 0;">Track incoming project inquiries, mark contacted clients, and keep studio notes.</p>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          ${['all', 'new', 'contacted', 'archived']
            .map(
              (st) => `
            <button type="button" class="filter-pill${adminState.inquiryFilter === st ? ' is-active' : ''}" data-inq-filter="${st}">
              ${st.toUpperCase()}
            </button>
          `
            )
            .join('')}
        </div>
      </div>

      <div class="cms-list">
        ${
          filtered.length
            ? filtered
                .map((inq) => {
                  const status = inq.status || 'new';
                  return `
            <div style="padding:18px 20px; background:var(--bg-cream-soft); border:1px solid var(--border-hairline); border-radius:6px;">
              <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:10px; margin-bottom:8px;">
                <div>
                  <span class="status-badge is-${escapeHtml(status)}" style="margin-right:8px;">${escapeHtml(status)}</span>
                  <strong style="font-family:var(--font-display); font-size:23px;">${escapeHtml(inq.name)}</strong>
                  <span style="font-size:13px; color:var(--accent-olive-dark); margin-left:8px;">${escapeHtml(inq.service)}</span>
                </div>
                <div style="font-size:12px; color:var(--ink-muted);">${formatShortDate(inq.createdAt)}</div>
              </div>

              <div style="font-size:13px; color:var(--ink-soft); margin-bottom:8px;">
                ${inq.phone ? `Tel: <strong>${escapeHtml(inq.phone)}</strong> &nbsp;&bull;&nbsp; ` : ''}
                ${inq.email ? `Email: <strong>${escapeHtml(inq.email)}</strong> &nbsp;&bull;&nbsp; ` : ''}
                ${inq.projectRef ? `Project Ref: <strong>${escapeHtml(inq.projectRef)}</strong>` : ''}
              </div>

              <p style="margin:0 0 14px; font-size:14px; color:var(--ink-black); background:var(--surface-white); padding:12px 14px; border-radius:4px; border:1px solid var(--border-hairline);">
                ${escapeHtml(inq.message)}
              </p>

              <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center;">
                ${status !== 'contacted' ? `<button type="button" class="btn btn-olive btn-sm" data-inq-status="${escapeHtml(inq.id)}" data-status="contacted">Mark Contacted</button>` : ''}
                ${status !== 'archived' ? `<button type="button" class="btn btn-ghost btn-sm" data-inq-status="${escapeHtml(inq.id)}" data-status="archived">Archive</button>` : ''}
                ${status !== 'new' ? `<button type="button" class="btn btn-ghost btn-sm" data-inq-status="${escapeHtml(inq.id)}" data-status="new">Reopen</button>` : ''}
                ${inq.email ? `<a href="mailto:${escapeHtml(inq.email)}" class="btn btn-outline-dark btn-sm">Reply Email</a>` : ''}
                <button type="button" class="btn btn-danger btn-sm" style="margin-left:auto;" data-delete-inquiry="${escapeHtml(inq.id)}">Delete</button>
              </div>
            </div>
          `;
                })
                .join('')
            : `<p style="color:var(--ink-muted); margin:0;">No inquiries in this view.</p>`
        }
      </div>
    </div>
  `;
}

function renderServicesSection(site) {
  const services = site.about?.services || [];
  const process = site.about?.process || [];

  return `
    <div class="cms-panel">
      <h2>Services &amp; Studio Process (About Page)</h2>
      <p class="cms-panel-sub">Edit the 3 core service cards and 4-step studio workflow displayed on the About page.</p>

      <form id="cms-services-form" style="display:grid; gap:26px;">
        <div>
          <h3 style="margin:0 0 12px; font-family:var(--font-display); font-size:24px;">Core Services</h3>
          <div style="display:grid; gap:14px;">
            ${services
              .map(
                (srv, i) => `
              <div style="padding:16px; background:var(--bg-cream-soft); border:1px solid var(--border-hairline); border-radius:6px; display:grid; gap:10px;">
                <div class="form-field">
                  <label>Service ${i + 1} Title</label>
                  <input class="form-input" name="srv_title_${i}" value="${escapeHtml(srv.title)}" required />
                </div>
                <div class="form-field">
                  <label>Description</label>
                  <textarea class="form-textarea" name="srv_desc_${i}" style="min-height:68px;" required>${escapeHtml(srv.description)}</textarea>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        </div>

        <div>
          <h3 style="margin:0 0 12px; font-family:var(--font-display); font-size:24px;">4-Step Studio Process</h3>
          <div class="form-grid">
            ${process
              .map(
                (step, i) => `
              <div style="padding:16px; background:var(--bg-cream-soft); border:1px solid var(--border-hairline); border-radius:6px; display:grid; gap:10px;">
                <div class="form-field">
                  <label>Step ${escapeHtml(step.step || `0${i + 1}`)} Title</label>
                  <input class="form-input" name="proc_title_${i}" value="${escapeHtml(step.title)}" required />
                </div>
                <div class="form-field">
                  <label>Step Description</label>
                  <textarea class="form-textarea" name="proc_desc_${i}" style="min-height:68px;" required>${escapeHtml(step.description)}</textarea>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        </div>

        <div>
          <button type="submit" class="btn btn-olive">Save Services &amp; Process</button>
        </div>
      </form>
    </div>
  `;
}

function renderSettingsSection(site) {
  const pinEnabled = Boolean(site.settings?.adminPinEnabled);
  return `
    <div style="display:grid; gap:24px;">
      <div class="cms-panel">
        <h2>Backup &amp; Restore Website Data</h2>
        <p class="cms-panel-sub">Download a backup of all projects, headlines, services, and inquiries, or restore from a previous backup JSON file.</p>
        <div style="display:flex; flex-wrap:wrap; gap:12px; align-items:center;">
          <button type="button" class="btn btn-olive" id="export-backup-btn">Download Full Backup (.json)</button>
          <label class="btn btn-outline-dark" style="cursor:pointer;">
            Restore From Backup (.json)
            <input type="file" id="restore-backup-input" accept="application/json,.json" style="display:none;" />
          </label>
        </div>
      </div>

      <div class="cms-panel">
        <h2>Studio PIN Security</h2>
        <p class="cms-panel-sub">Protect this admin workspace with a PIN before publishing your website online.</p>
        <form id="cms-settings-form" class="form-grid" style="max-width:520px;">
          <div class="form-field is-full">
            <label class="checkbox-row">
              <input type="checkbox" id="pin-enabled-toggle" name="adminPinEnabled" ${pinEnabled ? 'checked' : ''} />
              <span>Require Studio PIN to open Studio Admin</span>
            </label>
          </div>
          <div class="form-field is-full">
            <label for="studio-new-pin">Studio PIN (4+ characters)</label>
            <input class="form-input" id="studio-new-pin" name="adminPin" type="password" placeholder="Leave blank to keep current PIN (default 1234)" />
          </div>
          <div class="form-field is-full" style="display:flex; gap:10px; flex-wrap:wrap;">
            <button type="submit" class="btn btn-olive">Save Security Settings</button>
            ${pinEnabled ? `<button type="button" class="btn btn-ghost" id="lock-admin-now">Lock Workspace Now</button>` : ''}
          </div>
        </form>
      </div>
    </div>
  `;
}

async function renderAdminApp() {
  const root = document.getElementById('admin-root');
  if (!root) return;

  if (!state.site) state.site = await api.getSite();
  const site = state.site;

  const pinRequired = Boolean(site.settings?.adminPinEnabled) && !state.pinUnlocked;
  if (pinRequired) {
    if (state.studioPin) {
      try {
        const res = await api.verifyPin(state.studioPin);
        if (res.authorized) state.pinUnlocked = true;
        else {
          setStudioPin('');
          return renderPinGate(root);
        }
      } catch {
        setStudioPin('');
        return renderPinGate(root);
      }
    } else {
      return renderPinGate(root);
    }
  }

  // Fetch fresh inquiries & media for dashboard/badges
  try {
    const [inqRes, mediaRes] = await Promise.all([api.getInquiries(), api.getMedia()]);
    state.inquiries = inqRes.inquiries || [];
    adminState.mediaList = mediaRes.files || [];
  } catch {
    state.inquiries = state.inquiries || [];
    adminState.mediaList = adminState.mediaList || [];
  }

  const newInqCount = (state.inquiries || []).filter((i) => (i.status || 'new') === 'new').length;

  const navItems = [
    { id: 'overview', label: t('navOverview'), badge: '' },
    { id: 'add', label: t('navAdd'), badge: '' },
    { id: 'library', label: t('navLibrary'), badge: String((site.projects || []).length) },
    { id: 'media', label: t('navMedia'), badge: String(adminState.mediaList.length) },
    { id: 'inquiries', label: t('navInquiries'), badge: newInqCount ? String(newInqCount) : '' },
    { id: 'services', label: t('navServices'), badge: '' },
    { id: 'settings', label: t('navSettings'), badge: '' },
  ];

  let bodyHtml = '';
  if (adminState.section === 'overview') bodyHtml = renderOverviewSection(site);
  else if (adminState.section === 'add') bodyHtml = renderAddSection(site);
  else if (adminState.section === 'library') bodyHtml = renderLibrarySection(site);
  else if (adminState.section === 'media') bodyHtml = renderMediaSection();
  else if (adminState.section === 'inquiries') bodyHtml = renderInquiriesSection();
  else if (adminState.section === 'services') bodyHtml = renderServicesSection(site);
  else if (adminState.section === 'settings') bodyHtml = renderSettingsSection(site);

  const activeNavObj = navItems.find((n) => n.id === adminState.section) || navItems[0];

  root.innerHTML = `
    <div class="admin-app">
      <aside class="admin-sidebar">
        <div>
          <div class="admin-sidebar-brand">
            <div class="admin-sidebar-title">ONE INTERIOR</div>
            <span class="admin-sidebar-sub">${t('studioAdmin')}</span>
          </div>
          <nav class="admin-nav" aria-label="Studio Admin Sections">
            ${navItems
              .map(
                (item) => `
              <button type="button" class="admin-nav-btn${adminState.section === item.id ? ' is-active' : ''}" data-nav="${item.id}">
                <span class="admin-nav-btn-left">${item.label}</span>
                ${item.badge ? `<span class="admin-nav-badge">${item.badge}</span>` : ''}
              </button>
            `
              )
              .join('')}
          </nav>
        </div>

        <div class="admin-sidebar-footer">
          <div class="admin-live-pill">
            <span>${t('liveOnline')}</span>
            <span class="live-dot" aria-hidden="true"></span>
          </div>
          <div style="font-size:11px; opacity:0.55; text-align:center;">
            oneinterior.lk &bull; Sri Lanka
          </div>
        </div>
      </aside>

      <div class="admin-main">
        <header class="admin-topbar">
          <h1 class="admin-topbar-title">${activeNavObj.label}</h1>
          <div class="admin-topbar-right">
            <div class="lang-switch" role="group" aria-label="Admin Language">
              <button type="button" class="lang-btn${adminState.lang === 'en' ? ' is-active' : ''}" data-lang="en">EN</button>
              <button type="button" class="lang-btn${adminState.lang === 'si' ? ' is-active' : ''}" data-lang="si">සිංහල</button>
            </div>
            <a href="/" target="_blank" rel="noopener" class="btn btn-ghost btn-sm">Home &nearr;</a>
            <a href="/work" target="_blank" rel="noopener" class="btn btn-ghost btn-sm">Work &nearr;</a>
            <a href="/about" target="_blank" rel="noopener" class="btn btn-ghost btn-sm">About &nearr;</a>
            <a href="/contact" target="_blank" rel="noopener" class="btn btn-ghost btn-sm">Contact &nearr;</a>
          </div>
        </header>

        <main class="admin-content">
          ${bodyHtml}
        </main>
      </div>
    </div>
  `;

  // Global navigation & language hooks
  root.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.getAttribute('data-nav');
      if (next !== 'add') {
        state.editingProjectId = null;
        adminState.draftImages = [];
        adminState.draftCover = '';
      }
      adminState.section = next;
      renderAdminApp();
    });
  });

  root.querySelectorAll('[data-jump-add]').forEach((btn) => {
    btn.addEventListener('click', () => {
      adminState.section = 'add';
      adminState.addTarget = btn.getAttribute('data-jump-add');
      state.editingProjectId = null;
      adminState.draftImages = [];
      adminState.draftCover = '';
      renderAdminApp();
    });
  });

  root.querySelectorAll('[data-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      adminState.lang = btn.getAttribute('data-lang');
      localStorage.setItem('one_interior_admin_lang', adminState.lang);
      renderAdminApp();
    });
  });

  root.querySelectorAll('[data-select-target]').forEach((btn) => {
    btn.addEventListener('click', () => {
      adminState.addTarget = btn.getAttribute('data-select-target');
      state.editingProjectId = null;
      adminState.draftImages = [];
      adminState.draftCover = '';
      renderAdminApp();
    });
  });

  root.querySelectorAll('[data-edit-project]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-edit-project');
      const proj = (state.site.projects || []).find((p) => p.id === id);
      state.editingProjectId = id;
      adminState.section = 'add';
      adminState.addTarget = 'work';
      adminState.draftImages = proj ? [...(proj.gallery || [proj.coverImage].filter(Boolean))] : [];
      adminState.draftCover = proj?.coverImage || adminState.draftImages[0] || '';
      renderAdminApp();
    });
  });

  // Work editor bindings + Live Preview
  if (adminState.section === 'add' && adminState.addTarget === 'work') {
    const syncWorkLivePreview = () => {
      const imgBox = document.getElementById('live-work-img-box');
      const cover = adminState.draftCover || adminState.draftImages[0] || '';
      if (imgBox) {
        imgBox.innerHTML = cover
          ? `<img src="${escapeHtml(cover)}" alt="Preview" />`
          : `<span>Upload a photo to preview</span>`;
      }
      renderPreviewStrip(
        'work-upload-previews',
        adminState.draftImages,
        adminState.draftCover,
        (nextImgs, nextCover) => {
          adminState.draftImages = nextImgs;
          adminState.draftCover = nextCover;
          syncWorkLivePreview();
        }
      );
    };
    syncWorkLivePreview();

    wireDropzone({
      zoneId: 'work-dropzone',
      inputId: 'work-file-input',
      multiple: true,
      onUploaded: (urls) => {
        adminState.draftImages = [...adminState.draftImages, ...urls];
        if (!adminState.draftCover) adminState.draftCover = adminState.draftImages[0] || '';
        syncWorkLivePreview();
      },
    });

    const updateCardText = () => {
      const tVal = document.getElementById('proj-title')?.value || 'Project Title';
      const cVal = document.getElementById('proj-category')?.value || 'Interior Design';
      const lVal = document.getElementById('proj-location')?.value || 'Colombo, Sri Lanka';
      const yVal = document.getElementById('proj-year')?.value || '';
      const tEl = document.getElementById('live-prev-title');
      const cEl = document.getElementById('live-prev-cat');
      const lEl = document.getElementById('live-prev-loc');
      if (tEl) tEl.textContent = tVal;
      if (cEl) cEl.textContent = cVal;
      if (lEl) lEl.textContent = `${lVal}${yVal ? ` • ${yVal}` : ''}`;
    };

    ['proj-title', 'proj-category', 'proj-location', 'proj-year'].forEach((id) => {
      document.getElementById(id)?.addEventListener('input', updateCardText);
      document.getElementById(id)?.addEventListener('change', updateCardText);
    });

    document.getElementById('cancel-edit-project')?.addEventListener('click', () => {
      state.editingProjectId = null;
      adminState.draftImages = [];
      adminState.draftCover = '';
      renderAdminApp();
    });

    document.getElementById('cms-work-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!adminState.draftImages.length) {
        showToast('Please upload at least one project photo.', true);
        return;
      }
      const fd = new FormData(e.target);
      const payload = {
        title: fd.get('title'),
        category: fd.get('category'),
        location: fd.get('location'),
        year: fd.get('year'),
        client: fd.get('client'),
        area: fd.get('area'),
        scope: fd.get('scope'),
        summary: fd.get('summary'),
        description: fd.get('description'),
        featuredOnHome: Boolean(fd.get('featuredOnHome')),
        coverImage: adminState.draftCover || adminState.draftImages[0],
        gallery: adminState.draftImages,
      };
      const btn = document.getElementById('save-project-btn');
      btn.disabled = true;
      try {
        const res = state.editingProjectId
          ? await api.updateProject(state.editingProjectId, payload)
          : await api.createProject(payload);
        if (res.site) state.site = res.site;
        const wasEdit = Boolean(state.editingProjectId);
        state.editingProjectId = null;
        adminState.draftImages = [];
        adminState.draftCover = '';
        showToast(wasEdit ? 'Project updated!' : 'Published to Work Page!');
        renderAdminApp();
      } catch (err) {
        showToast(err.message || 'Save failed.', true);
      } finally {
        btn.disabled = false;
      }
    });
  }

  // Home bindings
  if (adminState.section === 'add' && adminState.addTarget === 'home') {
    const syncHomePreview = () => {
      renderPreviewStrip('home-upload-previews', adminState.draftImages, adminState.draftCover, (nextImgs, nextCover) => {
        adminState.draftImages = nextImgs;
        adminState.draftCover = nextCover;
        syncHomePreview();
      });
    };
    syncHomePreview();

    wireDropzone({
      zoneId: 'home-dropzone',
      inputId: 'home-file-input',
      multiple: false,
      onUploaded: (urls) => {
        adminState.draftImages = urls.slice(0, 1);
        adminState.draftCover = adminState.draftImages[0] || '';
        syncHomePreview();
      },
    });

    ['home-title', 'home-sub', 'home-pillar', 'home-loc'].forEach((id) => {
      document.getElementById(id)?.addEventListener('input', () => {
        const titleEl = document.getElementById('live-hero-title');
        const subEl = document.getElementById('live-hero-sub');
        const pilEl = document.getElementById('live-hero-pillar');
        if (titleEl) titleEl.textContent = document.getElementById('home-title')?.value || 'ONE INTERIOR';
        if (subEl)
          subEl.textContent = `${document.getElementById('home-sub')?.value || 'Interior Design Studio'} • ${document.getElementById('home-loc')?.value || 'Sri Lanka'}`;
        if (pilEl) pilEl.textContent = document.getElementById('home-pillar')?.value || '';
      });
    });

    document.getElementById('cms-home-slide-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!adminState.draftImages[0]) {
        showToast('Please upload a full-screen photo first.', true);
        return;
      }
      const fd = new FormData(e.target);
      try {
        const res = await api.addHomeSlide({
          image: adminState.draftImages[0],
          caption: fd.get('caption'),
          category: fd.get('category'),
        });
        if (res.site) state.site = res.site;
        adminState.draftImages = [];
        adminState.draftCover = '';
        showToast('Added slide to Home page!');
        renderAdminApp();
      } catch (err) {
        showToast(err.message || 'Could not add slide.', true);
      }
    });

    document.getElementById('cms-home-text-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      try {
        const res = await api.updateHome(Object.fromEntries(fd.entries()));
        if (res.site) state.site = res.site;
        showToast('Home headlines saved.');
      } catch (err) {
        showToast(err.message || 'Failed to save headlines.', true);
      }
    });
  }

  // About bindings
  if (adminState.section === 'add' && adminState.addTarget === 'about') {
    const syncAboutPreview = () => {
      renderPreviewStrip('about-upload-previews', adminState.draftImages, adminState.draftCover, (nextImgs, nextCover) => {
        adminState.draftImages = nextImgs;
        adminState.draftCover = nextCover;
        syncAboutPreview();
      });
    };
    syncAboutPreview();

    wireDropzone({
      zoneId: 'about-dropzone',
      inputId: 'about-file-input',
      multiple: false,
      onUploaded: (urls) => {
        adminState.draftImages = urls.slice(0, 1);
        adminState.draftCover = adminState.draftImages[0] || '';
        syncAboutPreview();
      },
    });

    document.getElementById('cms-about-photo-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!adminState.draftImages[0]) {
        showToast('Please select a photo first.', true);
        return;
      }
      const fd = new FormData(e.target);
      try {
        const res = await api.addAboutImage({ image: adminState.draftImages[0], caption: fd.get('caption') });
        if (res.site) state.site = res.site;
        adminState.draftImages = [];
        adminState.draftCover = '';
        showToast('Photo added to About page!');
        renderAdminApp();
      } catch (err) {
        showToast(err.message || 'Could not add photo.', true);
      }
    });

    document.getElementById('cms-about-copy-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      try {
        const res = await api.updateAbout(Object.fromEntries(fd.entries()));
        if (res.site) state.site = res.site;
        showToast('About page updated.');
      } catch (err) {
        showToast(err.message || 'Update failed.', true);
      }
    });
  }

  // Contact bindings
  if (adminState.section === 'add' && adminState.addTarget === 'contact') {
    document.getElementById('cms-contact-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      try {
        const res = await api.updateContact(Object.fromEntries(fd.entries()));
        if (res.site) state.site = res.site;
        showToast('Contact information saved!');
      } catch (err) {
        showToast(err.message || 'Update failed.', true);
      }
    });
  }

  // Library search, reorder, duplicate, delete
  if (adminState.section === 'library') {
    const searchInput = document.getElementById('library-search');
    searchInput?.addEventListener('input', (e) => {
      adminState.searchQuery = e.target.value;
      renderAdminApp();
      const nextInput = document.getElementById('library-search');
      if (nextInput) {
        nextInput.focus();
        nextInput.setSelectionRange(nextInput.value.length, nextInput.value.length);
      }
    });

    document.getElementById('library-cat-filter')?.addEventListener('change', (e) => {
      adminState.categoryFilter = e.target.value;
      renderAdminApp();
    });

    root.querySelectorAll('[data-move-proj]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const res = await api.reorderProject(btn.getAttribute('data-move-proj'), btn.getAttribute('data-dir'));
          if (res.site) state.site = res.site;
          renderAdminApp();
        } catch (err) {
          showToast(err.message || 'Reorder failed.', true);
        }
      });
    });

    root.querySelectorAll('[data-dup-proj]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const res = await api.duplicateProject(btn.getAttribute('data-dup-proj'));
          if (res.site) state.site = res.site;
          showToast('Project duplicated.');
          renderAdminApp();
        } catch (err) {
          showToast(err.message || 'Duplicate failed.', true);
        }
      });
    });

    root.querySelectorAll('[data-toggle-home]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-toggle-home');
        const p = (state.site.projects || []).find((x) => x.id === id);
        if (!p) return;
        try {
          const res = await api.updateProject(id, { featuredOnHome: !p.featuredOnHome });
          if (res.site) state.site = res.site;
          showToast(p.featuredOnHome ? 'Removed from Home showcase.' : 'Added to Home showcase.');
          renderAdminApp();
        } catch (err) {
          showToast(err.message || 'Update failed.', true);
        }
      });
    });

    root.querySelectorAll('[data-delete-project]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const res = await api.deleteProject(btn.getAttribute('data-delete-project'));
          if (res.site) state.site = res.site;
          showToast('Project deleted.');
          renderAdminApp();
        } catch (err) {
          showToast(err.message || 'Delete failed.', true);
        }
      });
    });

    root.querySelectorAll('[data-move-slide]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const res = await api.reorderHomeSlide(btn.getAttribute('data-move-slide'), btn.getAttribute('data-dir'));
          if (res.site) state.site = res.site;
          renderAdminApp();
        } catch (err) {
          showToast(err.message || 'Reorder failed.', true);
        }
      });
    });

    root.querySelectorAll('[data-delete-slide]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const res = await api.deleteHomeSlide(btn.getAttribute('data-delete-slide'));
          if (res.site) state.site = res.site;
          showToast('Slide removed.');
          renderAdminApp();
        } catch (err) {
          showToast(err.message || 'Remove failed.', true);
        }
      });
    });

    root.querySelectorAll('[data-delete-about-img]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const res = await api.deleteAboutImage(btn.getAttribute('data-delete-about-img'));
          if (res.site) state.site = res.site;
          showToast('About photo removed.');
          renderAdminApp();
        } catch (err) {
          showToast(err.message || 'Remove failed.', true);
        }
      });
    });
  }

  // Media Library actions
  if (adminState.section === 'media') {
    document.getElementById('media-lib-upload')?.addEventListener('change', async (e) => {
      const files = Array.from(e.target.files || []);
      if (!files.length) return;
      try {
        for (const f of files) await api.uploadImage(f);
        showToast(`Uploaded ${files.length} photo(s) to Media Library.`);
        renderAdminApp();
      } catch (err) {
        showToast(err.message || 'Upload failed.', true);
      }
    });

    root.querySelectorAll('[data-use-media]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const url = btn.getAttribute('data-use-media');
        state.editingProjectId = null;
        adminState.section = 'add';
        adminState.addTarget = 'work';
        adminState.draftImages = [url];
        adminState.draftCover = url;
        renderAdminApp();
      });
    });

    root.querySelectorAll('[data-del-media]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await api.deleteMedia(btn.getAttribute('data-del-media'));
          showToast('Unused image deleted from disk.');
          renderAdminApp();
        } catch (err) {
          showToast(err.message || 'Could not delete file.', true);
        }
      });
    });
  }

  // Inquiries actions
  if (adminState.section === 'inquiries') {
    root.querySelectorAll('[data-inq-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        adminState.inquiryFilter = btn.getAttribute('data-inq-filter');
        renderAdminApp();
      });
    });

    root.querySelectorAll('[data-inq-status]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const res = await api.updateInquiry(btn.getAttribute('data-inq-status'), {
            status: btn.getAttribute('data-status'),
          });
          state.inquiries = res.inquiries || [];
          showToast('Inquiry status updated.');
          renderAdminApp();
        } catch (err) {
          showToast(err.message || 'Status update failed.', true);
        }
      });
    });

    root.querySelectorAll('[data-delete-inquiry]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const res = await api.deleteInquiry(btn.getAttribute('data-delete-inquiry'));
          state.inquiries = res.inquiries || [];
          showToast('Inquiry deleted.');
          renderAdminApp();
        } catch (err) {
          showToast(err.message || 'Delete failed.', true);
        }
      });
    });
  }

  // Services & Process editor
  if (adminState.section === 'services') {
    document.getElementById('cms-services-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const currServices = site.about?.services || [];
      const currProcess = site.about?.process || [];
      const nextServices = currServices.map((s, i) => ({
        ...s,
        title: fd.get(`srv_title_${i}`),
        description: fd.get(`srv_desc_${i}`),
      }));
      const nextProcess = currProcess.map((p, i) => ({
        ...p,
        title: fd.get(`proc_title_${i}`),
        description: fd.get(`proc_desc_${i}`),
      }));
      try {
        const res = await api.updateAbout({ services: nextServices, process: nextProcess });
        if (res.site) state.site = res.site;
        showToast('Services & process saved!');
      } catch (err) {
        showToast(err.message || 'Save failed.', true);
      }
    });
  }

  // Backup & PIN Settings
  if (adminState.section === 'settings') {
    document.getElementById('export-backup-btn')?.addEventListener('click', async () => {
      try {
        const backup = await api.getBackup();
        const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `one-interior-backup-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('Backup downloaded.');
      } catch (err) {
        showToast(err.message || 'Backup export failed.', true);
      }
    });

    document.getElementById('restore-backup-input')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const parsed = JSON.parse(await file.text());
        const res = await api.restoreBackup(parsed);
        if (res.site) state.site = res.site;
        showToast('Website content restored from backup!');
        renderAdminApp();
      } catch (err) {
        showToast(err.message || 'Invalid backup file.', true);
      }
    });

    document.getElementById('lock-admin-now')?.addEventListener('click', () => {
      setStudioPin('');
      state.pinUnlocked = false;
      renderAdminApp();
    });

    document.getElementById('cms-settings-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const enabled = document.getElementById('pin-enabled-toggle')?.checked || false;
      const newPin = document.getElementById('studio-new-pin')?.value.trim() || '';
      try {
        await api.updateSettings({
          adminPinEnabled: enabled,
          ...(newPin ? { adminPin: newPin } : {}),
        });
        if (enabled && newPin) {
          setStudioPin(newPin);
          state.pinUnlocked = true;
        }
        state.site = await api.getSite();
        showToast(enabled ? 'Studio PIN enabled.' : 'Studio PIN disabled.');
        renderAdminApp();
      } catch (err) {
        showToast(err.message || 'Settings update failed.', true);
      }
    });
  }
}

renderAdminApp().catch(() => {
  const root = document.getElementById('admin-root');
  if (root) {
    root.innerHTML = `<div class="page-wrap"><div class="cms-panel"><h2>Unable to connect to ONE INTERIOR server.</h2><p>Make sure <code>node server.js</code> is running.</p></div></div>`;
  }
});
