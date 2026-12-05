import { escapeHtml } from '../utils.js';

export function renderStudioFooter(site) {
  const brand = site?.brand || {};
  const aboutText =
    site?.about?.footerAbout ||
    'ONE INTERIOR is a Sri Lanka-based Interior Design Studio crafting architectural interiors, bespoke furniture, and turnkey projects — from concept to completion.';

  return `
    <footer class="studio-footer">
      <div class="studio-footer-inner">
        <div class="footer-brand-name">${escapeHtml(brand.name || 'ONE INTERIOR')}</div>
        <div class="footer-brand-line">${escapeHtml(brand.pillars || 'Design • Build • Create')}</div>
        <div class="footer-rule" aria-hidden="true"></div>
        <p class="footer-about-text">${escapeHtml(aboutText)}</p>
        <div class="footer-meta">
          <span>${escapeHtml(brand.servicesLine || 'Interior Design | Furniture | Turn key Projects')}</span>
          <span>•</span>
          <span>${escapeHtml(brand.domain || 'oneinterior.lk')}</span>
          <span>•</span>
          <span>${escapeHtml(brand.location || 'Sri Lanka')}</span>
        </div>
      </div>
    </footer>
  `;
}
