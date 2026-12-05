import { escapeHtml } from '../utils.js';
import { navigateTo } from '../state.js';
import { renderStudioFooter } from '../components/footer.js';

export function renderAboutView(container, site) {
  const brand = site.brand || {};
  const about = site.about || {};
  const images = Array.isArray(about.images) ? about.images : [];
  const services = Array.isArray(about.services) ? about.services : [];
  const process = Array.isArray(about.process) ? about.process : [];

  container.innerHTML = `
    <div class="page-wrap">
      <div class="about-hero-grid">
        <div>
          <span class="eyebrow">${escapeHtml(brand.descriptor || 'Interior Design Studio')} &bull; ${escapeHtml(brand.location || 'Sri Lanka')}</span>
          <h1 class="page-title">${escapeHtml(brand.name || 'ONE INTERIOR')}</h1>
          <p class="page-lead" style="font-size: 19px; color: var(--ink-black); margin-bottom: 18px;">
            ${escapeHtml(about.headline || '')}
          </p>
          <p style="margin: 0; color: var(--ink-soft);">
            ${escapeHtml(about.intro || '')}
          </p>

          <div class="about-story-box">
            <p>${escapeHtml(about.story || '')}</p>
            <p style="font-weight: 600; color: var(--accent-olive-dark); letter-spacing: 0.08em; text-transform: uppercase; font-size: 12px;">
              ${escapeHtml(about.philosophy || 'Design • Build • Create — From Concept to Completion.')}
            </p>
          </div>

          <div style="display: flex; flex-wrap: wrap; gap: 12px; margin-top: 28px;">
            <a href="/work" class="btn btn-olive" data-link="/work">Explore Our Work</a>
            <a href="/contact" class="btn btn-outline-dark" data-link="/contact">Contact Studio</a>
          </div>
        </div>

        <div class="about-gallery-stack">
          ${
            images.length
              ? images
                  .map(
                    (img) => `
            <figure class="about-photo-frame" style="margin: 0;">
              <img src="${escapeHtml(img.image)}" alt="${escapeHtml(img.caption || 'ONE INTERIOR Studio')}" />
              ${img.caption ? `<figcaption class="about-photo-caption">${escapeHtml(img.caption)}</figcaption>` : ''}
            </figure>
          `
                  )
                  .join('')
              : `
            <div class="about-photo-frame">
              <div style="padding: 48px; text-align: center; color: var(--ink-muted);">
                Add studio photographs via Studio Manager &rarr; About Page.
              </div>
            </div>
          `
          }
        </div>
      </div>

      <section class="about-section">
        <span class="eyebrow">What We Do</span>
        <h2 class="section-heading">${escapeHtml(brand.servicesLine || 'Interior Design | Furniture | Turn key Projects')}</h2>
        <div class="services-grid">
          ${services
            .map(
              (srv) => `
            <article class="service-card">
              <h3>${escapeHtml(srv.title)}</h3>
              <p>${escapeHtml(srv.description)}</p>
            </article>
          `
            )
            .join('')}
        </div>
      </section>

      <section class="about-section">
        <span class="eyebrow">How We Work</span>
        <h2 class="section-heading">From Concept to Completion.</h2>
        <div class="process-grid">
          ${process
            .map(
              (step) => `
            <article class="process-card">
              <div class="process-step">${escapeHtml(step.step)}</div>
              <h4>${escapeHtml(step.title)}</h4>
              <p>${escapeHtml(step.description)}</p>
            </article>
          `
            )
            .join('')}
        </div>
      </section>
    </div>

    ${renderStudioFooter(site)}
  `;

  container.querySelectorAll('[data-link]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      navigateTo(link.getAttribute('data-link'));
    });
  });
}
