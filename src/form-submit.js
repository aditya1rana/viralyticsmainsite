// Shared form-submission + email-routing logic used by both the homepage modals
// (src/modals.js) and the standalone /book-a-campaign page (src/campaign.js).
// Single source of truth for the submission endpoint email.
//
// Behavior is byte-for-byte identical to the inline handlers that previously
// lived in initModals() — extracted unchanged so both surfaces route to the
// same inbox via FormSubmit.co with a mailto fallback.

// The only campaign inbox used across the site.
export const CAMPAIGN_INBOX = 'viralytics@insta-flow.online';

// Build a mailto: fallback URL from the submitted form data. Assumes a `name`
// field exists (falls back to 'New Lead'); every field is rendered as
// UPPERCASE_KEY: value in the body.
export function triggerMailtoFallback(data, email) {
  const subject = encodeURIComponent(`Viralytics Briefing: ${data.name || 'New Lead'}`);
  const body = encodeURIComponent(Object.entries(data).map(([k, v]) => `${k.toUpperCase()}: ${v}`).join('\n'));
  window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
}

// Wire a <form> to submit via FormSubmit.co AJAX, revealing the paired
// success-state element on success. Falls back to mailto on network failure
// or non-OK HTTP, still showing the success UI either way.
//
// Contract (matches the original modal forms):
//   - form must contain a submit button with class `modal-submit-btn`
//   - successState toggles visibility via the `.active` class
//   - on success the form is hidden via inline `display:none`
export async function handleFormSubmit(form, successState, endpointEmail) {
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
