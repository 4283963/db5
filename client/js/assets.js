const PAL = {
  bg: '#1a1033', accent: '#ffb454', green: '#7cffb2',
  red: '#b23b5e', cyan: '#4fd6e8', dark: '#0d0820'
};

function px(ctx, x, y, w, h, c) {
  ctx.fillStyle = c;
  ctx.fillRect(x | 0, y | 0, w, h);
}

function vgrad(ctx, x, y, w, h, c1, c2) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

const SCENES = {
  forest_dawn: { top: '#4a3a6a', bot: '#1a1033', fog: '#7cffb2', kind: 'forest' },
  cave:        { top: '#2a1a3a', bot: '#0d0820', fog: '#ffb454', kind: 'cave' },
  village:     { top: '#5a4a7a', bot: '#2a1a4a', fog: '#ffb454', kind: 'village' },
  ruins:       { top: '#3a2a4a', bot: '#1a1033', fog: '#b23b5e', kind: 'ruins' },
  shrine:      { top: '#4a3a7a', bot: '#2a1a5a', fog: '#4fd6e8', kind: 'shrine' },
  void:        { top: '#0d0820', bot: '#000000', fog: '#4fd6e8', kind: 'void' }
};

function drawStars(ctx, w, h, t, color, count) {
  for (let i = 0; i < count; i++) {
    const x = (i * 53) % w;
    const y = (i * 31) % (h - 20);
    if ((Math.sin(t / 600 + i) + 1) / 2 > 0.35) px(ctx, x, y, 1, 1, color);
  }
}

export function drawScene(ctx, sceneId, w, h, t) {
  const s = SCENES[sceneId] || { top: '#2a1a3a', bot: '#1a1033', fog: '#b23b5e', kind: 'fallback' };
  vgrad(ctx, 0, 0, w, h, s.top, s.bot);
  drawStars(ctx, w, h, t, s.fog, 28);
  switch (s.kind) {
    case 'forest':
      for (let i = 0; i < 6; i++) {
        const x = 20 + i * 80 + (i % 2) * 12;
        px(ctx, x, h - 56, 28, 56, PAL.dark);
        px(ctx, x + 11, h - 84, 6, 30, PAL.green);
      }
      break;
    case 'cave':
      for (let i = 0; i < 5; i++) {
        const x = 10 + i * 95;
        const hh = 30 + (i % 3) * 12;
        px(ctx, x, h - hh, 42, hh, PAL.dark);
        px(ctx, x + 6, h - 46, 4, 18, s.fog);
      }
      break;
    case 'village':
      for (let i = 0; i < 4; i++) {
        const x = 30 + i * 110;
        px(ctx, x, h - 66, 50, 66, PAL.dark);
        px(ctx, x + 8, h - 86, 34, 20, s.fog);
        px(ctx, x + 20, h - 56, 6, 8, PAL.accent);
      }
      break;
    case 'ruins':
      for (let i = 0; i < 5; i++) {
        const x = 20 + i * 90;
        px(ctx, x, h - 76, 12, 76, PAL.dark);
        px(ctx, x - 4, h - 80, 20, 6, s.fog);
      }
      break;
    case 'shrine':
      px(ctx, w / 2 - 30, h - 86, 60, 86, PAL.dark);
      px(ctx, w / 2 - 40, h - 96, 80, 10, s.fog);
      px(ctx, w / 2 - 8, h - 46, 16, 46, PAL.red);
      break;
    case 'void':
      break;
    default:
      px(ctx, 0, h - 38, w, 38, PAL.dark);
  }
  const fo = (Math.sin(t / 1200) + 1) * 8;
  ctx.globalAlpha = 0.08;
  ctx.fillStyle = s.fog;
  ctx.fillRect(0, h - 46 + fo, w, 28);
  ctx.globalAlpha = 1;
}

const AVATARS = {
  mystery:   { skin: '#3a2a5a', eye: '#4fd6e8', feat: 'hood' },
  hero:      { skin: '#ffb454', eye: '#1a1033', feat: 'hair' },
  villager:  { skin: '#e0a070', eye: '#1a1033', feat: 'cap' },
  witch:     { skin: '#7cffb2', eye: '#1a1033', feat: 'hat' },
  spirit:    { skin: '#4fd6e8', eye: '#0d0820', feat: 'glow' },
  narrator:  { skin: '#888888', eye: '#000000', feat: 'mono' }
};

export function drawAvatar(ctx, avatarId, x, y, size, t) {
  const a = AVATARS[avatarId] || { skin: '#444444', eye: '#000000', feat: 'silhouette' };
  const float = Math.sin(t / 400) * 1 | 0;
  const yy = y + float;
  const u = size / 8;
  if (a.feat === 'glow') {
    ctx.globalAlpha = 0.35;
    px(ctx, x, yy - 1, 8 * u, 8 * u, a.skin);
    ctx.globalAlpha = 1;
  }
  px(ctx, x + u, yy, 6 * u, 6 * u, a.skin);
  px(ctx, x + 2 * u, yy + 2 * u, u, u, a.eye);
  px(ctx, x + 5 * u, yy + 2 * u, u, u, a.eye);
  switch (a.feat) {
    case 'hood': px(ctx, x + u, yy, 6 * u, 2 * u, PAL.dark); break;
    case 'hair': px(ctx, x + u, yy, 6 * u, u, PAL.red); break;
    case 'cap':  px(ctx, x + u, yy, 6 * u, u, PAL.accent); break;
    case 'hat':
      px(ctx, x - u, yy - u, 8 * u, u, PAL.red);
      px(ctx, x + u, yy, 6 * u, u, PAL.red);
      break;
    case 'silhouette': px(ctx, x + 2 * u, yy + 4 * u, 4 * u, u, a.eye); break;
    default: break;
  }
}

const HEART = [
  [0, 1, 1, 0, 1, 1],
  [1, 1, 1, 1, 1, 1],
  [1, 1, 1, 1, 1, 1],
  [0, 1, 1, 1, 1, 0],
  [0, 0, 1, 1, 0, 0]
];

export function drawHeart(ctx, x, y, size, filled) {
  const c = filled ? PAL.red : '#3a2233';
  const u = size / 6;
  const uw = Math.ceil(u);
  for (let r = 0; r < HEART.length; r++)
    for (let cI = 0; cI < HEART[r].length; cI++)
      if (HEART[r][cI]) px(ctx, x + cI * u, y + r * u, uw, uw, c);
}

export function drawSignalBars(ctx, x, y, level) {
  for (let i = 0; i < 3; i++) {
    const on = i < level;
    const bh = 2 + i * 2;
    px(ctx, x + i * 4, y + (6 - bh), 3, bh, on ? PAL.green : PAL.dark);
  }
}
