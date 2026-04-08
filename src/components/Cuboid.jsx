import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, MeshStandardMaterial, MathUtils } from 'three';
import * as THREE from 'three';
import { RoundedBox, useTexture } from '@react-three/drei';
import useScrollStore from '../store/scrollStore';

/* ════════════════════════════════════════════════════════
   DRAWING HELPERS
════════════════════════════════════════════════════════ */

function drawPaper(ctx, w, h) {
  // Rich premium walnut wood base
  ctx.fillStyle = '#8d5524';
  ctx.fillRect(0, 0, w, h);

  // Deep warm gradient for rich luminosity
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, 'rgba(150,110,70,0.3)');
  g.addColorStop(0.5, 'rgba(100,60,30,0.2)');
  g.addColorStop(1, 'rgba(60,35,15,0.4)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Wood grain lines running vertically
  const grains = Math.round(w * 0.035);
  for (let i = 0; i < grains; i++) {
    let x = Math.random() * w;
    const dk = Math.random() > 0.4;
    const a = dk ? Math.random() * 0.15 + 0.05 : Math.random() * 0.08 + 0.02;
    const r = dk ? 110 : 160, g2 = dk ? 80 : 130, b = dk ? 40 : 90;
    ctx.strokeStyle = `rgba(${r},${g2},${b},${a})`;
    ctx.lineWidth = Math.random() * 3.0 + 0.5;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    for (let j = 1; j <= 16; j++) { x += (Math.random() - 0.5) * 14; ctx.lineTo(x, (h * j) / 16); }
    ctx.stroke();
  }

  // Wood ring arcs — More prominent and organic
  const rings = Math.round(Math.max(w, h) * 0.015);
  for (let i = 0; i < rings; i++) {
    const cx = Math.random() * w * 1.6 - (w * 0.3);
    const cy = Math.random() * h * 1.6 - (h * 0.3);
    const radius = Math.random() * 1200 + 100;
    const startAngle = Math.random() * Math.PI * 2;
    const sweep = Math.random() * 2.2 + 0.5;
    const dk = Math.random() > 0.45;
    const alpha = dk ? Math.random() * 0.16 + 0.06 : Math.random() * 0.08 + 0.02;
    ctx.strokeStyle = dk ? `rgba(45,25,12,${alpha})` : `rgba(160,120,80,${alpha})`;
    ctx.lineWidth = Math.random() * 4.4 + 1.0;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, startAngle, startAngle + sweep);
    ctx.stroke();
  }

  // Fine pore dots for wood texture
  const dots = Math.round(w * h * 0.0012);
  for (let i = 0; i < dots; i++) {
    ctx.fillStyle = `rgba(30,15,5,${Math.random() * 0.03})`;
    ctx.fillRect(Math.random() * w, Math.random() * h, 1, 1);
  }

  // Horizontal tonal bands for natural wood color variation
  const bands = Math.round(h * 0.002);
  for (let i = 0; i < bands; i++) {
    const y = Math.random() * h;
    const hg = ctx.createLinearGradient(0, y - 4, 0, y + 6);
    const light = Math.random() > 0.5;
    hg.addColorStop(0, 'rgba(0,0,0,0)');
    hg.addColorStop(0.5, light ? `rgba(200,160,110,${Math.random() * 0.05})` : `rgba(80,50,20,${Math.random() * 0.04})`);
    hg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hg;
    ctx.fillRect(0, y - 4, w, 10);
  }
}

function setInk(ctx) {
  ctx.fillStyle = '#1c1c1c';
  ctx.shadowColor = 'rgba(255,255,255,0.6)';
  ctx.shadowOffsetY = 2.5;
  ctx.shadowOffsetX = 0;
  ctx.shadowBlur = 1.0;
}
function clearShadow(ctx) {
  ctx.shadowColor = 'transparent';
  ctx.shadowOffsetY = 0;
  ctx.shadowBlur = 0;
}

