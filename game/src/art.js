// art.js — hand-drawn-in-code SVG characters for Kettle & Cinders.
// The apothecary, her kettle cart and the grumpy weather spirits are all
// inline SVG shapes (no image files, no fonts, no network). Enemy bodies
// take their colours and mood from data.js so each spirit reads at a glance.

import { ENEMIES } from './data.js';

function eyes(mood, cx, cy, gap, r = 7) {
  if (mood === 'sleepy') {
    return `<path d="M ${cx - gap - r} ${cy} Q ${cx - gap} ${cy + r} ${cx - gap + r} ${cy}" stroke="#263238" stroke-width="4" fill="none" stroke-linecap="round"/>
            <path d="M ${cx + gap - r} ${cy} Q ${cx + gap} ${cy + r} ${cx + gap + r} ${cy}" stroke="#263238" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  }
  const brow = mood === 'angry' || mood === 'boss'
    ? `<path d="M ${cx - gap - 11} ${cy - 16} L ${cx - gap + 9} ${cy - 7}" stroke="#263238" stroke-width="5" stroke-linecap="round"/>
       <path d="M ${cx + gap + 11} ${cy - 16} L ${cx + gap - 9} ${cy - 7}" stroke="#263238" stroke-width="5" stroke-linecap="round"/>`
    : mood === 'grumpy'
      ? `<path d="M ${cx - gap - 10} ${cy - 12} L ${cx - gap + 10} ${cy - 12}" stroke="#263238" stroke-width="5" stroke-linecap="round"/>
         <path d="M ${cx + gap - 10} ${cy - 12} L ${cx + gap + 10} ${cy - 12}" stroke="#263238" stroke-width="5" stroke-linecap="round"/>`
      : '';
  return `${brow}
    <circle cx="${cx - gap}" cy="${cy}" r="${r + 3}" fill="#ffffff"/>
    <circle cx="${cx + gap}" cy="${cy}" r="${r + 3}" fill="#ffffff"/>
    <circle cx="${cx - gap + 2}" cy="${cy + 1}" r="${r - 1}" fill="#263238"/>
    <circle cx="${cx + gap + 2}" cy="${cy + 1}" r="${r - 1}" fill="#263238"/>`;
}

function mouth(mood, cx, cy) {
  if (mood === 'boss') return `<path d="M ${cx - 26} ${cy + 12} Q ${cx} ${cy - 8} ${cx + 26} ${cy + 12} L ${cx + 18} ${cy + 22} L ${cx + 8} ${cy + 12} L ${cx - 2} ${cy + 24} L ${cx - 12} ${cy + 12} L ${cx - 20} ${cy + 22} Z" fill="#3a0ca3"/>`;
  if (mood === 'angry' || mood === 'grumpy') return `<path d="M ${cx - 18} ${cy + 10} Q ${cx} ${cy - 4} ${cx + 18} ${cy + 10}" stroke="#263238" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  if (mood === 'sly') return `<path d="M ${cx - 16} ${cy} Q ${cx + 6} ${cy + 14} ${cx + 22} ${cy - 4}" stroke="#263238" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  return `<ellipse cx="${cx}" cy="${cy + 4}" rx="9" ry="12" fill="#263238"/>`;
}

// A puffy cloud spirit: layered circles, rain streaks, stubby arms.
export function enemyArt(id, size = 190) {
  const def = ENEMIES[id];
  const boss = def.boss;
  const crown = boss
    ? `<path d="M 60 38 L 72 6 L 92 30 L 108 2 L 124 30 L 140 8 L 142 40 Q 100 52 60 38 Z" fill="#f2c14e" stroke="#b8860b" stroke-width="3"/>
       <circle cx="100" cy="38" r="7" fill="#e4572e"/>`
    : def.elite
      ? `<path d="M 68 36 L 80 12 L 100 30 L 120 12 L 132 36 Q 100 46 68 36 Z" fill="#f2c14e" stroke="#b8860b" stroke-width="3"/>`
      : '';
  const rain = [55, 85, 115, 145].map((x, i) =>
    `<path d="M ${x} ${150 + (i % 2) * 8} l -7 20" stroke="#4361ee" stroke-width="6" stroke-linecap="round" opacity="0.75"/>`).join('');
  const bolt = id === 'thunder' || boss
    ? `<path d="M 104 118 L 84 152 L 100 152 L 90 182 L 122 142 L 104 142 Z" fill="#f2c14e" stroke="#b8860b" stroke-width="2"/>`
    : '';
  return `<svg viewBox="0 0 200 200" width="${size}" height="${size}" role="img" aria-label="${def.name}">
    ${crown}
    <ellipse cx="100" cy="176" rx="62" ry="12" fill="#00000022"/>
    <path d="M 34 118 Q 8 104 16 84 Q 24 66 44 76" fill="none" stroke="${def.body}" stroke-width="17" stroke-linecap="round"/>
    <path d="M 166 118 Q 192 104 184 84 Q 176 66 156 76" fill="none" stroke="${def.body}" stroke-width="17" stroke-linecap="round"/>
    <circle cx="58" cy="96" r="38" fill="${def.body}"/>
    <circle cx="142" cy="96" r="38" fill="${def.body}"/>
    <circle cx="100" cy="74" r="46" fill="${def.body}"/>
    <ellipse cx="100" cy="118" rx="56" ry="40" fill="${def.body}"/>
    <ellipse cx="100" cy="126" rx="38" ry="27" fill="${def.belly}"/>
    <circle cx="66" cy="106" r="10" fill="#ff9e9e" opacity="0.8"/>
    <circle cx="134" cy="106" r="10" fill="#ff9e9e" opacity="0.8"/>
    ${eyes(def.mood, 100, 88, 22)}
    ${mouth(def.mood, 100, 116)}
    ${bolt}${rain}
  </svg>`;
}

// Wren the storm-tea apothecary with her kettle cart and striped awning.
export function playerArt(size = 210) {
  return `<svg viewBox="0 0 220 220" width="${size}" height="${size}" role="img" aria-label="Wren the storm-tea apothecary">
    <ellipse cx="110" cy="202" rx="86" ry="13" fill="#00000022"/>
    <path d="M 18 74 Q 110 18 202 74 L 188 88 Q 110 44 32 88 Z" fill="#e4572e"/>
    <path d="M 62 52 Q 86 38 110 34 L 110 66 Q 86 70 62 80 Z" fill="#fff3d6"/>
    <path d="M 132 40 Q 158 48 180 64 L 166 76 Q 148 64 132 60 Z" fill="#fff3d6"/>
    <rect x="36" y="82" width="8" height="86" rx="4" fill="#9c6644"/>
    <rect x="176" y="82" width="8" height="86" rx="4" fill="#9c6644"/>
    <rect x="30" y="158" width="160" height="16" rx="6" fill="#bc6c25"/>
    <circle cx="62" cy="188" r="17" fill="#6f4e37"/><circle cx="62" cy="188" r="7" fill="#f2c14e"/>
    <circle cx="158" cy="188" r="17" fill="#6f4e37"/><circle cx="158" cy="188" r="7" fill="#f2c14e"/>
    <path d="M 74 158 L 82 108 Q 110 94 138 108 L 146 158 Z" fill="#0e7c7b"/>
    <path d="M 88 158 L 94 116 L 126 116 L 132 158 Z" fill="#fff8e7"/>
    <circle cx="110" cy="84" r="30" fill="#ffd6a5"/>
    <path d="M 80 84 Q 78 48 110 46 Q 142 48 140 84 Q 132 62 110 62 Q 88 62 80 84 Z" fill="#6f4e37"/>
    <circle cx="110" cy="44" r="13" fill="#6f4e37"/>
    <circle cx="99" cy="86" r="4.5" fill="#263238"/><circle cx="121" cy="86" r="4.5" fill="#263238"/>
    <path d="M 99 99 Q 110 108 121 99" stroke="#263238" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="88" cy="96" r="7" fill="#ff9e9e" opacity="0.85"/><circle cx="132" cy="96" r="7" fill="#ff9e9e" opacity="0.85"/>
    <path d="M 140 122 Q 168 116 172 96" fill="none" stroke="#ffd6a5" stroke-width="13" stroke-linecap="round"/>
    <g>
      <ellipse cx="176" cy="88" rx="21" ry="17" fill="#457b9d"/>
      <path d="M 194 82 L 212 72 L 208 90 L 194 94 Z" fill="#457b9d"/>
      <path d="M 162 76 Q 176 60 190 76" fill="none" stroke="#263238" stroke-width="5"/>
      <path d="M 208 64 q 6 -10 0 -18 M 196 62 q 6 -10 0 -18" stroke="#a8dadc" stroke-width="5" fill="none" stroke-linecap="round"/>
    </g>
    <path d="M 80 124 Q 56 132 50 150" fill="none" stroke="#ffd6a5" stroke-width="13" stroke-linecap="round"/>
    <rect x="40" y="140" width="24" height="20" rx="4" fill="#f2c14e"/>
  </svg>`;
}

// Little teapot logo mark used on the title screen and top bar.
export function kettleMark(size = 54) {
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">
    <ellipse cx="48" cy="62" rx="34" ry="27" fill="#e4572e"/>
    <path d="M 78 52 L 98 38 L 93 62 L 78 68 Z" fill="#e4572e"/>
    <path d="M 16 56 Q 2 62 12 76" fill="none" stroke="#e4572e" stroke-width="8" stroke-linecap="round"/>
    <path d="M 28 42 Q 48 20 68 42" fill="none" stroke="#263238" stroke-width="6"/>
    <circle cx="48" cy="34" r="7" fill="#f2c14e"/>
    <path d="M 92 30 q 7 -11 0 -20 M 78 28 q 7 -11 0 -20" stroke="#2a9d8f" stroke-width="6" fill="none" stroke-linecap="round"/>
  </svg>`;
}
