import './style.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { initStockTicker } from './ticker.js';
import { initNewSections } from './newsections.js';
import { initCursor, initMagneticButtons, wantsFancyPointer } from './cursor.js';
import { initMobileNav } from './nav.js';

gsap.registerPlugin(ScrollTrigger);

initStockTicker();
initNewSections();
initCursor();
initMagneticButtons();
initMobileNav();

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// --- 3D card tilt on hover (desktop mouse only) ---
if (wantsFancyPointer()) {
  document.querySelectorAll('.why-card').forEach(card => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const tiltX = -((e.clientY - rect.top - centerY) / centerY) * 8; // max 8deg
      const tiltY = ((e.clientX - rect.left - centerX) / centerX) * 8;
      card.style.transform = `rotateX(${tiltX}deg) rotateY(${tiltY}deg) scale(1.02)`;
    });

    card.addEventListener('mouseleave', () => {
      card.style.transform = 'rotateX(0deg) rotateY(0deg) scale(1)';
    });
  });
}

if (!reduceMotion) {
  // --- Scroll-triggered depth entry for the "Reality Check" panels ---
  if (window.innerWidth >= 768) {
    document.querySelectorAll('.why-card').forEach((card, index) => {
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
    });
  }

  // --- Proof bar numbers flicker on like an LED board ---
  gsap.from('.proof-stat', {
    opacity: 0,
    y: 16,
    duration: 0.6,
    stagger: 0.12,
    ease: 'power2.out',
    scrollTrigger: { trigger: '#proof', start: 'top bottom-=60px' }
  });
}
