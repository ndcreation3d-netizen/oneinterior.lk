import { escapeHtml } from '../utils.js';
import { state, navigateTo } from '../state.js';

let activeProject = null;
let activeImageIndex = 0;

function renderModalBody() {
  const content = document.getElementById('project-modal-content');
  if (!content || !activeProject) return;

  const images =
    Array.isArray(activeProject.gallery) && activeProject.gallery.length
      ? activeProject.gallery
      : [activeProject.coverImage].filter(Boolean);

  const currentSrc = images[activeImageIndex] || images[0] || '';
  const scopeTags = Array.isArray(activeProject.scope) ? activeProject.scope : [];

  content.innerHTML = `
    <div class="project-detail-grid">
      <div>
        <div class="project-main-photo">
          <img src="${escapeHtml(currentSrc)}" alt="${escapeHtml(activeProject.title)}" id="modal-main-img" />
        </div>
        ${
          images.length > 1
            ? `
          <div class="project-thumbs" role="list" aria-label="Project gallery thumbnails">
            ${images
              .map(
                (src, idx) => `
              <button
                type="button"
                class="project-thumb${idx === activeImageIndex ? ' is-active' : ''}"
                data-thumb-index="${idx}"
                aria-label="View photo ${idx + 1} of ${images.length}"
              >
                <img src="${escapeHtml(src)}" alt="" />
              </button>
            `
              )
              .join('')}
          </div>
        `
            : ''
        }
      </div>

      <div>
        <span class="eyebrow">${escapeHtml(activeProject.category || 'Interior Design')}</span>
        <h2 class="page-title" id="modal-project-title" style="font-size: 38px; margin-bottom: 12px;">
          ${escapeHtml(activeProject.title)}
        </h2>
        <p style="margin: 0; color: var(--ink-soft); line-height: 1.75;">
          ${escapeHtml(activeProject.description || activeProject.summary || '')}
        </p>

        <div class="project-detail-meta">
          <div>
            <span class="meta-cell-label">Location</span>
            <span class="meta-cell-value">${escapeHtml(activeProject.location || 'Sri Lanka')}</span>
          </div>
          <div>
            <span class="meta-cell-label">Year</span>
            <span class="meta-cell-value">${escapeHtml(activeProject.year || '—')}</span>
          </div>
          <div>
            <span class="meta-cell-label">Client / Type</span>
            <span class="meta-cell-value">${escapeHtml(activeProject.client || 'Private Commission')}</span>
          </div>
          <div>
            <span class="meta-cell-label">Area / Edition</span>
            <span class="meta-cell-value">${escapeHtml(activeProject.area || 'Bespoke')}</span>
          </div>
        </div>

        ${
          scopeTags.length
            ? `
          <div>
            <span class="meta-cell-label" style="margin-bottom: 8px;">Scope of Work</span>
            <div class="scope-tags">
              ${scopeTags.map((tag) => `<span class="scope-tag">${escapeHtml(tag)}</span>`).join('')}
            </div>
          </div>
        `
            : ''
        }

        <div style="display: flex; flex-wrap: wrap; gap: 12px; margin-top: 20px;">
          <button type="button" class="btn btn-olive" id="modal-inquire-btn">
            Inquire About This Project
          </button>
          <button type="button" class="btn btn-ghost" id="modal-secondary-close">
            Back to Gallery
          </button>
        </div>
      </div>
    </div>
  `;

  content.querySelectorAll('[data-thumb-index]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeImageIndex = Number(btn.getAttribute('data-thumb-index')) || 0;
      renderModalBody();
    });
  });

  const inquireBtn = document.getElementById('modal-inquire-btn');
  if (inquireBtn) {
    inquireBtn.addEventListener('click', () => {
      state.inquiryDraftProject = activeProject.title;
      closeProjectModal();
      navigateTo('/contact');
    });
  }

  const closeBtn2 = document.getElementById('modal-secondary-close');
  if (closeBtn2) {
    closeBtn2.addEventListener('click', closeProjectModal);
  }
}

export function openProjectModal(project, initialImageUrl = '') {
  const modal = document.getElementById('project-modal');
  if (!modal || !project) return;
  activeProject = project;
  const gallery = Array.isArray(project.gallery) ? project.gallery : [];
  const idx = initialImageUrl ? gallery.indexOf(initialImageUrl) : 0;
  activeImageIndex = idx >= 0 ? idx : 0;
  renderModalBody();
  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

export function closeProjectModal() {
  const modal = document.getElementById('project-modal');
  if (!modal) return;
  modal.classList.remove('is-open');
  modal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  activeProject = null;
}

export function initModalListeners() {
  const modal = document.getElementById('project-modal');
  const closeBtn = document.getElementById('project-modal-close');
  if (closeBtn) {
    closeBtn.addEventListener('click', closeProjectModal);
  }
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeProjectModal();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (!activeProject) return;
    if (e.key === 'Escape') {
      closeProjectModal();
    } else if (e.key === 'ArrowRight' && activeProject.gallery?.length > 1) {
      activeImageIndex = (activeImageIndex + 1) % activeProject.gallery.length;
      renderModalBody();
    } else if (e.key === 'ArrowLeft' && activeProject.gallery?.length > 1) {
      activeImageIndex =
        (activeImageIndex - 1 + activeProject.gallery.length) % activeProject.gallery.length;
      renderModalBody();
    }
  });
}
