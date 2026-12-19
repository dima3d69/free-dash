import {
  CubeSkinId,
  GravityDir,
  LevelItem,
  Particle,
  PlayerMode,
  SHIP_CEILING_TILES,
  ShipSkinId,
  TILE,
  TrailPoint,
} from './types';

interface Palette {
  skyTop: string;
  skyBottom: string;
  groundTop: string;
  groundBottom: string;
  accent: string;
  pillar: string;
  grid: string;
}

const PALETTES: Palette[] = [
  // 0: Act 1 — Deep Sapphire (Cube start)
  {
    skyTop: '#0A1E4F',
    skyBottom: '#1B4FB5',
    groundTop: '#0F2E73',
    groundBottom: '#061333',
    accent: '#38BDF8',
    pillar: 'rgba(255,255,255,0.065)',
    grid: 'rgba(125,211,252,0.16)',
  },
  // 1: Act 2A — Emerald Teal (Ship normal gravity)
  {
    skyTop: '#053240',
    skyBottom: '#0E7480',
    groundTop: '#0A4E5A',
    groundBottom: '#041F29',
    accent: '#2DD4BF',
    pillar: 'rgba(255,255,255,0.06)',
    grid: 'rgba(94,234,212,0.16)',
  },
  // 2: Act 2B — Crimson Amber (Ship inverted gravity)
  {
    skyTop: '#3E1225',
    skyBottom: '#932949',
    groundTop: '#5E1A33',
    groundBottom: '#240813',
    accent: '#FBBF24',
    pillar: 'rgba(255,255,255,0.065)',
    grid: 'rgba(251,191,36,0.16)',
  },
  // 3: Act 2C — Cobalt Cyan (Ship gravity restored)
  {
    skyTop: '#0C2D57',
    skyBottom: '#1A5E8E',
    groundTop: '#0E3E66',
    groundBottom: '#061C33',
    accent: '#67E8F9',
    pillar: 'rgba(255,255,255,0.06)',
    grid: 'rgba(103,232,249,0.16)',
  },
  // 4: Act 3 — Sunset Gold Finale (Last spikes)
  {
    skyTop: '#1A164A',
    skyBottom: '#5B2869',
    groundTop: '#2E1E59',
    groundBottom: '#100926',
    accent: '#FACC15',
    pillar: 'rgba(255,255,255,0.07)',
    grid: 'rgba(250,204,21,0.18)',
  },
  // 5: Level 2 Act 1 — Pink Sky & Red Floor («За небесами»)
  {
    skyTop: '#C9387E',
    skyBottom: '#F9A8D4',
    groundTop: '#DC2626',
    groundBottom: '#7F1D1D',
    accent: '#FDE047',
    pillar: 'rgba(255,255,255,0.14)',
    grid: 'rgba(254,202,202,0.28)',
  },
  // 6: Level 2 Act 2 — Shifting Twilight Magenta Sky & Crimson Floor
  {
    skyTop: '#581C87',
    skyBottom: '#EC4899',
    groundTop: '#B91C1C',
    groundBottom: '#4C0519',
    accent: '#FBCFE8',
    pillar: 'rgba(255,255,255,0.10)',
    grid: 'rgba(251,207,232,0.24)',
  },
  // 7: Level 2 Act 3 — Heavenly Rose-Gold Ship Finale
  {
    skyTop: '#3B0764',
    skyBottom: '#DB2777',
    groundTop: '#9F1239',
    groundBottom: '#3F071A',
    accent: '#FDE68A',
    pillar: 'rgba(255,255,255,0.11)',
    grid: 'rgba(253,230,138,0.24)',
  },
  // 8: Level 2 Act 3B — Celestial Crimson Gravity Twist
  {
    skyTop: '#4A044E',
    skyBottom: '#E11D48',
    groundTop: '#881337',
    groundBottom: '#350516',
    accent: '#FACC15',
    pillar: 'rgba(255,255,255,0.11)',
    grid: 'rgba(250,204,21,0.22)',
  },
];

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

