import './style.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { init3DScene } from './scene3d.js';
import { initStockTicker } from './ticker.js';
import { initModals } from './modals.js';

gsap.registerPlugin(ScrollTrigger);

// Initialize child modules
init3DScene();
initStockTicker();
initModals();

// --- 1. CUSTOM CURSOR & CANVAS TRAIL ---
const cursor = document.getElementById('custom-cursor');
const cursorDot = document.getElementById('custom-cursor-dot');
const canvas = document.getElementById('cursor-canvas');
const ctx = canvas.getContext('2d');

let mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
let particles = [];

// Set canvas bounds
function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Track mouse position
window.addEventListener('mousemove', (e) => {
  mouse.targetX = e.clientX;
  mouse.targetY = e.clientY;

  // Add trailing smoke/grain particles
  if (window.innerWidth >= 1024) {
    for (let i = 0; i < 3; i++) {
      particles.push({
        x: e.clientX,
        y: e.clientY,
        vx: (Math.random() - 0.5) * 3,
        vy: (Math.random() - 0.5) * 3 - 0.5, // Drift slightly upwards
        size: Math.random() * 4 + 1.5,
        alpha: 1.0,
        decay: 0.02 + Math.random() * 0.02,
        color: Math.random() > 0.6 ? 'rgba(143, 7, 7, 0.7)' : 'rgba(212, 106, 19, 0.7)' // red or amber
      });
    }
  }
});

// Cursor animation tick
function updateCursor() {
  // Smoothly interpolate cursor position (lerp)
  mouse.x += (mouse.targetX - mouse.x) * 0.15;
  mouse.y += (mouse.targetY - mouse.y) * 0.15;

  if (cursor && cursorDot) {
    cursor.style.left = `${mouse.x}px`;
    cursor.style.top = `${mouse.y}px`;
    
    // Dot follows faster
    cursorDot.style.left = `${mouse.targetX}px`;
    cursorDot.style.top = `${mouse.targetY}px`;
  }

  // Draw particle trail
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.alpha -= p.decay;

    if (p.alpha <= 0) {
      particles.splice(i, 1);
      continue;
    }

    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  requestAnimationFrame(updateCursor);
}
updateCursor();

// --- 2. MAGNETIC BUTTONS (Leaning 3D hover & physical response) ---
const magneticBtns = document.querySelectorAll('.btn-magnet');

magneticBtns.forEach(btn => {
  btn.addEventListener('mousemove', (e) => {
    const rect = btn.getBoundingClientRect();
    const btnCenterX = rect.left + rect.width / 2;
    const btnCenterY = rect.top + rect.height / 2;

    const dx = e.clientX - btnCenterX;
    const dy = e.clientY - btnCenterY;

    // Magnetic cursor pull
    cursor.classList.add('magnetized');

    // Shift button physically on X and Y
    gsap.to(btn, {
      x: dx * 0.25,
      y: dy * 0.25,
      duration: 0.2,
      ease: 'power1.out'
    });

    // Alter 3D bevel border-shadow offset dynamically based on cursor direction
    const shadowX = 4 - dx * 0.1;
    const shadowY = 4 - dy * 0.1;
    btn.style.boxShadow = `${shadowX}px ${shadowY}px 0px #000, 0px 0px 20px var(--btn-glow-color)`;
  });

  btn.addEventListener('mouseleave', () => {
    cursor.classList.remove('magnetized');

    // Reset button position
    gsap.to(btn, {
      x: 0,
      y: 0,
      duration: 0.4,
      ease: 'elastic.out(1, 0.4)'
    });
    
    // Reset button shadow
    btn.style.boxShadow = '4px 4px 0px #000';
  });
});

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
