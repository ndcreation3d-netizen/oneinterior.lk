import { api } from './api.js';
import { state, registerRouterHooks } from './state.js';
import { initModalListeners } from './components/modal.js';
import { renderHomeView, cleanupHomeView } from './views/home.js';
import { renderWorkView } from './views/work.js';
import { renderAboutView } from './views/about.js';
import { renderContactView } from './views/contact.js';

const ROUTES = {
  '/': { title: 'ONE INTERIOR — Interior Design Studio | Sri Lanka', render: renderHomeView },
  '/work': { title: 'Work — ONE INTERIOR | Sri Lanka', render: renderWorkView },
  '/about': { title: 'About — ONE INTERIOR | Interior Design Studio', render: renderAboutView },
  '/contact': { title: 'Contact — ONE INTERIOR | oneinterior.lk', render: renderContactView },
};

function normalizePath(pathname) {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return ROUTES[clean] ? clean : '/';
}

function updateRailAppearance() {
  const isHome = state.currentPath === '/';
  document.body.classList.toggle('route-home', isHome);
  document.body.classList.toggle('hero-overlay-rail', isHome);
}

function updateActiveNavLinks() {
  document.querySelectorAll('[data-link]').forEach((el) => {
    const target = el.getAttribute('data-link');
    el.classList.toggle('is-active', target === state.currentPath);
  });
}

function setMobileMenuOpen(open) {
  const drawer = document.getElementById('mobile-drawer');
  const toggle = document.getElementById('mobile-menu-toggle');
  if (!drawer || !toggle) return;
  drawer.classList.toggle('is-open', open);
  drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
  toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
}

function renderCurrentRoute() {
  const root = document.getElementById('app-root');
  if (!root || !state.site) return;

  cleanupHomeView();
  const routeDef = ROUTES[state.currentPath] || ROUTES['/'];
  document.title = routeDef.title;
  updateActiveNavLinks();
  updateRailAppearance();

  routeDef.render(root, state.site);
}

function getInitialRoute() {
  if (window.__STATIC_SITE__) {
    const fromHash = window.location.hash.replace(/^#/, '');
    return normalizePath(fromHash || '/');
  }
  return normalizePath(window.location.pathname);
}

function go(path, push = true) {
  const normalized = normalizePath(path);
  state.currentPath = normalized;
  if (push) {
    if (window.__STATIC_SITE__) {
      window.location.hash = normalized === '/' ? '' : normalized;
    } else if (window.location.pathname !== normalized) {
      window.history.pushState({}, '', normalized);
    }
  }
  setMobileMenuOpen(false);
  window.scrollTo({ top: 0, behavior: 'instant' });
  renderCurrentRoute();
}

async function boot() {
  initModalListeners();

  registerRouterHooks({
    onNavigate: (path) => go(path, true),
    onRerender: () => renderCurrentRoute(),
  });

  document.querySelectorAll('.side-rail [data-link], .mobile-header [data-link], .mobile-drawer [data-link]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      go(el.getAttribute('data-link'), true);
    });
  });

  document.getElementById('mobile-menu-toggle')?.addEventListener('click', () => {
    const drawer = document.getElementById('mobile-drawer');
    setMobileMenuOpen(!drawer?.classList.contains('is-open'));
  });

  window.addEventListener('popstate', () => {
    go(getInitialRoute(), false);
  });

  if (window.__STATIC_SITE__) {
    window.addEventListener('hashchange', () => {
      go(getInitialRoute(), false);
    });
  }

  const root = document.getElementById('app-root');
  try {
    state.site = await api.getSite();
    state.currentPath = getInitialRoute();
    renderCurrentRoute();
  } catch {
    if (root) {
      root.innerHTML = `
        <div class="page-wrap">
          <h1 class="page-title">Unable to Load Studio</h1>
          <p class="page-lead">Please make sure the ONE INTERIOR server is running.</p>
          <button type="button" class="btn btn-olive" style="margin-top:20px;" id="retry-boot">Retry</button>
        </div>
      `;
      document.getElementById('retry-boot')?.addEventListener('click', () => window.location.reload());
    }
  }
}

boot();
