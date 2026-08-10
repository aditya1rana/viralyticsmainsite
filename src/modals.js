export function initModals() {
  const modalCall = document.getElementById('modal-call');
  const modalCampaign = document.getElementById('modal-campaign');
  
  const closeCall = document.getElementById('close-modal-call');
  const closeCampaign = document.getElementById('close-modal-campaign');
  
  const formCall = document.getElementById('form-book-call');
  const formCampaign = document.getElementById('form-book-campaign');
  
  const successCall = document.getElementById('success-modal-call');
  const successCampaign = document.getElementById('success-modal-campaign');

  const closeSuccessCall = document.getElementById('btn-close-success-call');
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

  // Attach click handlers to all "Book a Call" & "Book a Campaign" elements
  document.querySelectorAll('a, button').forEach(el => {
    const text = (el.textContent || '').trim().toLowerCase();

    if (text.includes('book a call') || el.id === 'btn-hero-call' || el.id === 'btn-final-call') {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        openModal(modalCall);
      });
    }

    if (text.includes('launch a campaign') || text.includes('book a campaign') || el.id === 'btn-hero-camp' || el.id === 'btn-final-camp') {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        openModal(modalCampaign);
      });
    }
  });

  // Close button handlers
  if (closeCall) closeCall.addEventListener('click', () => closeModal(modalCall));
  if (closeCampaign) closeCampaign.addEventListener('click', () => closeModal(modalCampaign));
  if (closeSuccessCall) closeSuccessCall.addEventListener('click', () => closeModal(modalCall));
  if (closeSuccessCamp) closeSuccessCamp.addEventListener('click', () => closeModal(modalCampaign));

  // Overlay click to close
  [modalCall, modalCampaign].forEach(modal => {
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal(modal);
      });
    }
  });

  // Escape key to close
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal(modalCall);
      closeModal(modalCampaign);
    }
  });

  // Form submission handler via FormSubmit API to viralytics@insta-flow.online
  async function handleFormSubmit(form, successState, endpointEmail) {
    if (!form) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const submitBtn = form.querySelector('.modal-submit-btn');
      const originalText = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = 'DISPATCHING BRIEFING...';

      const formData = new FormData(form);
      const data = Object.fromEntries(formData.entries());

      try {
        const response = await fetch(`https://formsubmit.co/ajax/${endpointEmail}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify(data)
        });

        if (response.ok) {
          form.style.display = 'none';
          if (successState) successState.classList.add('active');
        } else {
          // Fallback to mailto if API fails
          triggerMailtoFallback(data, endpointEmail);
          form.style.display = 'none';
          if (successState) successState.classList.add('active');
        }
      } catch (err) {
        console.warn('FormSubmit AJAX network issue, deploying mailto fallback:', err);
        triggerMailtoFallback(data, endpointEmail);
        form.style.display = 'none';
        if (successState) successState.classList.add('active');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
      }
    });
  }

  function triggerMailtoFallback(data, email) {
    const subject = encodeURIComponent(`Viralytics Briefing: ${data.name || 'New Lead'}`);
    const body = encodeURIComponent(Object.entries(data).map(([k, v]) => `${k.toUpperCase()}: ${v}`).join('\n'));
    window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
  }

  // Initialize form submission targeting viralytics@insta-flow.online
  handleFormSubmit(formCall, successCall, 'viralytics@insta-flow.online');
  handleFormSubmit(formCampaign, successCampaign, 'viralytics@insta-flow.online');
}
