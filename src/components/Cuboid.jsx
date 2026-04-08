import React, { useRef, useMemo, useEffect, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, MeshStandardMaterial, MathUtils } from 'three';
import { RoundedBox } from '@react-three/drei';
import useScrollStore from '../store/scrollStore';

/* ════════════════════════════════════════════
   WOOD & ENGRAVING CANVAS DRAWING HELPERS
════════════════════════════════════════════ */

function drawWoodBase(ctx, w, h) {
  // Rich light oak wood color
  ctx.fillStyle = '#dcbb9c';
  ctx.fillRect(0, 0, w, h);

  // Volumetric edge shadowing
  const g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, 'rgba(0,0,0,0.25)');
  g.addColorStop(0.12, 'rgba(0,0,0,0.02)');
  g.addColorStop(0.88, 'rgba(0,0,0,0.02)');
  g.addColorStop(1, 'rgba(0,0,0,0.25)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  const cx = w * 0.45;
  const cy = h * 0.45;

  ctx.lineWidth = 2.0;

  // Concentric organic rings
  for (let r = 8; r < Math.max(w, h) * 1.6; r += 8 + Math.random() * 5) {
    ctx.beginPath();
    for (let angle = 0; angle <= Math.PI * 2; angle += 0.05) {
      const noiseR = r + (Math.sin(angle * 4) * r * 0.015) + (Math.cos(angle * 7) * r * 0.008);
      const x = cx + Math.cos(angle) * noiseR * 0.35 + Math.sin(angle) * noiseR * 0.05;
      const y = cy + Math.sin(angle) * noiseR * 3.8;

      if (angle === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = `rgba(139, 90, 43, ${Math.random() * 0.15 + 0.03})`;
    ctx.stroke();
  }

  // Vertical timber grains/fibers
  for (let i = 0; i < 600; i++) {
    const x = Math.random() * w;
    ctx.beginPath();
    ctx.moveTo(x, -50);
    ctx.lineTo(x + (Math.random() - 0.5) * 18, h + 50);
    ctx.strokeStyle = `rgba(125, 78, 35, ${Math.random() * 0.06 + 0.01})`;
    ctx.stroke();
  }

  // General matte wood density dots
  for (let i = 0; i < 6000; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const alpha = Math.random() * 0.05;
    ctx.fillStyle = `rgba(0,0,0,${alpha})`;
    ctx.fillRect(x, y, 1.5, 1.5);
  }
}

function setEngravedStyle(ctx) {
  // To create an "imprinted text" look, we add a bright bottom shadow
  ctx.fillStyle = '#211510'; // darkest brown/black for the "burnt" indent
  ctx.shadowColor = 'rgba(255,255,255,0.45)'; // bright highlight for debossing
  ctx.shadowOffsetY = 2.5;
  ctx.shadowOffsetX = 0;
  ctx.shadowBlur = 1.0;
}

function drawGlobe(ctx, cx, cy, r, lw = 1.8) {
  ctx.save();
  setEngravedStyle(ctx);
  ctx.strokeStyle = ctx.fillStyle;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  const lats = [-0.65, -0.35, 0, 0.35, 0.65];
  lats.forEach((f) => {
    const lineY = cy + r * f;
    const hw = Math.sqrt(Math.max(0, r * r - (r * f) ** 2));
    ctx.beginPath();
    ctx.moveTo(cx - hw, lineY);
    ctx.lineTo(cx + hw, lineY);
    ctx.stroke();
  });

  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx, cy + r);
  ctx.stroke();

  [-0.52, 0.52].forEach((xf) => {
    ctx.save();
    ctx.translate(cx + xf * r, cy);
    ctx.scale(0.48, 1);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.restore();
    ctx.stroke();
  });
  ctx.restore();
}

function drawSmiley(ctx, cx, cy, r, lw) {
  ctx.save();
  setEngravedStyle(ctx);
  ctx.strokeStyle = ctx.fillStyle;
  ctx.lineWidth = lw;

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  const eyeR = r * 0.1;
  ctx.beginPath();
  ctx.arc(cx - r * 0.3, cy - r * 0.2, eyeR, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx + r * 0.3, cy - r * 0.2, eyeR, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineWidth = lw * 0.75;
  ctx.beginPath();
  ctx.arc(cx, cy + r * 0.05, r * 0.5, 0.18, Math.PI - 0.18);
  ctx.stroke();
  ctx.restore();
}

function drawChecker(ctx, x, y, cell, cols, rows) {
  ctx.save();
  setEngravedStyle(ctx);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if ((r + c) % 2 === 0) {
        ctx.fillRect(x + c * cell, y + r * cell, cell, cell);
      }
    }
  }
  ctx.restore();
}

