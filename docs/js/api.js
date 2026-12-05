import { state } from './state.js';

async function request(url, options = {}) {
  const headers = new Headers(options.headers || {});
  if (state.studioPin) {
    headers.set('X-Studio-Pin', state.studioPin);
  }
  if (options.body && !(options.body instanceof Blob) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, { ...options, headers });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(payload.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return payload;
}

export const api = {
  async getSite() {
    if (window.__STATIC_SITE__) {
      const res = await fetch('./data/site-data.json', { cache: 'no-store' });
      if (!res.ok) throw new Error('Failed to load studio data');
      return res.json();
    }
    return request('/api/site');
  },

  async uploadImage(file) {
    const headers = {
      'Content-Type': file.type || 'application/octet-stream',
      'X-File-Name': encodeURIComponent(file.name || 'photo.jpg'),
    };
    return request('/api/upload', {
      method: 'POST',
      headers,
      body: file,
    });
  },

  verifyPin(pin) {
    return request('/api/auth/verify', {
      method: 'POST',
      body: JSON.stringify({ pin }),
    });
  },

  createProject(project) {
    return request('/api/projects', {
      method: 'POST',
      body: JSON.stringify(project),
    });
  },

  updateProject(id, patch) {
    return request(`/api/projects/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    });
  },

  deleteProject(id) {
    return request(`/api/projects/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  reorderProject(id, direction) {
    return request('/api/projects/reorder', {
      method: 'POST',
      body: JSON.stringify({ id, direction }),
    });
  },

  duplicateProject(id) {
    return request(`/api/projects/${encodeURIComponent(id)}/duplicate`, {
      method: 'POST',
    });
  },

  addHomeSlide(slide) {
    return request('/api/home/slides', {
      method: 'POST',
      body: JSON.stringify(slide),
    });
  },

  reorderHomeSlide(id, direction) {
    return request('/api/home/slides/reorder', {
      method: 'POST',
      body: JSON.stringify({ id, direction }),
    });
  },

  deleteHomeSlide(id) {
    return request(`/api/home/slides/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  updateHome(home) {
    return request('/api/home', {
      method: 'PUT',
      body: JSON.stringify(home),
    });
  },

  addAboutImage(item) {
    return request('/api/about/images', {
      method: 'POST',
      body: JSON.stringify(item),
    });
  },

  deleteAboutImage(id) {
    return request(`/api/about/images/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  updateAbout(about) {
    return request('/api/about', {
      method: 'PUT',
      body: JSON.stringify(about),
    });
  },

  updateContact(contact) {
    return request('/api/contact', {
      method: 'PUT',
      body: JSON.stringify(contact),
    });
  },

  submitInquiry(inquiry) {
    return request('/api/inquiries', {
      method: 'POST',
      body: JSON.stringify(inquiry),
    });
  },

  getInquiries() {
    return request('/api/inquiries');
  },

  updateInquiry(id, patch) {
    return request(`/api/inquiries/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  },

  deleteInquiry(id) {
    return request(`/api/inquiries/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  getMedia() {
    return request('/api/media');
  },

  deleteMedia(url) {
    return request('/api/media', {
      method: 'DELETE',
      body: JSON.stringify({ url }),
    });
  },

  getBackup() {
    return request('/api/backup');
  },

  restoreBackup(backupObj) {
    return request('/api/backup/restore', {
      method: 'POST',
      body: JSON.stringify(backupObj),
    });
  },

  updateSettings(settings) {
    return request('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
  },
};
