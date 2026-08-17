import { handleFormSubmit, CAMPAIGN_INBOX } from './form-submit.js';

export function initModals() {
  const modalCampaign = document.getElementById('modal-campaign');
  const closeCampaign = document.getElementById('close-modal-campaign');
  const formCampaign = document.getElementById('form-book-campaign');
  const successCampaign = document.getElementById('success-modal-campaign');
  const closeSuccessCamp = document.getElementById('btn-close-success-camp');

  function openModal(modal) {
    if (!modal) return;
    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden'; // Prevent background scrolling
  }

  function closeModal(modal) {
    if (!modal) return;
    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    
    // Reset forms and success states after animation completes
    setTimeout(() => {
      const form = modal.querySelector('form');
      const success = modal.querySelector('.modal-success-state');
      if (form) {
        form.reset();
        form.style.display = 'flex';
      }
      if (success) {
        success.classList.remove('active');
      }
    }, 400);
  }

  // Attach click handlers to "Book a Campaign" elements
  document.querySelectorAll('a, button').forEach(el => {
    const text = (el.textContent || '').trim().toLowerCase();

    if (
      !el.classList.contains('nav-to-campaign') &&
      (text.includes('launch a campaign') || text.includes('book a campaign') || el.id === 'btn-hero-camp' || el.id === 'btn-final-camp')
    ) {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        openModal(modalCampaign);
      });
    }
  });

  // Close button handlers
  if (closeCampaign) closeCampaign.addEventListener('click', () => closeModal(modalCampaign));
  if (closeSuccessCamp) closeSuccessCamp.addEventListener('click', () => closeModal(modalCampaign));

  // Overlay click to close
  [modalCampaign].forEach(modal => {
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal(modal);
      });
    }
  });

  // Escape key to close
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal(modalCampaign);
    }
  });

  // Form submission is now wired via the shared handler in form-submit.js
  // (same logic, single source of truth for the inbox email + mailto fallback).

  // Initialize form submission targeting viralytics@insta-flow.online
  handleFormSubmit(formCampaign, successCampaign, CAMPAIGN_INBOX);
}