function drawOval(ctx, cx, cy, rx, ry, lw = 2.5) {
  ctx.save();
  setEngravedStyle(ctx);
  ctx.strokeStyle = ctx.fillStyle;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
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
    } else {
      line = test;
    }
  }
  ctx.fillText(line.trim(), x, y);
  return y;
}

/* ════════════════════════════════════════════
   FACE TEXTURE GENERATORS
════════════════════════════════════════════ */

function buildFrontTexture(fs) {
  const W = 3000, H = 2000;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');

  drawWoodBase(ctx, W, H);
  
  setEngravedStyle(ctx);
  ctx.textBaseline = 'alphabetic';

  /* ── Header row ── */
  ctx.font = `500 38px ${fs}`;
  ctx.textAlign = 'left';
  ctx.fillText('Creativity_agency', 55, 72);
  ctx.textAlign = 'right';
  ctx.fillText('Offline_marketing', W - 55, 72);

  drawGlobe(ctx, 2000, 68, 52, 2);

  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(55, 108); ctx.lineTo(W - 55, 108); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  ctx.beginPath(); ctx.moveTo(55, 106); ctx.lineTo(W - 55, 106); ctx.stroke();

  /* ── Right panel: manifesto + company name ── */
  ctx.textAlign = 'left';
  ctx.font = `400 30px ${fs}`;
  const manifesto = 'Diversity breathe life into our existence, to embrace this, we venture beyond our familiar comfort zones, exploring greater pleasures and sharing these experiences with others through the medium of business';
  wrapText(ctx, manifesto, 1700, 160, 1220, 46);

  ctx.font = `700 58px ${fs}`;
  ctx.fillText('큰그림컴퍼니', 1700, 470);

  ctx.font = `500 26px ${fs}`;
  ctx.fillText('WE SPECIALIZE IN CREATING DISTINCTIVE', 1700, 522);
  ctx.fillText('BRAND IDENTITIES THAT MAKE BUSINESSES SHINE', 1700, 554);

  /* ── Hero sections: PEOPLE / BRAND / PLEASURE ── */
  const heroFont = (sz) => `900 ${sz}px ${fs}`;
  const subFont = `500 34px ${fs}`;
  const startY = 128;
  const sectionH = (H - startY) / 3;
  const heroSize = Math.floor(sectionH * 0.68);

  const sections = [
    {
      word: 'PEOPLE',
      sub1: 'WE SPECIALIZE · PLANNING, · OUTDOOR',
      sub2: 'ADVERTISING · PROMOTION EVENT',
    },
    {
      word: 'BRAND',
      sub1: 'WE WELCOME CREATING NEW IDEAS',
      sub2: 'AND SHARING THEM WITH PEOPLE',
    },
    {
      word: 'PLEASURE',
      sub1: 'PLEASE SCROLL DOWN',
      sub2: null,
    },
  ];

  sections.forEach(({ word, sub1, sub2 }, i) => {
    const baselineY = startY + sectionH * (i + 1) - sectionH * 0.18;

    ctx.font = heroFont(heroSize);
    try { ctx.letterSpacing = '-4px'; } catch (_) {}
    ctx.textAlign = 'left';
    ctx.fillText(word, 55, baselineY);
    try { ctx.letterSpacing = '0px'; } catch (_) {}

    ctx.font = subFont;
    ctx.textAlign = 'center';
    const subX = W * 0.36;
    const subY = baselineY + 54;
    ctx.fillText(sub1, subX, subY);
    if (sub2) ctx.fillText(sub2, subX, subY + 46);
  });

  drawChecker(ctx, 2580, 1350, 20, 7, 6);

  const tex = new CanvasTexture(cv);
  tex.anisotropy = 16;
  return tex;
}

