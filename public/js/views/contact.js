import { escapeHtml, showToast } from '../utils.js';
import { api } from '../api.js';
import { state } from '../state.js';
import { renderStudioFooter } from '../components/footer.js';

export function renderContactView(container, site) {
  const contact = site.contact || {};
  const draftProject = state.inquiryDraftProject || '';

  container.innerHTML = `
    <div class="page-wrap">
      <span class="eyebrow">Get In Touch</span>
      <h1 class="page-title">Contact ONE INTERIOR</h1>
      <p class="page-lead">
        ${escapeHtml(contact.note || 'We welcome residential, commercial, custom furniture, and turnkey commissions across Sri Lanka.')}
      </p>

      <div class="contact-grid">
        <div class="contact-details-card">
          <div style="margin-bottom: 20px;">
            <div style="font-family: var(--font-display); font-size: 32px; font-weight: 500;">
              ${escapeHtml(contact.studioName || 'ONE INTERIOR')}
            </div>
            <div style="font-size: 12px; letter-spacing: 0.16em; text-transform: uppercase; color: var(--accent-olive-dark);">
              ${escapeHtml(contact.descriptor || 'Interior Design Studio')} &bull; ${escapeHtml(contact.country || 'Sri Lanka')}
            </div>
          </div>

          <div class="contact-item">
            <span class="contact-label">Website</span>
            <span class="contact-value">${escapeHtml(contact.website || 'oneinterior.lk')}</span>
          </div>
          <div class="contact-item">
            <span class="contact-label">Location</span>
            <span class="contact-value">${escapeHtml(contact.address || 'Colombo, Sri Lanka')}</span>
          </div>
          <div class="contact-item">
            <span class="contact-label">Email</span>
            <a href="mailto:${escapeHtml(contact.email)}" class="contact-value">${escapeHtml(contact.email || 'hello@oneinterior.lk')}</a>
          </div>
          <div class="contact-item">
            <span class="contact-label">Telephone</span>
            <a href="tel:${escapeHtml(contact.phone)}" class="contact-value">${escapeHtml(contact.phone || '')}</a>
          </div>
          ${
            contact.whatsapp
              ? `
            <div class="contact-item">
              <span class="contact-label">WhatsApp</span>
              <span class="contact-value">${escapeHtml(contact.whatsapp)}</span>
            </div>
          `
              : ''
          }
          ${
            contact.instagram
              ? `
            <div class="contact-item">
              <span class="contact-label">Instagram</span>
              <span class="contact-value">${escapeHtml(contact.instagram)}</span>
            </div>
          `
              : ''
          }
          <div class="contact-item">
            <span class="contact-label">Studio Hours</span>
            <span class="contact-value">${escapeHtml(contact.hours || 'Monday – Saturday, 9:00 AM – 6:00 PM')}</span>
          </div>
        </div>

        <div class="contact-form-card">
          <h2 style="margin: 0 0 6px; font-family: var(--font-display); font-size: 32px; font-weight: 500;">
            Start a Conversation
          </h2>
          <p style="margin: 0 0 24px; color: var(--ink-muted); font-size: 14px;">
            Share a brief overview of your space, furniture piece, or turnkey timeline.
          </p>

          <form id="contact-inquiry-form" class="form-grid">
            <div class="form-field">
              <label for="inq-name">Full Name *</label>
              <input class="form-input" id="inq-name" name="name" required placeholder="Your name" />
            </div>
            <div class="form-field">
              <label for="inq-phone">Phone / WhatsApp *</label>
              <input class="form-input" id="inq-phone" name="phone" required placeholder="+94 77 ..." />
            </div>
            <div class="form-field">
              <label for="inq-email">Email Address</label>
              <input class="form-input" id="inq-email" name="email" type="email" placeholder="you@example.com" />
            </div>
            <div class="form-field">
              <label for="inq-service">Service</label>
              <select class="form-select" id="inq-service" name="service">
                <option value="Interior Design">Interior Design</option>
                <option value="Furniture">Furniture</option>
                <option value="Turn key Projects">Turn key Projects</option>
                <option value="Consultation">General Consultation</option>
              </select>
            </div>
            <div class="form-field is-full">
              <label for="inq-project-ref">Reference Project (Optional)</label>
              <input
                class="form-input"
                id="inq-project-ref"
                name="projectRef"
                value="${escapeHtml(draftProject)}"
                placeholder="e.g., Ward Place Living Pavilion"
              />
            </div>
            <div class="form-field is-full">
              <label for="inq-message">Project Details *</label>
              <textarea
                class="form-textarea"
                id="inq-message"
                name="message"
                required
                placeholder="Tell us about your location in Sri Lanka, approximate floor area, and what you envision..."
              ></textarea>
            </div>
            <div class="form-field is-full" style="margin-top: 4px;">
              <button type="submit" class="btn btn-olive" id="inq-submit-btn">
                Send Studio Inquiry
              </button>
            </div>
          </form>

          <div id="contact-inquiry-success" class="form-status-banner" hidden>
            Thank you for reaching out to ONE INTERIOR. Your inquiry has been received by our studio team.
          </div>
        </div>
      </div>
    </div>

    ${renderStudioFooter(site)}
  `;

  const form = document.getElementById('contact-inquiry-form');
  const submitBtn = document.getElementById('inq-submit-btn');
  const successEl = document.getElementById('contact-inquiry-success');

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const payload = {
        name: fd.get('name'),
        phone: fd.get('phone'),
        email: fd.get('email'),
        service: fd.get('service'),
        projectRef: fd.get('projectRef'),
        message: fd.get('message'),
      };

      if (window.__STATIC_SITE__) {
        const subject = encodeURIComponent(
          `ONE INTERIOR Inquiry — ${payload.service}${payload.projectRef ? ` (${payload.projectRef})` : ''}`
        );
        const body = encodeURIComponent(
          `Name: ${payload.name}\nPhone: ${payload.phone}\nEmail: ${payload.email || '—'}\nService: ${payload.service}\nReference: ${payload.projectRef || '—'}\n\n${payload.message}`
        );
        window.location.href = `mailto:${contact.email || 'hello@oneinterior.lk'}?subject=${subject}&body=${body}`;
        successEl.hidden = false;
        showToast('Opening email client for ONE INTERIOR.');
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending...';
      try {
        await api.submitInquiry(payload);
        state.inquiryDraftProject = '';
        form.reset();
        successEl.hidden = false;
        showToast('Inquiry sent to ONE INTERIOR.');
      } catch (err) {
        showToast(err.message || 'Could not send inquiry.', true);
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Send Studio Inquiry';
      }
    });
  }
}
