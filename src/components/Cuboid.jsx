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

  // 1. Wood grain lines running vertically - Increased density and micro-detail
  const grains = Math.round(w * 0.06); // Denser grains
  for (let i = 0; i < grains; i++) {
    let x = Math.random() * w;
    const dk = Math.random() > 0.4;
    const a = dk ? Math.random() * 0.18 + 0.05 : Math.random() * 0.1 + 0.02;
    const r = dk ? 90 : 140, g2 = dk ? 60 : 110, b = dk ? 30 : 70;
    ctx.strokeStyle = `rgba(${r},${g2},${b},${a})`;
    ctx.lineWidth = Math.random() * 2.5 + 0.4; // Slightly thinner, more refined
    ctx.beginPath();
    ctx.moveTo(x, 0);
    // More segments for organic flow
    for (let j = 1; j <= 24; j++) { 
      x += (Math.random() - 0.5) * 12; 
      ctx.lineTo(x, (h * j) / 24); 
    }
    ctx.stroke();
  }

  // 2. Fine pore dots for wood texture - Significantly increased density for "texture" feel
  const dots = Math.round(w * h * 0.0025);
  for (let i = 0; i < dots; i++) {
    const s = Math.random() * 1.5 + 0.5;
    ctx.fillStyle = `rgba(25,12,5,${Math.random() * 0.04})`;
    ctx.fillRect(Math.random() * w, Math.random() * h, s, s);
  }

  // 3. Wood knots / irregularities (Subtle dark patches)
  const knots = Math.round(w * h * 0.000005);
  for (let i = 0; i < knots; i++) {
    const kx = Math.random() * w;
    const ky = Math.random() * h;
    const kw = Math.random() * 40 + 20;
    const kh = Math.random() * 80 + 40;
    const kg = ctx.createRadialGradient(kx, ky, 0, kx, ky, kw);
    kg.addColorStop(0, 'rgba(40,20,10,0.15)');
    kg.addColorStop(1, 'rgba(40,20,10,0)');
    ctx.fillStyle = kg;
    ctx.save();
    ctx.translate(kx, ky);
    ctx.rotate(Math.random() * Math.PI);
    ctx.scale(1, 2); // Elongated knots
    ctx.fillRect(-kw, -kw, kw*2, kw*2);
    ctx.restore();
  }

  // 4. Horizontal tonal bands for natural wood color variation
  const bands = Math.round(h * 0.003);
  for (let i = 0; i < bands; i++) {
    const y = Math.random() * h;
    const hg = ctx.createLinearGradient(0, y - 8, 0, y + 12);
    const light = Math.random() > 0.5;
    hg.addColorStop(0, 'rgba(0,0,0,0)');
    hg.addColorStop(0.5, light ? `rgba(210,170,120,${Math.random() * 0.06})` : `rgba(70,40,15,${Math.random() * 0.05})`);
    hg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hg;
    ctx.fillRect(0, y - 8, w, 20);
  }

  // 5. Overall micro-noise for "wood surface" feel
  ctx.save();
  ctx.globalCompositeOperation = 'overlay';
  for (let i = 0; i < 5000; i++) {
    const nx = Math.random() * w, ny = Math.random() * h;
    const na = Math.random() * 0.03;
    ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${na})` : `rgba(0,0,0,0.02)`;
    ctx.fillRect(nx, ny, 1, 1);
  }
  ctx.restore();
}

function setInk(ctx) {
  ctx.fillStyle = '#000';
  ctx.shadowColor = 'transparent';
  ctx.shadowOffsetY = 0;
  ctx.shadowBlur = 0;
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
      return (w.width || 0) * (fontSize / baseFontSize);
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
      w.draw(ctx, currentX + wordWidths[i] / 2, y, fontSize / baseFontSize);
    }
    currentX += wordWidths[i] + gap;
  });
}

function getMaterials() {
  console.log("Cuboid: getMaterials calling...");
  if (g_materials) return { main: g_materials, cap: g_blackCapMat };

  const fH = '"Nippo Variable", sans-serif';
  const fB = '"Sharpie Variable", sans-serif';
  const f = fB;

  // ─── Poster geometry ───
  const LW = 1800;   // left face width
  const FW = 3000;   // front face width
  const RW = 1800;   // right face width
  const PW = LW + FW + RW;  // 6600 total
  const PH = 6600;   // Improved height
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
  c.font = `900 32px ${fB}`;
  c.fillText('Gupta Woods & Interiors', 40, 70);
  c.fillText('Custom Furniture', 40, 110);
  c.fillText('Premium Interiors', 40, 150);

  // 08-1994, EST. (Updated from Bigpicture start date)
  c.font = `900 130px ${fH}`;
  c.fillText('08-1994, EST.', 40, 600);

  // GUPTA WOODS (Replacing BIGPICTURE)
  const lb = 280;
  c.font = `900 ${lb}px ${fH}`;
  try { c.letterSpacing = '-10px'; } catch (_) {}
  const biY = 850;
  c.fillText('GUPTA', 40, biY);
  c.fillText('WOODS', 40, biY + 280);
  try { c.letterSpacing = '0px'; } catch (_) {}

  // CRAFTED with oval ring
  c.font = `900 100px ${fB}`;
  const plW = c.measureText('CRAFTED').width;
  c.fillText('CRAFTED', 450, 1450);
  drawOval(c, 450 + plW / 2, 1450 - 35, plW / 2 + 50, 75, 3.5);

  // Body paragraph (Updated for Gupta Woods)
  c.font = `900 36px ${fB}`; // Bolder as requested
  clearShadow(c);
  c.fillStyle = '#000'; // Black as requested
  wrapText(c, 'The timeless warmth of wood meets architectural precision. Gupta Woods & Interiors creates living spaces that resonate with natural elegance and bespoke craftsmanship.', 100, 1750, LW - 300, 52);
  wrapText(c, 'From heritage-inspired furniture to modern minimalist interiors, every piece is a testament to quality. We transform raw timber into soulful environments.', 100, 2020, LW - 300, 52);
  setInk(c);

  // Bottom box with company info
  const bxT = 2300, bxH = 260, bxW = 1000;
  c.strokeStyle = '#000';
  c.lineWidth = 4; // Bolder border
  c.strokeRect(40, bxT, bxW, bxH);
  c.beginPath(); c.moveTo(130, bxT); c.lineTo(130, bxT + bxH); c.stroke();
  c.beginPath(); c.moveTo(40, bxT + bxH / 1.5); c.lineTo(40 + bxW, bxT + bxH / 1.5); c.stroke();

  c.save();
  c.translate(88, bxT + bxH / 1.5); c.rotate(-Math.PI / 2);
  c.font = `900 24px ${fB}`; c.textAlign = 'center';
  c.fillText('\u00A9GUPTA', 0, 8);
  c.restore();

  c.textAlign = 'left';
  c.font = `900 24px ${fB}`;
  clearShadow(c);
  c.fillStyle = '#000';
  c.fillText('INTERIOR DESIGN SPECIALIZING', 158, bxT + 45);
  c.fillText('IN BESPOKE FURNITURE, SPATIAL', 158, bxT + 80);
  c.fillText('PLANNING, AND LUXURY HOMES', 158, bxT + 115);
  setInk(c);
  c.font = `900 32px ${fB}`;
  c.fillText('GUPTA WOODS & INTERIORS', 158, bxT + bxH - 35);
  c.textAlign = 'right';
  c.font = `900 32px ${fB}`;
  c.fillText('94', 40 + bxW - 20, bxT + bxH - 35);
  c.textAlign = 'left';

  /* ═══════════════════════════════════════════
     FRONT ZONE  (x: 1800 → 4800)
  ═══════════════════════════════════════════ */

  // ─── Header bar ───
  c.font = `900 36px ${fB}`;
  c.fillText('Luxury_Woods', FX + 400, 100);
  c.fillText('Bespoke_Interiors', FX + 1850, 100);

  // New Delhi, India + globe
  drawGlobe(c, FX + 2660, 90, 42, 2.5);
  c.textAlign = 'right';
  c.font = `900 36px ${fB}`;
  c.fillText('New Delhi, India', FX + FW - 60, 100);
  c.textAlign = 'left';

  // Address block (dashed border)
  c.save();
  clearShadow(c);
  c.setLineDash([8, 6]);
  c.strokeStyle = '#000';
  c.lineWidth = 2;
  c.strokeRect(FX + 620, 140, 860, 130);
  c.restore();
  setInk(c);
  c.font = `900 28px ${fB}`;
  c.textAlign = 'center';
  clearShadow(c);
  c.fillStyle = '#000';
  c.fillText('BLOCK 4, DEFENCE COLONY', FX + 1050, 175);
  c.fillText('New Delhi, 110024', FX + 1050, 210);
  c.fillText('Republic of India', FX + 1050, 245);
  setInk(c);
  c.textAlign = 'left';

  // ─── Right-side info panel (positioned near front-right edge) ───
  drawGlobe(c, FX + 2150, 200, 55, 2.5);
  c.textAlign = 'right';
  c.font = `900 30px ${fB}`;
  c.fillStyle = '#000';
  c.fillText('Gupta Woods & Interiors', FX + FW - 80, 200);
  c.fillText('Design. Build.', FX + FW - 80, 235);
  c.fillText('Inhabit.', FX + FW - 80, 270);
  c.textAlign = 'left';

  // Manifesto paragraph
  c.font = `900 32px ${fB}`;
  clearShadow(c);
  c.fillStyle = '#000';
  wrapText(c, 'Natural textures define our design philosophy. We merge architectural integrity with soulful craftsmanship to build spaces that feel like home. Every grain tells a unique story.', FX + 2100, 380, 800, 50);
  setInk(c);

  // Korean text + brand line
  c.font = `700 48px ${f}`;
  c.fillText('GUPTA WOODS & INTERIORS', FX + 2150, 950);
  c.font = `500 28px ${f}`;
  c.fillText('WE CRAFT EXTRAORDINARY WOODEN SPACES AND', FX + 2150, 1000);
  c.fillText('BESPOKE FURNITURE ADAPTED TO YOUR LIFESTYLE', FX + 2150, 1040);

  // ─── PEOPLE ─── (left-aligned, large, Bold Sharpie for body)
  const bigH = `900 380px ${fH}`;
  const sub = `900 44px ${fB}`;

  c.font = bigH;
  try { c.letterSpacing = '-10px'; } catch (_) {}
  c.fillText('PEOPLE', FX + 700, 800);
  try { c.letterSpacing = '0px'; } catch (_) {}

  c.font = sub;
  c.textAlign = 'center';
  c.fillText('WE SPECIALIZE \u00B7 WOODWORK \u00B7 SPATIAL', FX + 1500, 890);
  c.fillText('DESIGN \u00B7 ARCHITECTURAL BESPOKE', FX + 1500, 940);
  c.textAlign = 'left';

  // ─── BRAND ───
  c.font = bigH;
  try { c.letterSpacing = '-10px'; } catch (_) {}
  c.fillText('BRAND', FX + 750, 1350);
  try { c.letterSpacing = '0px'; } catch (_) {}

  c.font = sub;
  c.textAlign = 'center';
  c.fillText('WE WELCOME CREATING NEW SPACES', FX + 1500, 1440);
  c.fillText('AND SHARING THEM WITH YOU', FX + 1500, 1490);
  c.textAlign = 'left';

  // ─── PLEASURE ───
  c.font = bigH;
  try { c.letterSpacing = '-10px'; } catch (_) {}
  c.fillText('PLEASURE', FX + 500, 1950);
  try { c.letterSpacing = '0px'; } catch (_) {}

  c.font = sub;
  c.textAlign = 'center';
  c.fillText('WE SHARE OUR PASSION', FX + 1500, 2050);
  c.textAlign = 'left';

  // PLEASE · SCROLL · DOWN
  c.font = `900 32px ${fB}`;
  c.fillStyle = '#000';
  c.textAlign = 'center';
  c.fillText('PLEASE \u00B7 SCROLL \u00B7 DOWN', FX + 1500, 2200);
  setInk(c);
  c.textAlign = 'left';

  // ─── Stars (Straight Line, Increased Count) ───
  const starY = 2350;
  const starCount = 11;
  const starPadding = 250;
  const starWidth = FW - starPadding * 2;
  for (let i = 0; i < starCount; i++) {
    const sx = FX + starPadding + (i / (starCount - 1)) * starWidth;
    drawStar4(c, sx, starY, 28, 7);
  }

  // [01-N INTRODUCTION]
  c.font = `900 38px ${fB}`;
  c.fillStyle = '#000';
  c.textAlign = 'center';
  c.fillText('[01-N INTRODUCTION]', FX + 1500, 2550);
  setInk(c);
  c.textAlign = 'left';

  // ─── TEXT WALL ───
  const tw = `900 220px ${fB}`;
  c.font = tw;
  try { c.letterSpacing = '-4px'; } catch (e) {}

  let yB = 3200;
  const padding = 100;
  const targetW = FW - 2 * padding;
  const startX = FX + padding;
  const baseF = 205;

  const globeIcon = { width: 180, draw: (ctx, x, y, s=1) => drawGlobe(ctx, x, y - 65*s, 85*s, 4*s) };
  const ovalComes = { width: 820, draw: (ctx, x, y, s=1) => {
    ctx.save();
    const word = 'COMES'; 
    ctx.font = `900 ${205*s}px ${fB}`;
    const w = ctx.measureText(word).width;
    ctx.fillText(word, x - w/2, y);
    drawOval(ctx, x, y - 75*s, w/2 + 80*s, 110*s, 5*s);
    ctx.restore();
  }};
  const checkerIcon = { width: 260, draw: (ctx, x, y, s=1) => drawChecker(ctx, x - 130*s, y - 190*s, 26*s, 10, 8) };
  const smallText = { width: 300, draw: (ctx, x, y, s=1) => {
    ctx.save();
    ctx.font = `900 ${32*s}px ${fB}`;
    ctx.fillText('ADVERTISEMENTS', x - 150*s, y - 80*s);
    ctx.fillText('GUPTA WOODS', x - 150*s, y - 40*s);
    ctx.fillText('ARCHITECTURAL', x - 150*s, y);
    ctx.restore();
  }};
  const infinityIcon = { width: 220, draw: (ctx, x, y, s=1) => {
    ctx.save();
    ctx.strokeStyle = '#000'; ctx.lineWidth = 14 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const r = 45 * s;
    const dy = -85 * s;
    ctx.arc(x - r, y + dy, r, 0.5 * Math.PI, 1.5 * Math.PI);
    ctx.arc(x + r, y + dy, r, 1.5 * Math.PI, 0.5 * Math.PI);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }};

  drawJustifiedLine(c, ['WE', 'CRAFT', 'YOUR', 'DREAM', 'HOMES'], startX, yB, targetW, baseF);
  yB += 280;
  drawJustifiedLine(c, ['EVERY', 'PLANK', 'IS', globeIcon, 'LEGACY'], startX, yB, targetW, baseF);
  yB += 280;
  drawJustifiedLine(c, ['NATURAL', 'WOOD', ovalComes, 'ALIVE', 'IN', 'SPACES'], startX, yB, targetW, baseF);
  yB += 280;
  drawJustifiedLine(c, ['PRECISION', 'MEETS', 'ART', 'WITH', checkerIcon], startX, yB, targetW, baseF);
  yB += 280;
  drawJustifiedLine(c, ['SOUL', smallText, 'INTO', 'EVERY', 'GRAIN'], startX, yB, targetW, baseF);
  yB += 280;
  drawJustifiedLine(c, ['TRADITION', 'STYLE', 'GRACE'], startX, yB, targetW, baseF);
  yB += 280;
  drawJustifiedLine(c, ['LUXURY', 'WARMTH', 'LIFE', infinityIcon, 'PEOPLE'], startX, yB, targetW, baseF);
  
  try { c.letterSpacing = '0px'; } catch (e) {}

  /* ═══════════════════════════════════════════
     RIGHT ZONE  (x: 4800 → 6600)
     Content that bleeds from front or adds
     visual continuity on the right face.
  ═══════════════════════════════════════════ */

  // Continuation of the Seoul/Korea header
  drawGlobe(c, RX + 100, 90, 42, 2.5);
  c.font = `600 36px ${f}`;
  c.fillText('New Delhi, India', RX + 180, 100);

  // Faint branding text for visual continuity
  c.font = `500 30px ${f}`;
  clearShadow(c);
  c.fillStyle = '#bbb';
  c.fillText('Gupta woods & interiors', RX + 100, 300);
  c.fillText('We craft your spaces', RX + 100, 340);
  c.fillStyle = '#ddd';
  c.font = `700 120px ${f}`;
  c.fillText('GUPTA', RX + 200, 800);
  c.font = `400 32px ${f}`;
  c.fillStyle = '#ccc';
  wrapText(c, 'FURNITURE \u00B7 INTERIOR DESIGN \u00B7 SPATIAL DESIGN \u00B7 CUSTOM CRAFTSMANSHIP', RX + 100, 1000, RW - 200, 48);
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
    envMapIntensity: 1.2,
    transparent: true,
    opacity: 1
  });

  return { main: g_materials, cap: g_blackCapMat };
}



function Face({ map, position, rotation, args, opacity = 1 }) {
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
        opacity={opacity}
      />
    </mesh>
  );
}

/* ════════════════════════════════════════════════════════
   CUBOID COMPONENT (shape + animation unchanged)
════════════════════════════════════════════════════════ */

export default function Cuboid() {
  const meshRef = useRef();
  const progress = useScrollStore((s) => s.progress) || 0;
  const { main: materials, cap: blackCapMat } = getMaterials();

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    const progress = useScrollStore.getState().progress || 0;

    const targetRotY = 38 * (1 - Math.min(progress, 1)) * (Math.PI / 180);
    // Limit scale to 1.35 to avoid cutting off edges on small viewports
    const targetScale = 1.0 + Math.min(progress, 0.9) * 0.35;
    // Move up until bottom (targetPosY - 3.3) is at screen center (0).
    // Apply a slight power curve to keep it lower for longer initially
    const targetPosY = progress > 1.0 ? 50 : -3.3 + Math.pow(progress, 1.2) * 6.6; 
    
    meshRef.current.rotation.y = MathUtils.damp(meshRef.current.rotation.y, targetRotY, 5.5, delta);
    meshRef.current.position.y = MathUtils.damp(meshRef.current.position.y, targetPosY, 5.5, delta);
    meshRef.current.scale.setScalar(MathUtils.damp(meshRef.current.scale.x, targetScale, 5.5, delta));
  });

  const isVisible = progress <= 1.05;
  const opacity = progress < 0.9 ? 1 : Math.max(0, Math.min(1, (1.0 - progress) / 0.1));

  return (
    <group ref={meshRef} visible={isVisible}>
      {/* Main Cuboid Body (Rounded Corners, Paper/Wood Texture) */}
      {/* Main Cuboid Body (Rounded Corners, Paper/Wood Texture) */}
      <RoundedBox
        args={[3.0, 6.6, 1.8]}
        position={[0, -0.025, 0]}
        radius={0.2} // Subtle rounding as requested ("a bit rounded")
        smoothness={10}
        castShadow
      >
        <meshStandardMaterial 
          color="#8d5524" 
          roughness={0.8} 
          metalness={0.1} 
          transparent 
          opacity={opacity} 
        />
      </RoundedBox>

      {/* Face Text/Art Overlays (Reverted to stable planes) */}
      <group position={[0, -0.025, 0]}>
        {/* Front - slightly narrower to show body rounding */}
        <Face map={materials.textures.front} position={[0, 0, 0.901]} args={[2.92, 6.52]} opacity={opacity} />
        {/* Left */}
        <Face map={materials.textures.left} position={[-1.501, 0, 0]} rotation={[0, -Math.PI / 2, 0]} args={[1.72, 6.52]} opacity={opacity} />
        {/* Right */}
        <Face map={materials.textures.right} position={[1.501, 0, 0]} rotation={[0, Math.PI / 2, 0]} args={[1.72, 6.52]} opacity={opacity} />
      </group>

      {/* Metallic Cap (RoundedBox for seamless premium feel) */}
      <group position={[0, 3.3, 0]}>
         <RoundedBox
            args={[3.08, 0.3, 1.88]}
            position={[0, -0.15, 0]}
            radius={0.05} // Subtle rounding
            smoothness={8}
         >
            <meshStandardMaterial {...blackCapMat} opacity={opacity} transparent />
         </RoundedBox>
      </group>
    </group>
  );
}