function drawGlobe(ctx, cx, cy, r, lw = 2.5) {
  ctx.save();
  setInk(ctx);
  ctx.strokeStyle = ctx.fillStyle;
  ctx.lineWidth = lw;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  [-0.65, -0.35, 0, 0.35, 0.65].forEach(f => {
    const ly = cy + r * f, hw = Math.sqrt(Math.max(0, r * r - (r * f) ** 2));
    ctx.beginPath(); ctx.moveTo(cx - hw, ly); ctx.lineTo(cx + hw, ly); ctx.stroke();
  });
  ctx.beginPath(); ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r); ctx.stroke();
  [-0.52, 0.52].forEach(xf => {
    ctx.save(); ctx.translate(cx + xf * r, cy); ctx.scale(0.48, 1);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  });
  ctx.restore();
}

function drawSmiley(ctx, cx, cy, r, lw) {
  ctx.save();
  setInk(ctx);
  ctx.strokeStyle = ctx.fillStyle;
  ctx.lineWidth = lw;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  const er = r * 0.1;
  ctx.beginPath(); ctx.arc(cx - r * 0.3, cy - r * 0.2, er, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + r * 0.3, cy - r * 0.2, er, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = lw * 0.75;
  ctx.beginPath(); ctx.arc(cx, cy + r * 0.05, r * 0.5, 0.18, Math.PI - 0.18); ctx.stroke();
  ctx.restore();
}

function drawChecker(ctx, x, y, cell, cols, rows) {
  ctx.save();
  setInk(ctx);
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      if ((r + c) % 2 === 0) ctx.fillRect(x + c * cell, y + r * cell, cell, cell);
  ctx.restore();
}

function drawOval(ctx, cx, cy, rx, ry, lw = 4) {
  ctx.save();
  setInk(ctx);
  ctx.strokeStyle = ctx.fillStyle;
  ctx.lineWidth = lw;
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

/** 4-pointed sparkle star drawn via canvas path */
function drawStar4(ctx, cx, cy, outer, inner) {
  ctx.save();
  setInk(ctx);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const r = i % 2 === 0 ? outer : inner;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '';
  for (let n = 0; n < words.length; n++) {
    const test = line + words[n] + ' ';
    if (ctx.measureText(test).width > maxW && n > 0) {
      ctx.fillText(line.trim(), x, y);
      line = words[n] + ' ';
      y += lineH;
    } else line = test;
  }
  ctx.fillText(line.trim(), x, y);
  return y;
}

/* ════════════════════════════════════════════════════════
   GLOBAL MATERIAL CACHE (survives React StrictMode)
════════════════════════════════════════════════════════ */
let g_materials = null;
let g_blackCapMat = null;

if (import.meta.hot) {
  import.meta.hot.accept(() => { g_materials = null; g_blackCapMat = null; });
}

/* ════════════════════════════════════════════════════════
   MASTER POSTER → FACE TEXTURE SYSTEM

   One continuous canvas wrapping:
     LEFT (1800px) → FRONT (3000px) → RIGHT (1800px)

   Text is drawn at absolute poster coordinates.
   Each cuboid face extracts its slice.
════════════════════════════════════════════════════════ */
function drawJustifiedLine(ctx, words, x, y, width, baseFontSize) {
  const f = '"Nippo Variable", "Inter Tight", "Arial Narrow", Helvetica, sans-serif';
  const minGap = baseFontSize * 0.25; // Ensure at least 25% of font size as gap
  
  let fontSize = baseFontSize;
  let wordWidths, totalSpace, gap;

  const calculate = () => {
    ctx.font = `500 ${fontSize}px ${f}`;
    wordWidths = words.map(w => {
      if (typeof w === 'string') return ctx.measureText(w).width;
      return w.width || 0;
    });
    const totalWordWidth = wordWidths.reduce((a, b) => a + b, 0);
    totalSpace = width - totalWordWidth;
    gap = words.length > 1 ? totalSpace / (words.length - 1) : 0;
  };

  calculate();
  // Scale down if words overlap OR if gaps are too small
  while ((totalSpace < 0 || (words.length > 1 && gap < minGap)) && fontSize > 36) {
    fontSize -= 4;
    calculate();
  }
  
  let currentX = x;
  words.forEach((w, i) => {
    if (typeof w === 'string') {
      ctx.fillText(w, currentX, y);
    } else if (w.draw) {
      w.draw(ctx, currentX + (w.width || 0)/2, y, fontSize / baseFontSize);
    }
    currentX += wordWidths[i] + gap;
  });
}

function getMaterials() {
  console.log("Cuboid: getMaterials calling...");
  if (g_materials) return { main: g_materials, cap: g_blackCapMat };

  const f = '"Nippo Variable", "Inter Tight", "Arial Narrow", Helvetica, sans-serif';

  // ─── Poster geometry ───
  const LW = 1800;   // left face width
  const FW = 3000;   // front face width
  const RW = 1800;   // right face width
  const PW = LW + FW + RW;  // 6600 total
  const PH = 6600;   // Increased further to ensure last line fits
  const FX = LW;     // front zone x-offset (1800)
  const RX = LW + FW; // right zone x-offset (4800)

  // ─── 1. Create master poster ───
  const cv = document.createElement('canvas');
  cv.width = PW; cv.height = PH;
  const c = cv.getContext('2d');
  drawPaper(c, PW, PH);

  c.textBaseline = 'alphabetic';
  c.textAlign = 'left';
  setInk(c);

  /* ═══════════════════════════════════════════
     LEFT ZONE  (x: 0 → 1800)
  ═══════════════════════════════════════════ */

  // Company name (top-left corner)
  c.font = `600 32px ${f}`;
  c.fillText('Bigpicture Company', 40, 70);
  c.fillText('We share', 40, 110);
  c.fillText('Our pleasure', 40, 150);

  // 08-2018, START
  c.font = `600 130px ${f}`;
  c.fillText('08-2018, START', 40, 600);

  // BIGPICTURE with smiley replacing ©/C
  const lb = 280;
  c.font = `900 ${lb}px ${f}`;
  try { c.letterSpacing = '-10px'; } catch (_) { /* Firefox */ }
  const biW = c.measureText('BIGPI').width;
  const biY = 850;
  c.fillText('BIGPI', 40, biY);

  const smR = lb * 0.35;
  const smCX = 40 + biW + smR - 10;
  const smCY = biY - lb * 0.38;
  try { c.letterSpacing = '0px'; } catch (_) {}
  drawSmiley(c, smCX, smCY, smR, lb * 0.05);

  c.font = `900 ${lb}px ${f}`;
  try { c.letterSpacing = '-10px'; } catch (_) {}
  c.fillText('TURE', smCX + smR - 10, biY);
  try { c.letterSpacing = '0px'; } catch (_) {}

  // PLEASURE with oval ring
  c.font = `500 100px ${f}`;
  const plW = c.measureText('PLEASURE').width;
  c.fillText('PLEASURE', 450, 1450);
  drawOval(c, 450 + plW / 2, 1450 - 35, plW / 2 + 50, 75, 3.5);

  // Body paragraph
  c.font = `400 36px ${f}`;
  clearShadow(c);
  c.fillStyle = '#444';
  wrapText(c, 'The energy that BPCO translates into clients success. BPCO defines the necessary strategy looking for clients growth stages and offers creative solutions to achieve it.', 100, 1750, LW - 300, 52);
  wrapText(c, 'BPCO brought out in brand identities and campaign visuals. They leave the power of BPCO through bold, creative, and cutting-edge advertising.', 100, 2020, LW - 300, 52);
  setInk(c);

  // Bottom box with company info
  const bxT = 2300, bxH = 260, bxW = 1000;
  c.strokeStyle = '#1c1c1c';
  c.lineWidth = 3;
  c.strokeRect(40, bxT, bxW, bxH);
  c.beginPath(); c.moveTo(130, bxT); c.lineTo(130, bxT + bxH); c.stroke();
  c.beginPath(); c.moveTo(40, bxT + bxH / 1.5); c.lineTo(40 + bxW, bxT + bxH / 1.5); c.stroke();

  c.save();
  c.translate(88, bxT + bxH / 1.5); c.rotate(-Math.PI / 2);
  c.font = `600 24px ${f}`; c.textAlign = 'center';
  c.fillText('\u00A9BPCO', 0, 8);
  c.restore();

  c.textAlign = 'left';
  c.font = `500 24px ${f}`;
  clearShadow(c);
  c.fillStyle = '#444';
  c.fillText('ADVERTISING AGENCY SPECIALIZING', 158, bxT + 45);
  c.fillText('IN PLANNING, PRODUCTION, AND', 158, bxT + 80);
  c.fillText('OUTDOOR ADVERTISEMENTS', 158, bxT + 115);
  setInk(c);
  c.font = `700 32px ${f}`;
  c.fillText('BIGPICTURE COMPANY', 158, bxT + bxH - 35);
  c.textAlign = 'right';
  c.font = `600 32px ${f}`;
  c.fillText('08', 40 + bxW - 20, bxT + bxH - 35);
  c.textAlign = 'left';

  /* ═══════════════════════════════════════════
     FRONT ZONE  (x: 1800 → 4800)
  ═══════════════════════════════════════════ */

  // ─── Header bar ───
  c.font = `600 36px ${f}`;
  c.fillText('Creativity_agency', FX + 400, 100);
  c.fillText('Offline_marketing', FX + 1850, 100);

  // Seoul, Korea + globe (right edge of front → bleeds toward right zone)
  drawGlobe(c, FX + 2720, 90, 42, 2.5);
  c.textAlign = 'right';
  c.fillText('Seoul, Korea', FX + FW - 60, 100);
  c.textAlign = 'left';

  // Address block (dashed border)
  c.save();
  clearShadow(c);
  c.setLineDash([8, 6]);
  c.strokeStyle = '#555';
  c.lineWidth = 2;
  c.strokeRect(FX + 620, 140, 860, 130);
  c.restore();
  setInk(c);
  c.font = `400 28px ${f}`;
  c.textAlign = 'center';
  clearShadow(c);
  c.fillStyle = '#555';
  c.fillText('W75F', FX + 1050, 175);
  c.fillText('Itaewon-ro 20-ga-gil Yongsan', FX + 1050, 210);
  c.fillText('Republic of Korea', FX + 1050, 245);
  setInk(c);
  c.textAlign = 'left';

  // ─── Right-side info panel (positioned near front-right edge) ───
  // Globe
  drawGlobe(c, FX + 2150, 200, 55, 2.5);
  // Company name
  c.textAlign = 'right';
  c.font = `500 30px ${f}`;
  c.fillText('Bigpicture company', FX + FW - 80, 200);
  c.fillText('We share', FX + FW - 80, 235);
  c.fillText('Our pleasure', FX + FW - 80, 270);
  c.textAlign = 'left';

  // Manifesto paragraph
  c.font = `400 32px ${f}`;
  clearShadow(c);
  c.fillStyle = '#444';
  wrapText(c, 'Diversity breathe life into our existence. to embrace this, we venture beyond our familiar comfort zones, exploring greater pleasures and sharing these experiences with others through the medium of business', FX + 2100, 380, 800, 50);
  setInk(c);

  // Korean text + brand line
  c.font = `700 68px ${f}`;
  c.fillText('\uD070\uADF8\uB9BC\uCEF4\uD37C\uB2C8', FX + 2250, 950);
  c.font = `500 28px ${f}`;
  c.fillText('WE SPECIALIZE IN CREATING DISTINCTIVE BRAND', FX + 2150, 1000);
  c.fillText('IDENTITIES THAT MAKE BUSINESSES SHINE', FX + 2150, 1040);

  // ─── PEOPLE ─── (left-aligned, large)
  const bigH = `900 380px ${f}`;
  const sub = `500 44px ${f}`;

  c.font = bigH;
  try { c.letterSpacing = '-10px'; } catch (_) {}
  c.fillText('PEOPLE', FX + 700, 600);
  try { c.letterSpacing = '0px'; } catch (_) {}

  c.font = sub;
  c.textAlign = 'center';
  c.fillText('WE SPECIALIZE \u00B7 PLANNING \u00B7 OUTDOOR', FX + 1500, 690);
  c.fillText('ADVERTISING \u00B7 PROMOTION EVENT', FX + 1500, 740);
  c.textAlign = 'left';

  // ─── BRAND ───
  c.font = bigH;
  try { c.letterSpacing = '-10px'; } catch (_) {}
  c.fillText('BRAND', FX + 750, 1150);
  try { c.letterSpacing = '0px'; } catch (_) {}

  c.font = sub;
  c.textAlign = 'center';
  c.fillText('WE WELCOME CREATING NEW IDEAS', FX + 1500, 1240);
  c.fillText('AND SHARING THEM WITH PEOPLE', FX + 1500, 1290);
  c.textAlign = 'left';

  // ─── PLEASURE ───
  c.font = bigH;
  try { c.letterSpacing = '-10px'; } catch (_) {}
  c.fillText('PLEASURE', FX + 500, 1750);
  try { c.letterSpacing = '0px'; } catch (_) {}

  c.font = sub;
  c.textAlign = 'center';
  c.fillText('WE SHARE OUR PLEASURE', FX + 1500, 1850);
  c.textAlign = 'left';

  // PLEASE · SCROLL · DOWN
  c.font = `400 32px ${f}`;
  clearShadow(c);
  c.fillStyle = '#666';
  c.textAlign = 'center';
  c.fillText('PLEASE \u00B7 SCROLL \u00B7 DOWN', FX + 1500, 2080);
  setInk(c);
  c.textAlign = 'left';

  // ─── 4-pointed sparkle stars ───
  const stars = [
    [FX + 520, 2200, 28, 7], [FX + 880, 2265, 22, 5],
    [FX + 1180, 2185, 32, 8], [FX + 1550, 2250, 26, 6],
    [FX + 1920, 2195, 30, 7], [FX + 2300, 2260, 24, 6],
    [FX + 2650, 2210, 28, 7],
  ];
  stars.forEach(([sx, sy, o, i]) => drawStar4(c, sx, sy, o, i));

  // [01-N INTRODUCTION] section label
  c.font = `500 38px ${f}`;
  clearShadow(c);
  c.fillStyle = '#888';
  c.textAlign = 'center';
  c.fillText('[01-N INTRODUCTION]', FX + 1500, 2420);
  setInk(c);
  c.textAlign = 'left';

  // ─── TEXT WALL (using absolute tightly packed grid mapping) ───
  const tw = `500 220px ${f}`;
  c.font = tw;
  try { c.letterSpacing = '-4px'; } catch (e) {}

  let yB = 3000;
  const padding = 100; // Slightly less padding for more impact
  const targetW = FW - 2 * padding;
  const startX = FX + padding;
  const baseF = 205; // Slightly smaller base to help fit

  // Helper objects for drawJustifiedLine (with scale support)
  const globeIcon = { width: 180, draw: (ctx, x, y, s=1) => drawGlobe(ctx, x, y - 65*s, 85*s, 3.5*s) };
  const ovalComes = { width: 680, draw: (ctx, x, y, s=1) => {
    const word = 'COMES'; const w = ctx.measureText(word).width;
    ctx.fillText(word, x - w/2, y);
    drawOval(ctx, x, y - 75*s, w/2 + 60*s, 100*s, 4.5*s);
  }};
  const checkerIcon = { width: 220, draw: (ctx, x, y, s=1) => drawChecker(ctx, x - 110*s, y - 190*s, 26*s, 10, 8) };
  const smallText = { width: 350, draw: (ctx, x, y, s=1) => {
    ctx.save();
    ctx.font = `600 ${32*s}px ${f}`; try { ctx.letterSpacing = '-1px'; } catch(e){}
    ctx.fillText('ADVERTISEMENTS', x - 175*s, y - 80*s);
    ctx.fillText('CREATIVEAGENCY', x - 175*s, y - 40*s);
    ctx.fillText('OFFLINE MARKETING', x - 175*s, y);
    ctx.restore();
  }};
  const infinityIcon = { width: 200, draw: (ctx, x, y, s=1) => {
    ctx.save();
    ctx.font = `400 ${200*s}px serif`; ctx.fillStyle = '#ddd'; clearShadow(ctx);
    ctx.fillText('\u221E', x - 100*s, y);
    ctx.restore();
  }};

  // Line 1: WE SHARE OUR PLEASURE WHEN
  drawJustifiedLine(c, ['WE', 'SHARE', 'OUR', 'PLEASURE', 'WHEN'], startX, yB, targetW, baseF);

  yB += 280; // Increased spacing for 6.6 height
  // Line 2: SOMEONE ELSE IS [GLOBE] NEEDED
  drawJustifiedLine(c, ['SOMEONE', 'ELSE', 'IS', globeIcon, 'NEEDED'], startX, yB, targetW, baseF);

  yB += 280;
  // Line 3: THAT JOY [OVAL(COMES)] BACK TO US
  drawJustifiedLine(c, ['THAT', 'JOY', ovalComes, 'BACK', 'TO', 'US'], startX, yB, targetW, baseF);

  yB += 280;
  // Line 4: AGAIN AND WE RESPECTIVE [CHECKER]
  drawJustifiedLine(c, ['AGAIN', 'AND', 'WE', 'RESPECTIVE', checkerIcon], startX, yB, targetW, baseF);

  yB += 280;
  // Line 5: WORD [SMALL_BLOCK] LIKE THESE POSITIVE
  drawJustifiedLine(c, ['WORD', smallText, 'LIKE', 'THESE', 'POSITIVE'], startX, yB, targetW, baseF);

  yB += 280;
  // Line 6: CONSIDERATION KIND SHAPE
  drawJustifiedLine(c, ['CONSIDERATION', 'KIND', 'SHAPE'], startX, yB, targetW, baseF);

  yB += 280;
  // Line 7: ENERGY HAPPY PET [INFINITY] PEOPLE
  drawJustifiedLine(c, ['ENERGY', 'HAPPY', 'PET', infinityIcon, 'PEOPLE'], startX, yB, targetW, baseF);
  
  try { c.letterSpacing = '0px'; } catch (e) {}

  /* ═══════════════════════════════════════════
     RIGHT ZONE  (x: 4800 → 6600)
     Content that bleeds from front or adds
     visual continuity on the right face.
  ═══════════════════════════════════════════ */

  // Continuation of the Seoul/Korea header
  drawGlobe(c, RX + 100, 90, 42, 2.5);
  c.font = `600 36px ${f}`;
  c.fillText('Seoul, Korea', RX + 180, 100);

  // Faint branding text for visual continuity
  c.font = `500 30px ${f}`;
  clearShadow(c);
  c.fillStyle = '#bbb';
  c.fillText('Bigpicture company', RX + 100, 300);
  c.fillText('We share Our pleasure', RX + 100, 340);
  c.fillStyle = '#ddd';
  c.font = `700 120px ${f}`;
  c.fillText('BPCO', RX + 200, 800);
  c.font = `400 32px ${f}`;
  c.fillStyle = '#ccc';
  wrapText(c, 'PLANNING \u00B7 OUTDOOR ADVERTISING \u00B7 PROMOTION EVENT \u00B7 CREATIVE AGENCY', RX + 100, 1000, RW - 200, 48);
  setInk(c);

  /* ═══════════════════════════════════════════
     2. EXTRACT FACE TEXTURES USING NATIVE UV MAPPING
  ═══════════════════════════════════════════ */

  const leftTex = new CanvasTexture(cv);
  leftTex.repeat.set(LW / PW, 1);
  leftTex.offset.set(0, 0);
  leftTex.needsUpdate = true;

  const frontTex = new CanvasTexture(cv);
  frontTex.repeat.set(FW / PW, 1);
  frontTex.offset.set(FX / PW, 0);
  frontTex.needsUpdate = true;
  
  const rightTex = new CanvasTexture(cv);
  rightTex.repeat.set(RW / PW, 1);
  rightTex.offset.set(RX / PW, 0);
  rightTex.needsUpdate = true;

  // Blank face (top/bottom/back)
  const cvB = document.createElement('canvas');
  cvB.width = 64; cvB.height = 64;
  const cb = cvB.getContext('2d');
  cb.fillStyle = '#8d5524';
  cb.fillRect(0, 0, 64, 64);
  const blankTex = new CanvasTexture(cvB);

  /* ═══════════════════════════════════════════
     3. ASSEMBLE MATERIALS
     BoxGeometry face order:
       0: +X (Right)  1: -X (Left)
       2: +Y (Top)    3: -Y (Bottom)
       4: +Z (Front)  5: -Z (Back)
  ═══════════════════════════════════════════ */

  g_materials = {
    textures: {
      left: leftTex,
      front: frontTex,
      right: rightTex,
      blank: blankTex
    }
  };
  
  g_blackCapMat = new MeshStandardMaterial({ 
    color: '#121212', 
    roughness: 0.15, 
    metalness: 1.0,
    envMapIntensity: 1.2
  });

  return { main: g_materials, cap: g_blackCapMat };
}



function Face({ map, position, rotation, args }) {
  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={args} />
      <meshStandardMaterial 
        map={map} 
        transparent 
        alphaTest={0.01} 
        roughness={0.8} 
        metalness={0.1}
        polygonOffset
        polygonOffsetFactor={-1}
      />
    </mesh>
  );
}

/* ════════════════════════════════════════════════════════
   CUBOID COMPONENT (shape + animation unchanged)
════════════════════════════════════════════════════════ */

export default function Cuboid() {
  const meshRef = useRef();
  const { main: materials, cap: blackCapMat } = getMaterials();

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    const progress = useScrollStore.getState().progress || 0;

    const targetRotY = 38 * (1 - progress) * (Math.PI / 180);
    // Limit scale to 1.35 to avoid cutting off edges on small viewports
    const targetScale = 1.0 + Math.min(progress, 0.9) * 0.35;
    // Start with top edge at screen center (y=0). Since height is 6.6, center is at -3.3
    const targetPosY = -3.3 + progress * 5.8;

    meshRef.current.rotation.y = MathUtils.damp(meshRef.current.rotation.y, targetRotY, 5.5, delta);
    meshRef.current.position.y = MathUtils.damp(meshRef.current.position.y, targetPosY, 5.5, delta);
    meshRef.current.scale.x = MathUtils.damp(meshRef.current.scale.x, targetScale, 5.5, delta);
    meshRef.current.scale.y = MathUtils.damp(meshRef.current.scale.y, targetScale, 5.5, delta);
    meshRef.current.scale.z = MathUtils.damp(meshRef.current.scale.z, targetScale, 5.5, delta);
  });

  return (
    <group ref={meshRef}>
      {/* Main Cuboid Body (Rounded Corners, Paper/Wood Texture) */}
      {/* Main Cuboid Body (Rounded Corners, Paper/Wood Texture) */}
      <RoundedBox
        args={[3.0, 6.6, 1.8]}
        position={[0, -0.025, 0]}
        radius={0.2} // Subtle rounding as requested ("a bit rounded")
        smoothness={10}
        castShadow
      >
        <meshStandardMaterial color="#8d5524" roughness={0.8} metalness={0.1} />
      </RoundedBox>

      {/* Face Text/Art Overlays (Reverted to stable planes) */}
      <group position={[0, -0.025, 0]}>
        {/* Front - slightly narrower to show body rounding */}
        <Face map={materials.textures.front} position={[0, 0, 0.901]} args={[2.92, 6.52]} />
        {/* Left */}
        <Face map={materials.textures.left} position={[-1.501, 0, 0]} rotation={[0, -Math.PI / 2, 0]} args={[1.72, 6.52]} />
        {/* Right */}
        <Face map={materials.textures.right} position={[1.501, 0, 0]} rotation={[0, Math.PI / 2, 0]} args={[1.72, 6.52]} />
      </group>

      {/* Metallic Cap (Standard Box for absolute sharpness) */}
      <group position={[0, 3.3, 0]}>
         <mesh position={[0, -0.15, 0]} material={blackCapMat}>
            <boxGeometry args={[3.08, 0.3, 1.88]} />
         </mesh>
      </group>
    </group>
  );
}
