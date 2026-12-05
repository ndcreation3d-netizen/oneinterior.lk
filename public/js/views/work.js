import { escapeHtml } from '../utils.js';
import { state } from '../state.js';
import { openProjectModal } from '../components/modal.js';
import { renderStudioFooter } from '../components/footer.js';

export function renderWorkView(container, site) {
  const projects = Array.isArray(site.projects) ? site.projects : [];
  const defaultCats = ['Interior Design', 'Furniture', 'Turn key Projects'];
  const dynamicCats = [...new Set(projects.map((p) => p.category).filter(Boolean))];
  const categories = ['All', ...new Set([...defaultCats, ...dynamicCats])];

  const activeFilter = categories.includes(state.workFilter) ? state.workFilter : 'All';
  const filtered =
    activeFilter === 'All' ? projects : projects.filter((p) => p.category === activeFilter);

  container.innerHTML = `
    <div class="page-wrap">
      <div class="work-header">
        <div>
          <span class="eyebrow">Portfolio Archive</span>
          <h1 class="page-title">Our Completed Work</h1>
          <p class="page-lead">
            Interior Design, bespoke Furniture, and complete Turn key Projects across Sri Lanka. Hover over any photograph to reveal its natural palette, and select a project to inspect full details.
          </p>
        </div>
      </div>

      <div class="work-filter-bar" role="tablist" aria-label="Filter projects by discipline">
        ${categories
          .map(
            (cat) => `
          <button
            type="button"
            class="filter-pill${cat === activeFilter ? ' is-active' : ''}"
            data-work-filter="${escapeHtml(cat)}"
          >
            ${escapeHtml(cat)}
          </button>
        `
          )
          .join('')}
        <span class="work-hint">${filtered.length} ${filtered.length === 1 ? 'Project' : 'Projects'} &bull; Hover for color &bull; Click for details</span>
      </div>

      <div class="work-gallery-grid" id="work-gallery-grid">
        ${
          filtered.length
            ? filtered
                .map((project) => {
                  const photoCount = Array.isArray(project.gallery) ? project.gallery.length : 1;
                  return `
            <article
              class="work-card"
              data-project-id="${escapeHtml(project.id)}"
              tabindex="0"
              role="button"
              aria-label="Open details for ${escapeHtml(project.title)}"
            >
              <div class="work-card-media">
                <img src="${escapeHtml(project.coverImage)}" alt="${escapeHtml(project.title)}" loading="lazy" />
                <span class="work-card-badge">${escapeHtml(project.category)}</span>
                ${photoCount > 1 ? `<span class="work-card-count">${photoCount} Photos</span>` : ''}
              </div>
              <div class="work-card-info">
                <div class="work-card-top">
                  <h2 class="work-card-title">${escapeHtml(project.title)}</h2>
                  <span class="work-card-year">${escapeHtml(project.year || '')}</span>
                </div>
                <div class="work-card-location">${escapeHtml(project.location || 'Sri Lanka')}</div>
                <div class="work-card-cta">View Project Details &rarr;</div>
              </div>
            </article>
          `;
                })
                .join('')
            : `
          <div style="grid-column: 1 / -1; padding: 48px; text-align: center; background: var(--surface-white); border: 1px solid var(--border-hairline);">
            <p style="margin: 0 0 14px; color: var(--ink-muted);">No projects found under "${escapeHtml(activeFilter)}".</p>
            <button type="button" class="btn btn-olive btn-sm" id="reset-work-filter">Show All Projects</button>
          </div>
        `
        }
      </div>
    </div>

    ${renderStudioFooter(site)}
  `;

  container.querySelectorAll('[data-work-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.workFilter = btn.getAttribute('data-work-filter') || 'All';
      renderWorkView(container, site);
    });
  });

  const resetBtn = document.getElementById('reset-work-filter');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      state.workFilter = 'All';
      renderWorkView(container, site);
    });
  }

  container.querySelectorAll('[data-project-id]').forEach((card) => {
    const open = () => {
      const id = card.getAttribute('data-project-id');
      const project = projects.find((p) => p.id === id);
      if (project) openProjectModal(project);
    };
    card.addEventListener('click', open);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open();
      }
    });
  });
}
