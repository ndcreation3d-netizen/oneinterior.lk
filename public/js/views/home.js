import { escapeHtml } from '../utils.js';

let heroTimer = null;

export function cleanupHomeView() {
  if (heroTimer) {
    clearInterval(heroTimer);
    heroTimer = null;
  }
}

export function renderHomeView(container, site) {
  cleanupHomeView();

  const home = site.home || {};
  const brand = site.brand || {};
  const projects = Array.isArray(site.projects) ? site.projects : [];

  // Combine curated hero slides with featured/completed works so completed work plays seamlessly on the first screen
  const heroSlides = Array.isArray(home.heroSlides) ? home.heroSlides : [];
  const featuredWorkSlides = projects
    .filter((p) => p.featuredOnHome)
    .map((p) => ({
      id: `proj-slide-${p.id}`,
      image: p.coverImage,
      caption: `${p.title} — ${p.location}`,
      category: p.category,
    }));

  const combined = [...heroSlides];
  for (const item of featuredWorkSlides) {
    if (!combined.some((s) => s.image === item.image)) {
      combined.push(item);
    }
  }
  const slides = combined.length
    ? combined
    : projects.slice(0, 4).map((p, idx) => ({
        id: `fallback-${idx}`,
        image: p.coverImage,
        caption: `${p.title} — ${p.location}`,
        category: p.category,
      }));

  container.innerHTML = `
    <section class="hero-fullscreen hero-only" id="hero-fullscreen">
      <div class="hero-slides" id="hero-slides">
        ${slides
          .map(
            (slide, idx) => `
          <div class="hero-slide${idx === 0 ? ' is-active' : ''}" data-slide-index="${idx}">
            <img src="${escapeHtml(slide.image)}" alt="${escapeHtml(slide.caption || 'ONE INTERIOR Studio Project')}" />
          </div>
        `
          )
          .join('')}
      </div>
      <div class="hero-scrim" aria-hidden="true"></div>

      <div class="hero-center-content">
        <div class="hero-kicker">
          ${escapeHtml(home.heroSubtitle || brand.descriptor || 'Interior Design Studio')} &bull; ${escapeHtml(home.heroLocation || brand.location || 'Sri Lanka')}
        </div>
        <h1 class="hero-brand-title">${escapeHtml(home.heroTitle || brand.name || 'ONE INTERIOR')}</h1>
        <div class="hero-rule" aria-hidden="true"></div>
        <p class="hero-pillars">${escapeHtml(home.heroPillar || brand.pillars || 'Design • Build • Create')}</p>
        <p class="hero-tagline">${escapeHtml(home.heroTagline || brand.tagline || 'From Concept to Completion.')}</p>
      </div>

      <div class="hero-bottom-bar">
        <div class="hero-caption" id="hero-active-caption">
          ${escapeHtml(slides[0]?.caption || 'ONE INTERIOR — Sri Lanka')}
        </div>
        ${
          slides.length > 1
            ? `
          <div class="hero-dots" role="tablist" aria-label="Completed works showcase">
            ${slides
              .map(
                (_, idx) => `
              <button
                type="button"
                class="hero-dot${idx === 0 ? ' is-active' : ''}"
                data-hero-dot="${idx}"
                aria-label="Show work ${idx + 1}"
              ></button>
            `
              )
              .join('')}
          </div>
        `
            : ''
        }
      </div>
    </section>
  `;

  if (slides.length > 1) {
    let activeIdx = 0;
    const slideEls = container.querySelectorAll('.hero-slide');
    const dotEls = container.querySelectorAll('.hero-dot');
    const captionEl = document.getElementById('hero-active-caption');

    const setSlide = (nextIdx) => {
      activeIdx = nextIdx;
      slideEls.forEach((el, i) => el.classList.toggle('is-active', i === activeIdx));
      dotEls.forEach((el, i) => el.classList.toggle('is-active', i === activeIdx));
      if (captionEl) {
        captionEl.textContent = slides[activeIdx]?.caption || 'ONE INTERIOR — Sri Lanka';
      }
    };

    dotEls.forEach((dot) => {
      dot.addEventListener('click', () => {
        const idx = Number(dot.getAttribute('data-hero-dot')) || 0;
        setSlide(idx);
      });
    });

    heroTimer = setInterval(() => {
      setSlide((activeIdx + 1) % slides.length);
    }, 5500);
  }
}
