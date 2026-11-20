// Generates clean SVG markup for the DIU Sync email logo icon
const fs = require('fs');
const path = require('path');

// Clean, high-impact, standalone 40x40 vector SVG for DIUSync
const diuSyncSvgIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="40" height="40" fill="none">
  <defs>
    <linearGradient id="ds-grad-d" x1="6" y1="4" x2="34" y2="36" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38BDF8"/>
      <stop offset="50%" stop-color="#0284C7"/>
      <stop offset="100%" stop-color="#0369A1"/>
    </linearGradient>
    <linearGradient id="ds-grad-cap" x1="10" y1="12" x2="30" y2="28" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#67E8F9"/>
      <stop offset="100%" stop-color="#0284C7"/>
    </linearGradient>
  </defs>
  <!-- Background Box -->
  <rect width="40" height="40" rx="11" fill="#0E0E0C"/>
  <!-- Stylized D Outer Ribbon -->
  <path d="M10 7.5 H21 C28.5 7.5 33.5 12.5 33.5 20 C33.5 27.5 28.5 32.5 21 32.5 H10 C8.6 32.5 7.5 31.4 7.5 30 V10 C7.5 8.6 8.6 7.5 10 7.5 Z" stroke="url(#ds-grad-d)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
  <!-- Graduation Cap (Diamond Top) -->
  <path d="M20.5 13.5 L29 17.5 L20.5 21.5 L12 17.5 Z" fill="url(#ds-grad-cap)"/>
  <!-- Cap Skull Base -->
  <path d="M15 19 V23 C15 25 17.5 26.5 20.5 26.5 C23.5 26.5 26 25 26 23 V19" stroke="#38BDF8" stroke-width="1.8" stroke-linecap="round"/>
  <!-- Tassel -->
  <path d="M14 18.5 V24.5" stroke="#FDE047" stroke-width="1.5" stroke-linecap="round"/>
  <circle cx="14" cy="25" r="1.2" fill="#FDE047"/>
</svg>`;

fs.writeFileSync(path.join(__dirname, '../public/email-logo.svg'), diuSyncSvgIcon.trim(), 'utf-8');
console.log('Saved public/email-logo.svg');