export function drawBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  cameraX: number,
  groundScreenY: number,
  ceilingScreenY: number,
  shipActiveFactor: number, // 0..1
  phaseIndex: number,
  time: number
) {
  const pal = PALETTES[Math.min(PALETTES.length - 1, Math.max(0, phaseIndex))];

  // Sky gradient
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(1, pal.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle distant geometric grid
  const bgStep = 72;
  const bgOffX = -(cameraX * 0.14) % bgStep;
  ctx.strokeStyle = pal.pillar;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = bgOffX; x < width + bgStep; x += bgStep) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }
  for (let y = 0; y < height; y += bgStep) {
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }
  ctx.stroke();

  // Parallax city/monolith blocks (classic GD vibe)
  const monolithSpacing = 220;
  const monoOff = -(cameraX * 0.24) % monolithSpacing;
  const baseLine = groundScreenY;
  ctx.fillStyle = pal.pillar;
  for (let i = -1; i < Math.ceil(width / monolithSpacing) + 2; i++) {
    const idx = Math.floor((cameraX * 0.24) / monolithSpacing) + i;
    const hHash = Math.abs(Math.sin(idx * 12.9898) * 43758.5453) % 1;
    const mh = 110 + hHash * 200;
    const mw = 84 + (hHash * 54);
    const mx = monoOff + i * monolithSpacing;
    ctx.fillRect(mx, baseLine - mh, mw, mh);

    // Subtle inner bevel window
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(mx + 12, baseLine - mh + 16, mw - 24, mh - 28);
  }

  // Sky clouds for Level 2 («За небесами»)
  if (phaseIndex >= 5) {
    const cloudSpan = 340;
    const cloudOff = -(cameraX * 0.16) % cloudSpan;
    ctx.fillStyle = phaseIndex === 5 ? 'rgba(255,255,255,0.28)' : 'rgba(255,241,242,0.18)';
    for (let i = -1; i < Math.ceil(width / cloudSpan) + 2; i++) {
      const idx = Math.floor((cameraX * 0.16) / cloudSpan) + i;
      const hash = Math.abs(Math.sin(idx * 41.7) * 9999) % 1;
      const cx = cloudOff + i * cloudSpan;
      const cy = 70 + hash * Math.max(100, groundScreenY * 0.42);
      const cw = 90 + hash * 70;
      ctx.beginPath();
      ctx.roundRect(cx, cy, cw, 24, 12);
      ctx.roundRect(cx + cw * 0.18, cy - 16, cw * 0.56, 26, 13);
      ctx.fill();
    }
  }

  // Subtle drifting geometric stars/diamonds
  const pulse = 0.45 + 0.25 * Math.sin(time * 2.5);
  ctx.fillStyle = `rgba(255,255,255,${pulse * 0.35})`;
  for (let i = 0; i < 16; i++) {
    const sx = ((i * 197 - cameraX * 0.08) % (width + 120) + (width + 120)) % (width + 120) - 60;
    const sy = 40 + ((i * 89) % Math.max(120, height - 180));
    const sz = i % 3 === 0 ? 5 : 3;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-sz / 2, -sz / 2, sz, sz);
    ctx.restore();
  }

  // Ground floor band
  const gGrad = ctx.createLinearGradient(0, groundScreenY, 0, height);
  gGrad.addColorStop(0, pal.groundTop);
  gGrad.addColorStop(1, pal.groundBottom);
  ctx.fillStyle = gGrad;
  ctx.fillRect(0, groundScreenY, width, Math.max(0, height - groundScreenY));

  // Scrolling ground grid squares
  const tilePx = (width / Math.max(width / TILE, 1));
  void tilePx;
  const gTile = 56;
  const gOff = -(cameraX % gTile);
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let x = gOff; x < width + gTile; x += gTile) {
    ctx.moveTo(x, groundScreenY);
    ctx.lineTo(x, height);
  }
  for (let y = groundScreenY + gTile; y < height; y += gTile) {
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }
  ctx.stroke();

  // Crisp glowing horizon line on floor
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, groundScreenY - 2, width, 3.5);
  ctx.fillStyle = pal.accent;
  ctx.fillRect(0, groundScreenY + 1.5, width, 2);

  // Ship section ceiling (smoothly descends into frame)
  if (shipActiveFactor > 0.01) {
    const visibleCeilingY = lerp(-40, ceilingScreenY, shipActiveFactor);
    const cGrad = ctx.createLinearGradient(0, 0, 0, visibleCeilingY);
    cGrad.addColorStop(0, pal.groundBottom);
    cGrad.addColorStop(1, pal.groundTop);
    ctx.fillStyle = cGrad;
    ctx.fillRect(0, 0, width, Math.max(0, visibleCeilingY));

    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let x = gOff; x < width + gTile; x += gTile) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, visibleCeilingY);
    }
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, visibleCeilingY - 2, width, 3.5);
    ctx.fillStyle = pal.accent;
    ctx.fillRect(0, visibleCeilingY + 1.5, width, 2);
  }

  // Faint beat glow line
  ctx.fillStyle = pal.accent;
  ctx.globalAlpha = 0.06;
  ctx.fillRect(0, groundScreenY - 24, width, 22);
  ctx.globalAlpha = 1;
}

