import './style.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { init3DScene } from './scene3d.js';
import { initStockTicker } from './ticker.js';
import { initModals } from './modals.js';
import { initNewSections } from './newsections.js';

gsap.registerPlugin(ScrollTrigger);

// Initialize child modules
init3DScene();
initStockTicker();
initModals();
initNewSections();

import { initCursor, initMagneticButtons } from './cursor.js';
import { initMobileNav } from './nav.js';

// Initialize cursor, magnetic buttons, & mobile nav
initCursor();
initMagneticButtons();
initMobileNav();


// --- 3. THE METHOD GRID ---
// Clean grid layout managed via responsive CSS grid in style.css

// --- 4. 3D CARD TILT ON HOVER (Conveyor steps & why us panels) ---
const tiltCards = document.querySelectorAll('.method-card, .why-card');

tiltCards.forEach(card => {
  card.addEventListener('mousemove', (e) => {
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const deltaX = x - centerX;
    const deltaY = y - centerY;

    const tiltX = -(deltaY / centerY) * 8; // Max 8 degree tilt
    const tiltY = (deltaX / centerX) * 8;

    card.style.transform = `rotateX(${tiltX}deg) rotateY(${tiltY}deg) scale(1.02)`;
  });

  card.addEventListener('mouseleave', () => {
    card.style.transform = 'rotateX(0deg) rotateY(0deg) scale(1)';
  });
});

// --- 5. SCROLL-TRIGGERED Depth entry (Z-Axis Panel tilt) ---
const entryCards = document.querySelectorAll('.why-card');

entryCards.forEach((card, index) => {
  if (window.innerWidth >= 768) {
    gsap.fromTo(card, {
      z: -200,
      rotationY: index % 2 === 0 ? -12 : 12,
      opacity: 0
    }, {
      z: 0,
      rotationY: 0,
      opacity: 1,
      ease: 'power1.out',
      scrollTrigger: {
        trigger: card,
        start: 'top bottom-=100px',
        end: 'top center+=100px',
        scrub: true,
      }
    });
  }
});

// --- 6. LED STATUS BOARD REVEAL ---
const ledStats = document.querySelectorAll('.led-value');

ledStats.forEach(stat => {
  gsap.fromTo(stat, {
    opacity: 0.2,
    scale: 0.95
  }, {
    opacity: 1,
    scale: 1,
    duration: 1.2,
    ease: 'power2.out',
    scrollTrigger: {
      trigger: '#proof',
      start: 'top bottom-=150px',
      toggleActions: 'play none none none'
    }
  });
});
