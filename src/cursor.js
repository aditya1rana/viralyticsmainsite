import { gsap } from 'gsap';

// The custom cursor + particle trail only makes sense on a desktop with a real
// mouse. On touch devices, narrow screens, or when the visitor asked for reduced
// motion we leave the native cursor alone and never start the animation loop.
export function wantsFancyPointer() {
  return window.matchMedia('(pointer: fine) and (min-width: 1025px)').matches &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function initCursor() {
  const cursor = document.getElementById('custom-cursor');
  const cursorDot = document.getElementById('custom-cursor-dot');
  const canvas = document.getElementById('cursor-canvas');
  if (!cursor || !cursorDot || !canvas) return;
  if (!wantsFancyPointer()) {
    cursor.style.display = 'none';
    cursorDot.style.display = 'none';
    canvas.style.display = 'none';
    return;
  }
  document.documentElement.classList.add('has-custom-cursor');
  const ctx = canvas.getContext('2d');
  let rafId = null;
  
  let mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
  let particles = [];
  
  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();
  
  window.addEventListener('mousemove', (e) => {
    mouse.targetX = e.clientX;
    mouse.targetY = e.clientY;
    if (rafId === null) rafId = requestAnimationFrame(updateCursor);
  
    if (window.innerWidth >= 1024) {
      for (let i = 0; i < 3; i++) {
        particles.push({
          x: e.clientX,
          y: e.clientY,
          vx: (Math.random() - 0.5) * 3,
          vy: (Math.random() - 0.5) * 3 - 0.5,
          size: Math.random() * 4 + 1.5,
          alpha: 1.0,
          decay: 0.02 + Math.random() * 0.02,
          color: Math.random() > 0.6 ? 'rgba(143, 7, 7, 0.7)' : 'rgba(212, 106, 19, 0.7)'
        });
      }
    }
  });
  
  function updateCursor() {
    mouse.x += (mouse.targetX - mouse.x) * 0.15;
    mouse.y += (mouse.targetY - mouse.y) * 0.15;
  
    if (cursor && cursorDot) {
      cursor.style.left = `${mouse.x}px`;
      cursor.style.top = `${mouse.y}px`;
      cursorDot.style.left = `${mouse.targetX}px`;
      cursorDot.style.top = `${mouse.targetY}px`;
    }
  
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
  
    // Go idle once the ring has caught up and the trail has faded, so the page
    // isn't repainting a full-screen canvas 60 times a second for nothing.
    const settled = Math.abs(mouse.targetX - mouse.x) < 0.5 && Math.abs(mouse.targetY - mouse.y) < 0.5;
    if (settled && particles.length === 0) {
      rafId = null;
      return;
    }
    rafId = requestAnimationFrame(updateCursor);
  }
}

export function initMagneticButtons() {
  if (!wantsFancyPointer()) return;
  const magneticBtns = document.querySelectorAll('.btn-magnet');
  const cursor = document.getElementById('custom-cursor');
  
  magneticBtns.forEach(btn => {
    btn.addEventListener('mousemove', (e) => {
      const rect = btn.getBoundingClientRect();
      const btnCenterX = rect.left + rect.width / 2;
      const btnCenterY = rect.top + rect.height / 2;
  
      const dx = e.clientX - btnCenterX;
      const dy = e.clientY - btnCenterY;
  
      if (cursor) cursor.classList.add('magnetized');
  
      gsap.to(btn, {
        x: dx * 0.25,
        y: dy * 0.25,
        duration: 0.2,
        ease: 'power1.out'
      });
  
      const shadowX = 4 - dx * 0.1;
      const shadowY = 4 - dy * 0.1;
      btn.style.boxShadow = `${shadowX}px ${shadowY}px 0px #000, 0px 0px 20px var(--btn-glow-color)`;
    });
  
    btn.addEventListener('mouseleave', () => {
      if (cursor) cursor.classList.remove('magnetized');
  
      gsap.to(btn, {
        x: 0,
        y: 0,
        duration: 0.4,
        ease: 'elastic.out(1, 0.4)'
      });
      
      btn.style.boxShadow = '4px 4px 0px #000';
    });
  });
}