export function drawLevelItem(
  ctx: CanvasRenderingContext2D,
  item: LevelItem,
  screenX: number,
  groundY: number,
  scale: number,
  time: number
) {
  const tile = TILE * scale;
  const wTiles = item.w ?? 1;
  const hTiles = item.h ?? 1;
  const pxW = wTiles * tile;
  const pxH = hTiles * tile;
  const bottomY = groundY - item.y * tile;
  const topY = bottomY - pxH;

  if (item.kind === 'block') {
    // Draw each grid tile inside block for crisp GD tiling
    const cols = Math.round(wTiles);
    const rows = Math.round(hTiles);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const bx = screenX + c * tile;
        const by = bottomY - (r + 1) * tile;

        // Obsidian fill with subtle gradient
        const grad = ctx.createLinearGradient(bx, by, bx, by + tile);
        grad.addColorStop(0, '#10182B');
        grad.addColorStop(1, '#060A14');
        ctx.fillStyle = grad;
        ctx.fillRect(bx, by, tile + 0.5, tile + 0.5);

        // Inner bevel panel
        const pad = Math.max(4, tile * 0.14);
        ctx.strokeStyle = 'rgba(255,255,255,0.14)';
        ctx.lineWidth = Math.max(1, 1.5 * scale);
        ctx.strokeRect(bx + pad, by + pad, tile - pad * 2, tile - pad * 2);

        // Crisp white edge only on outer perimeter
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = Math.max(1.5, 2.5 * scale);
        ctx.beginPath();
        if (r === rows - 1) {
          ctx.moveTo(bx, by + 1);
          ctx.lineTo(bx + tile, by + 1);
        }
        if (r === 0) {
          ctx.moveTo(bx, by + tile - 1);
          ctx.lineTo(bx + tile, by + tile - 1);
        }
        if (c === 0) {
          ctx.moveTo(bx + 1, by);
          ctx.lineTo(bx + 1, by + tile);
        }
        if (c === cols - 1) {
          ctx.moveTo(bx + tile - 1, by);
          ctx.lineTo(bx + tile - 1, by + tile);
        }
        ctx.stroke();
      }
    }
    void pxW;
    return;
  }

  if (item.kind === 'spike' || item.kind === 'spikeDown') {
    const down = item.kind === 'spikeDown';
    const tipY = down ? bottomY - 2 * scale : topY + 2 * scale;
    const baseY = down ? topY : bottomY;
    const midX = screenX + tile / 2;

    // Optional golden glow on final spikes
    if (item.finale) {
      ctx.save();
      ctx.fillStyle = `rgba(250, 204, 21, ${0.14 + 0.08 * Math.sin(time * 5 + item.x)})`;
      ctx.beginPath();
      ctx.moveTo(screenX - 4 * scale, baseY);
      ctx.lineTo(midX, tipY - (down ? -6 : 6) * scale);
      ctx.lineTo(screenX + tile + 4 * scale, baseY);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Main dark razor body
    const sGrad = ctx.createLinearGradient(screenX, tipY, screenX + tile, baseY);
    sGrad.addColorStop(0, item.finale ? '#291D0B' : '#090D18');
    sGrad.addColorStop(1, item.finale ? '#4F2811' : '#18243E');
    ctx.fillStyle = sGrad;
    ctx.beginPath();
    ctx.moveTo(screenX + 2 * scale, baseY);
    ctx.lineTo(midX, tipY);
    ctx.lineTo(screenX + tile - 2 * scale, baseY);
    ctx.closePath();
    ctx.fill();

    // Inner gleam ridge
    ctx.fillStyle = item.finale ? 'rgba(250,204,21,0.32)' : 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.moveTo(screenX + tile * 0.28, baseY);
    ctx.lineTo(midX, tipY + (down ? -10 : 10) * scale);
    ctx.lineTo(midX, baseY);
    ctx.closePath();
    ctx.fill();

    // Crisp outer rim
    ctx.strokeStyle = item.finale ? '#FDE047' : '#FFFFFF';
    ctx.lineWidth = Math.max(1.5, 2.3 * scale);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(screenX + 2 * scale, baseY);
    ctx.lineTo(midX, tipY);
    ctx.lineTo(screenX + tile - 2 * scale, baseY);
    ctx.closePath();
    ctx.stroke();
    return;
  }

  if (item.kind === 'pad') {
    const cx = screenX + tile / 2;
    const pulse = 0.85 + 0.15 * Math.sin(time * 9);
    // Glow arc
    ctx.fillStyle = `rgba(250, 204, 21, ${0.32 * pulse})`;
    ctx.beginPath();
    ctx.arc(cx, bottomY, tile * 0.52, Math.PI, 0);
    ctx.fill();

    // Solid golden launch dome
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(1.5, 2 * scale);
    ctx.beginPath();
    ctx.arc(cx, bottomY, tile * 0.36, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rising tiny arrow hint
    const arrowY = bottomY - tile * (0.58 + 0.12 * Math.sin(time * 7));
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = Math.max(1.5, 2 * scale);
    ctx.beginPath();
    ctx.moveTo(cx - 7 * scale, arrowY + 4 * scale);
    ctx.lineTo(cx, arrowY - 4 * scale);
    ctx.lineTo(cx + 7 * scale, arrowY + 4 * scale);
    ctx.stroke();
    return;
  }

  if (
    item.kind === 'portalShip' ||
    item.kind === 'portalCube' ||
    item.kind === 'portalGravityInvert' ||
    item.kind === 'portalGravityNormal'
  ) {
    const cx = screenX + tile / 2;
    const portalTop = groundY - SHIP_CEILING_TILES * tile;
    const portalH = SHIP_CEILING_TILES * tile;
    const cy = portalTop + portalH / 2;
    const color =
      item.kind === 'portalShip'
        ? '#2DD4BF'
        : item.kind === 'portalCube'
        ? '#4ADE80'
        : item.kind === 'portalGravityInvert'
        ? '#FACC15'
        : '#38BDF8';

    // Vertical beam across corridor
    const bGrad = ctx.createLinearGradient(cx - 26 * scale, 0, cx + 26 * scale, 0);
    bGrad.addColorStop(0, 'rgba(255,255,255,0)');
    bGrad.addColorStop(0.5, color);
    bGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save();
    ctx.globalAlpha = 0.24 + 0.08 * Math.sin(time * 6);
    ctx.fillStyle = bGrad;
    ctx.fillRect(cx - 26 * scale, portalTop, 52 * scale, portalH);
    ctx.restore();

    // Tall elliptical portal ring
    const rx = 20 * scale;
    const ry = Math.min(portalH * 0.44, 150 * scale);
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(4, 7 * scale);
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(1.5, 2.5 * scale);
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * 0.72, ry * 0.9, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Clean symbolic glyph inside portal
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(2, 2.5 * scale);

    if (item.kind === 'portalGravityInvert' || item.kind === 'portalGravityNormal') {
      const dir = item.kind === 'portalGravityInvert' ? -1 : 1;
      for (const offset of [-32, 0, 32]) {
        const yy = offset * scale + Math.sin(time * 6 + offset) * 4 * scale * dir;
        ctx.beginPath();
        ctx.moveTo(-10 * scale, yy - 6 * scale * dir);
        ctx.lineTo(0, yy + 7 * scale * dir);
        ctx.lineTo(10 * scale, yy - 6 * scale * dir);
        ctx.stroke();
      }
    } else if (item.kind === 'portalShip') {
      // Mini ship silhouette
      ctx.beginPath();
      ctx.moveTo(-12 * scale, 4 * scale);
      ctx.lineTo(13 * scale, 0);
      ctx.lineTo(-10 * scale, -8 * scale);
      ctx.lineTo(-5 * scale, 0);
      ctx.closePath();
      ctx.fill();
    } else {
      // Mini cube silhouette
      const s = 16 * scale;
      ctx.strokeRect(-s / 2, -s / 2, s, s);
      ctx.fillRect(-s / 4, -s / 4, s / 2, s / 2);
    }
    ctx.restore();
    return;
  }

  if (item.kind === 'finish') {
    const gateTop = groundY - SHIP_CEILING_TILES * tile;
    const gateH = SHIP_CEILING_TILES * tile;
    const gateW = Math.max(24 * scale, tile * 0.65);

    // Golden aura
    const gGrad = ctx.createLinearGradient(screenX - 40 * scale, 0, screenX + gateW + 40 * scale, 0);
    gGrad.addColorStop(0, 'rgba(250,204,21,0)');
    gGrad.addColorStop(0.5, 'rgba(250,204,21,0.45)');
    gGrad.addColorStop(1, 'rgba(250,204,21,0)');
    ctx.fillStyle = gGrad;
    ctx.fillRect(screenX - 40 * scale, gateTop, gateW + 80 * scale, gateH);

    // Checkered victory banner pillar
    const cell = Math.max(10, tile * 0.34);
    const rows = Math.ceil(gateH / cell);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < 2; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#FFFFFF' : '#FACC15';
        ctx.fillRect(screenX + c * (gateW / 2), gateTop + r * cell, gateW / 2, Math.min(cell, gateTop + gateH - (gateTop + r * cell)));
      }
    }
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(2, 3 * scale);
    ctx.strokeRect(screenX, gateTop, gateW, gateH);
  }
}

