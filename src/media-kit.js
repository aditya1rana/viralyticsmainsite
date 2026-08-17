import './style.css';
import { initCursor, initMagneticButtons } from './cursor.js';

document.addEventListener('DOMContentLoaded', () => {
  // Initialize custom cursor and magnetic buttons
  initCursor();
  initMagneticButtons();

  // Mobile nav toggle
  const mobileNavToggle = document.getElementById('mobile-nav-toggle');
  const navLinks = document.getElementById('nav-links');

  if (mobileNavToggle && navLinks) {
    mobileNavToggle.addEventListener('click', () => {
      mobileNavToggle.classList.toggle('active');
      navLinks.classList.toggle('active');
    });

    // Close mobile nav when a link is clicked
    document.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', () => {
        mobileNavToggle.classList.remove('active');
        navLinks.classList.remove('active');
      });
    });
  }
});
