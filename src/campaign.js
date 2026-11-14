// Standalone /book-a-campaign page init.
// Intentionally lean: no GSAP, no 3D, no ticker, no custom-cursor canvas trail —
// those are homepage-only. The dossier theme carries over via the shared
// style.css import. This module wires two things:
//   1. the inquiry-type terminal tabs (General / Quote / Partnership)
//   2. the campaign form, via the SAME shared submit handler the homepage
//      modal uses (src/form-submit.js) — single email routing, single source.

import './style.css';
import { handleFormSubmit, CAMPAIGN_INBOX } from './form-submit.js';
import { initCursor, initMagneticButtons } from './cursor.js';
import { initMobileNav } from './nav.js';

initCursor();
initMagneticButtons();
initMobileNav();
initInquiryTabs();
wireCampaignForm();

/* --- Inquiry-type terminal tabs -------------------------------------------
 * Maps tab data-inquiry to panel data-panel.
 * Each panel contains its own form and success state container.
 */
function initInquiryTabs() {
  const tabs = document.querySelectorAll('.campaign-tabs .term-tab');
  const panels = document.querySelectorAll('.campaign-inquiry-panel');
  if (!tabs.length || !panels.length) return;

  function activate(name) {
    tabs.forEach(t => {
      const on = t.dataset.inquiry === name;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });

    // Show the panel that matches the tab's data-inquiry
    panels.forEach(p => {
      const on = p.dataset.panel === name;
      if (on) {
        p.hidden = false;
        // Force a reflow so the fade-in animation re-triggers on each switch.
        // eslint-disable-next-line no-unused-expressions
        p.offsetHeight;
        p.classList.add('is-active');
      } else {
        p.classList.remove('is-active');
        setTimeout(() => { if (!p.classList.contains('is-active')) p.hidden = true; }, 220);
      }
    });
  }

  tabs.forEach(tab => {
    tab.addEventListener('click', () => activate(tab.dataset.inquiry));
  });

  // Keyboard arrow navigation between tabs
  tabs.forEach((tab, i) => {
    tab.addEventListener('keydown', (e) => {
      const list = tab.closest('.campaign-tabs');
      if (!list) return;
      const siblings = Array.from(list.querySelectorAll('.term-tab'));
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        siblings[(i + 1) % siblings.length].focus();
        siblings[(i + 1) % siblings.length].click();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        siblings[(i - 1 + siblings.length) % siblings.length].focus();
        siblings[(i - 1 + siblings.length) % siblings.length].click();
      }
    });
  });
}

/* --- Wire the campaign forms to the shared submit handler ----------------- */
function wireCampaignForm() {
  const forms = [
    { formId: 'form-general-page', successId: 'success-general-page' },
    { formId: 'form-campaign-page', successId: 'success-campaign-page' },
    { formId: 'form-partnership-page', successId: 'success-partnership-page' }
  ];

  forms.forEach(({ formId, successId }) => {
    const form = document.getElementById(formId);
    const success = document.getElementById(successId);
    if (form && success) {
      handleFormSubmit(form, success, CAMPAIGN_INBOX);
    }
  });
}