function buildLeftTexture(fs) {
  const W = 1800, H = 2000;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');

  drawWoodBase(ctx, W, H);
  
  setEngravedStyle(ctx);
  ctx.textBaseline = 'alphabetic';

  /* ── Header row ── */
  ctx.font = `500 27px ${fs}`;
  ctx.textAlign = 'left';

  ctx.fillText('Bigpicture company', 40, 48);
  ctx.fillText('We share', 40, 78);
  ctx.fillText('Our pleasure', 40, 108);

  ctx.fillText('9-7, 3F/4F/5F', 430, 48);
  ctx.fillText('Itaewon-ro 20-ga-gil Yongsan-gu', 430, 78);
  ctx.fillText('Seoul Republic of Korea', 430, 108);

  drawGlobe(ctx, 1130, 78, 60, 2);

  ctx.textAlign = 'right';
  ctx.fillText('Bigpicture company', W - 40, 48);
  ctx.fillText('We share', W - 40, 78);
  ctx.fillText('Our pleasure', W - 40, 108);
  ctx.textAlign = 'left';

  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(40, 138); ctx.lineTo(W - 40, 138); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  ctx.beginPath(); ctx.moveTo(40, 136); ctx.lineTo(W - 40, 136); ctx.stroke();

  /* ── Body text (agency description) ── */
  ctx.font = `400 28px ${fs}`;
  const body1 = 'The energy that Bigpicture has translates into clients success. BPCO defines the necessary strategy for clients growth and offers creative solutions that demands attention.';
  wrapText(ctx, body1, 40, 185, W - 80, 44);

  /* ── 08-2018, START ── */
  ctx.font = `600 72px ${fs}`;
  ctx.fillText('08-2018, START', 40, 560);

  /* ── BIGPI☺TURE ── */
  const bigSize = 218;
  ctx.font = `900 ${bigSize}px ${fs}`;
  const beforeStr = 'BIGPI';
  const afterStr  = 'TURE';
  const beforeW   = ctx.measureText(beforeStr).width;
  const baseY     = 810;

  ctx.fillText(beforeStr, 40, baseY);

  const smileR  = bigSize * 0.34;
  const smileCX = 40 + beforeW + smileR + bigSize * 0.04;
  const smileCY = baseY - bigSize * 0.38;
  drawSmiley(ctx, smileCX, smileCY, smileR, bigSize * 0.065);

  ctx.font = `900 ${bigSize}px ${fs}`;
  ctx.fillText(afterStr, smileCX + smileR + bigSize * 0.06, baseY);

  /* ── "PLEASURE" with oval outline ── */
  ctx.font = `500 68px ${fs}`;
  const pText = 'PLEASURE';
  const pW    = ctx.measureText(pText).width;
  const pX    = 40;
  const pY    = 1060;
  ctx.fillText(pText, pX, pY);
  drawOval(ctx, pX + pW / 2, pY - 28, pW / 2 + 42, 58, 2.5);

  /* ── Footer card (bottom) ── */
  const cardTop = H - 390;
  const cardH   = 190;
  const cardW   = 760;

  ctx.strokeStyle = ctx.fillStyle;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(40, cardTop, cardW, cardH);

  ctx.beginPath(); ctx.moveTo(130, cardTop); ctx.lineTo(130, cardTop + cardH); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(40, cardTop + cardH / 2); ctx.lineTo(40 + cardW, cardTop + cardH / 2); ctx.stroke();

  ctx.save();
  ctx.translate(88, cardTop + cardH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.font = `600 20px ${fs}`;
  ctx.textAlign = 'center';
  ctx.fillText('©BPCO', 0, 7);
  ctx.restore();

  ctx.textAlign = 'left';
  ctx.font = `500 19px ${fs}`;
  ctx.fillText('ADVERTISING AGENCY SPECIALIZING', 148, cardTop + 34);
  ctx.fillText('IN PLANNING, PRODUCTION, AND', 148, cardTop + 57);
  ctx.fillText('OUTDOOR ADVERTISEMENTS', 148, cardTop + 80);

  ctx.font = `700 26px ${fs}`;
  ctx.fillText('BIGPICTURE COMPANY', 148, cardTop + cardH - 30);
  ctx.textAlign = 'right';
  ctx.font = `600 26px ${fs}`;
  ctx.fillText('08', 40 + cardW - 16, cardTop + cardH - 30);
  ctx.textAlign = 'left';

  const tex = new CanvasTexture(cv);
  tex.anisotropy = 16;
  return tex;
}

function buildRightTexture(fs) {
  const W = 1800, H = 2000;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');

  drawWoodBase(ctx, W, H);
  
  setEngravedStyle(ctx);
  ctx.textBaseline = 'alphabetic';

  ctx.font = `500 27px ${fs}`;
  ctx.fillText('Bigpicture company', 40, 48);
  ctx.fillText('We share', 40, 78);
  ctx.fillText('Our pleasure', 40, 108);

  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(40, 138); ctx.lineTo(W - 40, 138); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  ctx.beginPath(); ctx.moveTo(40, 136); ctx.lineTo(W - 40, 136); ctx.stroke();

  drawGlobe(ctx, W - 100, 78, 55, 2);

  ctx.font = `400 30px ${fs}`;
  const txt = 'Diversity breathe life into our existence, to embrace this, we venture beyond our familiar comfort zones, exploring greater pleasures and sharing these experiences with others through the medium of business';
  wrapText(ctx, txt, 40, 185, W - 80, 46);

  ctx.font = `700 58px ${fs}`;
  ctx.fillText('큰그림컴퍼니', 40, 500);
  ctx.font = `500 26px ${fs}`;
  ctx.fillText('WE SPECIALIZE IN CREATING DISTINCTIVE', 40, 550);
  ctx.fillText('BRAND IDENTITIES THAT MAKE BUSINESSES SHINE', 40, 582);

  const tex = new CanvasTexture(cv);
  tex.anisotropy = 16;
  return tex;
}

/* ════════════════════════════════════════════
   MAIN COMPONENT
════════════════════════════════════════════ */
export default function Cuboid() {
  const meshRef = useRef();
  const { camera } = useThree();

  const materials = useMemo(() => {
    const fs = '"Nippo Variable", "Inter Tight", "Arial Narrow", Helvetica, sans-serif';

    const rightTex = buildRightTexture(fs);
    const leftTex  = buildLeftTexture(fs);
    const frontTex = buildFrontTexture(fs);

    // Create a plain warm wood color for blank faces
    const cvBlank = document.createElement('canvas');
    cvBlank.width = 64; cvBlank.height = 64;
    const ctxB = cvBlank.getContext('2d');
    ctxB.fillStyle = '#dcbb9c';
    ctxB.fillRect(0, 0, 64, 64);
    const blankTex = new CanvasTexture(cvBlank);

    // Create pure black metallic look for the Top cap Face (+Y)
    const cvTop = document.createElement('canvas');
    cvTop.width = 64; cvTop.height = 64;
    const ctxT = cvTop.getContext('2d');
    ctxT.fillStyle = '#060606'; // near-black to reflect metallic lights
    ctxT.fillRect(0, 0, 64, 64);
    const topTex = new CanvasTexture(cvTop);

    // Materials definition mapped to the faces of the Box/RoundedBox
    const mats = [
      new MeshStandardMaterial({ map: rightTex, roughness: 0.9, metalness: 0 }),      // 0: +X Right
      new MeshStandardMaterial({ map: leftTex,  roughness: 0.9, metalness: 0 }),      // 1: -X Left (Dominant initially)
      new MeshStandardMaterial({ map: topTex, roughness: 0.25, metalness: 0.85 }),    // 2: +Y TOP (Metallic Black Cap)
      new MeshStandardMaterial({ map: blankTex, roughness: 0.9, metalness: 0 }),      // 3: -Y Bottom
      new MeshStandardMaterial({ map: frontTex, roughness: 0.9, metalness: 0 }),      // 4: +Z Front
      new MeshStandardMaterial({ map: blankTex, roughness: 0.9, metalness: 0 }),      // 5: -Z Back
    ];
    // Safely pad to prevent unmapped corner groups triggering index out of bounds in rendering loops
    while (mats.length < 16) {
      mats.push(mats[0]);
    }
    return mats;
  }, []);

  useEffect(() => {
    // Crucial garbage collection hook to purge immense canvas textures rapidly from GPU array during HMR
    return () => {
      materials.forEach(m => {
        if (m.map) m.map.dispose();
        m.dispose();
      });
    };
  }, [materials]);

  useEffect(() => {
    // Force the strict 3D setup defined initially
    camera.position.set(-2.8, 1.3, 2.4);
    camera.fov = 38;
    camera.updateProjectionMatrix();
    camera.lookAt(0, 0, 0); 
  }, [camera]);

  useFrame((state, delta) => {
    if (!meshRef.current) return;
    
    // Constant camera lock to prevent wobbling from Canvas auto-updating
    state.camera.position.set(-2.8, 1.3, 2.4);
    state.camera.fov = 38;
    state.camera.updateProjectionMatrix();
    state.camera.lookAt(0, 0, 0);

    const progress = useScrollStore.getState().progress || 0;

    /* ── RESTORED ORIGINAL BPCO ANIMATION PATH ── */
    // Initial: -38 degrees. Final: 0 degrees.
    const targetRotY = -38 * (1 - progress) * (Math.PI / 180);
    // Initial scale: 1.0. Final scale: 1.58
    const targetScale = 1.0 + progress * 0.58;
    // Initial posY: 0. Final float: 0.06
    const targetPosY = progress * 0.06;

    // Smooth damping physics
    meshRef.current.rotation.y = MathUtils.damp(meshRef.current.rotation.y, targetRotY, 5.5, delta);
    meshRef.current.position.y = MathUtils.damp(meshRef.current.position.y, targetPosY, 5.5, delta);
    
    meshRef.current.scale.x = MathUtils.damp(meshRef.current.scale.x, targetScale, 5.5, delta);
    meshRef.current.scale.y = MathUtils.damp(meshRef.current.scale.y, targetScale, 5.5, delta);
    meshRef.current.scale.z = MathUtils.damp(meshRef.current.scale.z, targetScale, 5.5, delta);
  });

  return (
    // Single RoundedBox using an array of 6 materials natively solves the floating cap gap issue
    // while maintaining perfectly rounded and cohesive geometry globally.
    // Original BPCO hero was surprisingly wide and thick: args=[3.0, 2.0, 1.8]
    <RoundedBox 
      ref={meshRef} 
      args={[3.0, 2.0, 1.8]} 
      radius={0.06} 
      smoothness={6} 
      material={materials} 
      castShadow 
      receiveShadow
    />
  );
}
