// Form-submission + email-routing logic for the /book-a-campaign page
// (src/campaign.js). Single source of truth for the submission endpoint email.
// Submits via FormSubmit.co AJAX, with a mailto fallback when that fails.

// The only campaign inbox used across the site.
export const CAMPAIGN_INBOX = 'viralytics.gg@gmail.com';

// Build a mailto: fallback URL from the submitted form data. Assumes a `name`
// field exists (falls back to 'New Lead'); every visible field is rendered as
// UPPERCASE_KEY: value in the body.
export function triggerMailtoFallback(data, email) {
  const subject = encodeURIComponent(`Viralytics Briefing: ${data.name || 'New Lead'}`);
  const body = encodeURIComponent(
    Object.entries(data)
      .filter(([k]) => !k.startsWith('_')) // skip FormSubmit control fields (_subject, _honey)
      .map(([k, v]) => `${k.toUpperCase()}: ${v}`)
      .join('\n')
  );
  window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
}

// Wire a <form> to submit via FormSubmit.co AJAX, revealing the paired
// success-state element on success. On network failure or a non-OK response it
// opens a pre-filled mailto and tells the visitor to hit send, rather than
// claiming the brief was received.
//
// Contract:
//   - form must contain a submit button with class `modal-submit-btn`
//   - successState toggles visibility via the `.active` class
//   - on success the form is hidden via inline `display:none`
export async function handleFormSubmit(form, successState, endpointEmail) {
  if (!form) return;

  const showSuccess = (viaEmailApp) => {
    form.style.display = 'none';
    if (!successState) return;
    if (viaEmailApp) {
      const heading = successState.querySelector('h3');
      const copy = successState.querySelector('p');
      if (heading) heading.textContent = 'ONE MORE STEP';
      if (copy) {
        copy.textContent = `Your email app should have opened with the brief filled in. Hit send to finish, or email us directly at ${endpointEmail}.`;
      }
    }
    successState.classList.add('active');
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());

    // Bots fill hidden fields; humans never see this one. Pretend success, send nothing.
    if (data._honey) {
      showSuccess(false);
      return;
    }

    const submitBtn = form.querySelector('.modal-submit-btn');
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'DISPATCHING BRIEFING...';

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
        showSuccess(false);
      } else {
        triggerMailtoFallback(data, endpointEmail);
        showSuccess(true);
      }
    } catch (err) {
      console.warn('FormSubmit AJAX network issue, deploying mailto fallback:', err);
      triggerMailtoFallback(data, endpointEmail);
      showSuccess(true);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  });
}