export function drawPlayer(
  ctx: CanvasRenderingContext2D,
  screenX: number,
  screenY: number,
  size: number,
  angle: number,
  mode: PlayerMode,
  gravity: GravityDir,
  time: number,
  thrusting: boolean,
  cubeSkin: CubeSkinId = 'classic',
  shipSkin: ShipSkinId = 'classic'
) {
  ctx.save();
  ctx.translate(screenX, screenY);
  ctx.rotate(angle);

  if (mode === 'CUBE') {
    const half = size / 2;
    const r = size * 0.12;

    if (cubeSkin === 'cyber') {
      // Cyber Neon Cube: deep navy body, glowing cyan outline & visor
      ctx.fillStyle = '#0B1638';
      ctx.strokeStyle = '#22D3EE';
      ctx.lineWidth = Math.max(3, size * 0.09);
      ctx.beginPath();
      ctx.roundRect(-half, -half, size, size, r);
      ctx.fill();
      ctx.stroke();

      // Inner grid frame
      ctx.strokeStyle = 'rgba(34,211,238,0.35)';
      ctx.lineWidth = Math.max(1.2, size * 0.03);
      ctx.strokeRect(-half + size * 0.16, -half + size * 0.16, size * 0.68, size * 0.68);

      // X-shaped cyber eyes
      ctx.strokeStyle = '#67E8F9';
      ctx.lineWidth = Math.max(2, size * 0.07);
      ctx.lineCap = 'round';
      for (const ex of [-size * 0.18, size * 0.18]) {
        const ey = -size * 0.1;
        const d = size * 0.09;
        ctx.beginPath();
        ctx.moveTo(ex - d, ey - d);
        ctx.lineTo(ex + d, ey + d);
        ctx.moveTo(ex + d, ey - d);
        ctx.lineTo(ex - d, ey + d);
        ctx.stroke();
      }
      // Visor bar
      ctx.fillStyle = '#F472B6';
      ctx.fillRect(-size * 0.28, size * 0.15, size * 0.56, size * 0.11);
    } else if (cubeSkin === 'crimson') {
      // Sunset Crown Cube: fiery coral-red with gold crown & dark eyes
      const grad = ctx.createLinearGradient(-half, -half, half, half);
      grad.addColorStop(0, '#FB7185');
      grad.addColorStop(1, '#DC2626');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#450A0A';
      ctx.lineWidth = Math.max(2.5, size * 0.09);
      ctx.beginPath();
      ctx.roundRect(-half, -half, size, size, r);
      ctx.fill();
      ctx.stroke();

      // Golden forehead crown chevron
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.moveTo(-size * 0.3, -size * 0.16);
      ctx.lineTo(-size * 0.3, -size * 0.36);
      ctx.lineTo(-size * 0.12, -size * 0.24);
      ctx.lineTo(0, -size * 0.4);
      ctx.lineTo(size * 0.12, -size * 0.24);
      ctx.lineTo(size * 0.3, -size * 0.36);
      ctx.lineTo(size * 0.3, -size * 0.16);
      ctx.closePath();
      ctx.fill();

      // Sharp angled eyes
      ctx.fillStyle = '#FEF08A';
      ctx.strokeStyle = '#450A0A';
      ctx.lineWidth = Math.max(1.5, size * 0.04);
      ctx.beginPath();
      ctx.moveTo(-size * 0.28, -size * 0.04);
      ctx.lineTo(-size * 0.06, size * 0.04);
      ctx.lineTo(-size * 0.28, size * 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(size * 0.28, -size * 0.04);
      ctx.lineTo(size * 0.06, size * 0.04);
      ctx.lineTo(size * 0.28, size * 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (cubeSkin === 'emerald') {
      // Crystal Emerald Cube: bright emerald with faceted diamond core
      const grad = ctx.createLinearGradient(-half, -half, half, half);
      grad.addColorStop(0, '#4ADE80');
      grad.addColorStop(1, '#059669');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#052E16';
      ctx.lineWidth = Math.max(2.5, size * 0.09);
      ctx.beginPath();
      ctx.roundRect(-half, -half, size, size, r);
      ctx.fill();
      ctx.stroke();

      // Faceted diamond centerpiece
      ctx.fillStyle = '#064E3B';
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.34);
      ctx.lineTo(size * 0.34, 0);
      ctx.lineTo(0, size * 0.34);
      ctx.lineTo(-size * 0.34, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#DCFCE7';
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.2);
      ctx.lineTo(size * 0.2, 0);
      ctx.lineTo(0, size * 0.2);
      ctx.lineTo(-size * 0.2, 0);
      ctx.closePath();
      ctx.fill();
    } else {
      // Classic Gold Cube
      const grad = ctx.createLinearGradient(-half, -half, half, half);
      grad.addColorStop(0, '#FFE45E');
      grad.addColorStop(1, '#F59E0B');

      ctx.fillStyle = grad;
      ctx.strokeStyle = '#071535';
      ctx.lineWidth = Math.max(2.5, size * 0.09);

      ctx.beginPath();
      ctx.roundRect(-half, -half, size, size, r);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = Math.max(1, size * 0.035);
      ctx.beginPath();
      ctx.roundRect(-half + 2.5, -half + 2.5, size - 5, size - 5, r * 0.75);
      ctx.stroke();

      const eyeW = size * 0.2;
      const eyeH = size * 0.2;
      const eyeY = -size * 0.22;

      ctx.fillStyle = '#071535';
      ctx.fillRect(-size * 0.3, eyeY, eyeW, eyeH);
      ctx.fillRect(size * 0.1, eyeY, eyeW, eyeH);
      ctx.fillRect(-size * 0.3, size * 0.12, size * 0.6, size * 0.15);

      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(-size * 0.26, eyeY + size * 0.04, eyeW * 0.6, eyeH * 0.6);
      ctx.fillRect(size * 0.14, eyeY + size * 0.04, eyeW * 0.6, eyeH * 0.6);
      ctx.fillRect(-size * 0.24, size * 0.155, size * 0.48, size * 0.08);
    }
  } else {
    // Ship mode (flips vertically on inverted gravity)
    ctx.scale(1, gravity);
    const s = size * 0.62;

    // Exhaust flame when thrusting
    if (thrusting) {
      const fLen = s * (0.9 + 0.4 * Math.sin(time * 45));
      ctx.fillStyle =
        shipSkin === 'rocket'
          ? '#FB923C'
          : shipSkin === 'comet'
          ? '#F472B6'
          : shipSkin === 'shark'
          ? '#2DD4BF'
          : gravity === -1
          ? '#FDE047'
          : '#38BDF8';
      ctx.beginPath();
      ctx.moveTo(-s * 0.85, -s * 0.16);
      ctx.lineTo(-s * 0.85 - fLen, s * 0.08);
      ctx.lineTo(-s * 0.85, s * 0.34);
      ctx.closePath();
      ctx.fill();
    }

    ctx.strokeStyle = '#071535';
    ctx.lineWidth = Math.max(2, size * 0.068);
    ctx.lineJoin = 'round';

    if (shipSkin === 'rocket') {
      // Sleek white-and-crimson Rocket
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.moveTo(-s * 0.9, -s * 0.55);
      ctx.lineTo(-s * 0.2, -s * 0.25);
      ctx.lineTo(-s * 0.72, -s * 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-s * 0.9, s * 0.62);
      ctx.lineTo(-s * 0.2, s * 0.32);
      ctx.lineTo(-s * 0.72, s * 0.18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.moveTo(s * 1.18, s * 0.06);
      ctx.quadraticCurveTo(s * 0.45, -s * 0.45, -s * 0.8, -s * 0.24);
      ctx.lineTo(-s * 0.8, s * 0.34);
      ctx.quadraticCurveTo(s * 0.45, s * 0.52, s * 1.18, s * 0.06);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Nose cone
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.moveTo(s * 1.18, s * 0.06);
      ctx.lineTo(s * 0.55, -s * 0.22);
      ctx.lineTo(s * 0.55, s * 0.32);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Porthole window
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(s * 0.05, s * 0.05, s * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (shipSkin === 'comet') {
      // Swept-wing violet/pink Comet Interceptor
      const cGrad = ctx.createLinearGradient(-s, -s * 0.5, s, s * 0.5);
      cGrad.addColorStop(0, '#7C3AED');
      cGrad.addColorStop(1, '#EC4899');
      ctx.fillStyle = cGrad;
      ctx.beginPath();
      ctx.moveTo(s * 1.2, s * 0.08);
      ctx.lineTo(-s * 0.2, -s * 0.22);
      ctx.lineTo(-s * 0.96, -s * 0.58);
      ctx.lineTo(-s * 0.58, s * 0.08);
      ctx.lineTo(-s * 0.96, s * 0.58);
      ctx.lineTo(s * 0.25, s * 0.36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing yellow canopy stripe
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.moveTo(s * 0.72, s * 0.08);
      ctx.lineTo(-s * 0.12, -s * 0.12);
      ctx.lineTo(-s * 0.28, s * 0.08);
      ctx.lineTo(-s * 0.12, s * 0.24);
      ctx.closePath();
      ctx.fill();
    } else if (shipSkin === 'shark') {
      // Teal Shark Craft with dorsal fin & jaw
      ctx.fillStyle = '#0D9488';
      ctx.beginPath();
      ctx.moveTo(-s * 0.22, -s * 0.25);
      ctx.lineTo(-s * 0.52, -s * 0.68);
      ctx.lineTo(s * 0.18, -s * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      const sGrad = ctx.createLinearGradient(-s, -s * 0.3, s, s * 0.5);
      sGrad.addColorStop(0, '#2DD4BF');
      sGrad.addColorStop(1, '#115E59');
      ctx.fillStyle = sGrad;
      ctx.beginPath();
      ctx.moveTo(s * 1.18, s * 0.1);
      ctx.lineTo(s * 0.35, -s * 0.28);
      ctx.lineTo(-s * 0.92, -s * 0.35);
      ctx.lineTo(-s * 0.65, s * 0.12);
      ctx.lineTo(-s * 0.92, s * 0.5);
      ctx.lineTo(s * 0.76, s * 0.44);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Eye + jagged white grin
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(s * 0.45, -s * 0.06, s * 0.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(s * 0.3, s * 0.28);
      ctx.lineTo(s * 0.42, s * 0.14);
      ctx.lineTo(s * 0.54, s * 0.28);
      ctx.lineTo(s * 0.66, s * 0.14);
      ctx.lineTo(s * 0.8, s * 0.28);
      ctx.closePath();
      ctx.fill();
    } else {
      // Classic Gold Ship
      const hullGrad = ctx.createLinearGradient(-s, -s * 0.5, s, s * 0.6);
      hullGrad.addColorStop(0, '#FFE45E');
      hullGrad.addColorStop(1, '#F59E0B');
      ctx.fillStyle = hullGrad;

      ctx.beginPath();
      ctx.moveTo(s * 1.15, s * 0.18);
      ctx.lineTo(s * 0.35, -s * 0.28);
      ctx.lineTo(-s * 0.88, -s * 0.42);
      ctx.lineTo(-s * 0.65, s * 0.15);
      ctx.lineTo(-s * 0.95, s * 0.52);
      ctx.lineTo(s * 0.72, s * 0.52);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = gravity === -1 ? '#FEF08A' : '#38BDF8';
      ctx.beginPath();
      ctx.arc(s * 0.05, -s * 0.28, s * 0.34, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#071535';
      ctx.fillRect(-s * 0.12, -s * 0.42, s * 0.12, s * 0.12);
      ctx.fillRect(s * 0.08, -s * 0.42, s * 0.12, s * 0.12);
    }
  }

  ctx.restore();
}

export function drawTrailAndParticles(
  ctx: CanvasRenderingContext2D,
  trail: TrailPoint[],
  particles: Particle[],
  cameraX: number,
  groundY: number,
  scale: number,
  playerOffsetX: number
) {
  // Trail
  for (let i = 0; i < trail.length; i++) {
    const pt = trail[i];
    if (pt.alpha <= 0.01) continue;
    const sx = playerOffsetX + (pt.x - cameraX) * scale;
    const sy = groundY + pt.y * scale;
    const r = (pt.mode === 'SHIP' ? 7 : 10) * scale * pt.alpha;
    ctx.save();
    ctx.globalAlpha = pt.alpha * 0.55;
    ctx.fillStyle = pt.color;
    if (pt.mode === 'SHIP') {
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
    }
    ctx.restore();
  }

  // Particles
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    const t = Math.max(0, p.life / p.maxLife);
    const sx = playerOffsetX + (p.x - cameraX) * scale;
    const sy = groundY + p.y * scale;
    const sz = p.size * scale * (0.4 + 0.6 * t);

    ctx.save();
    ctx.globalAlpha = t;
    ctx.translate(sx, sy);
    ctx.rotate(p.rotation);
    ctx.fillStyle = p.color;

    if (p.shape === 'circle') {
      ctx.beginPath();
      ctx.arc(0, 0, sz / 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.shape === 'triangle') {
      ctx.beginPath();
      ctx.moveTo(0, -sz / 2);
      ctx.lineTo(sz / 2, sz / 2);
      ctx.lineTo(-sz / 2, sz / 2);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(-sz / 2, -sz / 2, sz, sz);
    }
    ctx.restore();
  }
}

export function drawCheckpointCrystal(
  ctx: CanvasRenderingContext2D,
  screenX: number,
  screenY: number,
  scale: number,
  time: number,
  isLatest: boolean
) {
  const bob = Math.sin(time * 4.5 + screenX * 0.02) * 5 * scale;
  const r = (isLatest ? 16 : 12) * scale;
  const cy = screenY + bob;

  ctx.save();
  ctx.translate(screenX, cy);

  // Soft green aura
  const aura = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.9);
  aura.addColorStop(0, isLatest ? 'rgba(74, 222, 128, 0.55)' : 'rgba(74, 222, 128, 0.28)');
  aura.addColorStop(1, 'rgba(74, 222, 128, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.9, 0, Math.PI * 2);
  ctx.fill();

  // Outer emerald diamond crystal
  ctx.fillStyle = isLatest ? '#4ADE80' : '#22C55E';
  ctx.strokeStyle = '#052E16';
  ctx.lineWidth = Math.max(2, 2.5 * scale);
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.25);
  ctx.lineTo(r * 0.9, 0);
  ctx.lineTo(0, r * 1.25);
  ctx.lineTo(-r * 0.9, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner bright highlight facet
  ctx.fillStyle = '#DCFCE7';
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.85);
  ctx.lineTo(r * 0.35, -r * 0.05);
  ctx.lineTo(0, r * 0.25);
  ctx.lineTo(-r * 0.45, -r * 0.05);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}
