// Homepage widgets: How-It-Works terminal tabs + footer accordions.

export function initNewSections() {
  initTabSwitcher();
  initFooterAccordions();
}

/* --- Section 5: Terminal mode-switch tabs --- */
function initTabSwitcher() {
  const tabs = document.querySelectorAll('.term-tab');
  const panels = document.querySelectorAll('.how-works-panel');
  if (!tabs.length || !panels.length) return;

  function activate(tabName) {
    tabs.forEach(t => {
      const on = t.dataset.tab === tabName;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    panels.forEach(p => {
      const on = p.dataset.panel === tabName;
      // Force a reflow so the fade-in animation re-triggers on each switch.
      if (on) {
        p.hidden = false;
        // eslint-disable-next-line no-unused-expressions
        p.offsetHeight;
        p.classList.add('is-active');
      } else {
        p.classList.remove('is-active');
        // Hide after the fade-out transition resolves.
        setTimeout(() => { if (!p.classList.contains('is-active')) p.hidden = true; }, 220);
      }
    });
  }

  tabs.forEach(tab => {
    tab.addEventListener('click', () => activate(tab.dataset.tab));
  });

  // Keyboard arrow navigation between tabs
  const tabList = tab => tab.closest('.term-tabs');
  tabs.forEach((tab, i) => {
    tab.addEventListener('keydown', (e) => {
      const list = tabList(tab);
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

/* --- Section 8: Footer mega-menu accordion (mobile expand/collapse) --- */
function initFooterAccordions() {
  const accordions = document.querySelectorAll('.footer-accordion');
  if (!accordions.length) return;

  accordions.forEach(acc => {
    const head = acc.querySelector('.footer-col-head');
    if (!head) return;
    head.addEventListener('click', () => {
      // Only act as an accordion on mobile width where the chevron is visible.
      if (window.innerWidth > 1024) return;
      const open = acc.classList.toggle('is-open');
      head.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });

  // Reset open state if user crosses the desktop breakpoint so links never
  // stay collapsed on desktop (where accordion is disabled).
  window.addEventListener('resize', () => {
    if (window.innerWidth > 1024) {
      accordions.forEach(acc => {
        acc.classList.remove('is-open');
        const head = acc.querySelector('.footer-col-head');
        if (head) head.setAttribute('aria-expanded', 'false');
      });
    }
  });
}
