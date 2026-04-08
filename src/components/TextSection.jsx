import React, { useEffect, useRef } from 'react';

/* ── Paper texture canvas background ── */
function PaperBackground() {
  const ref = useRef();

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height;

    ctx.fillStyle = '#edeae5';
    ctx.fillRect(0, 0, W, H);

    // warm-to-cool gradient
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, 'rgba(255,252,245,0.3)');
    g.addColorStop(1, 'rgba(215,210,203,0.25)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // grain
    for (let i = 0; i < 30000; i++) {
      ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.018})`;
      ctx.fillRect(Math.random() * W, Math.random() * H, 1, 1);
    }

    // crease lines
    for (let i = 0; i < 60; i++) {
      let x = Math.random() * W;
      const a = Math.random() * 0.14 + 0.03;
      const r = 130 + Math.random() * 50;
      ctx.strokeStyle = `rgba(${r},${r - 5},${r - 12},${a})`;
      ctx.lineWidth = Math.random() * 2 + 0.2;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      for (let j = 1; j <= 14; j++) {
        x += (Math.random() - 0.5) * 18;
        ctx.lineTo(x, (H * j) / 14);
      }
      ctx.stroke();
    }
  }, []);

  return (
    <canvas
      ref={ref}
      width={1600}
      height={960}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        pointerEvents: 'none',
      }}
    />
  );
}

/* ── Inline SVG globe (line-art, not emoji) ── */
function GlobeSVG({ size = 72 }) {
  const r  = size / 2 - 3;
  const cx = size / 2;
  const cy = size / 2;
  const lats = [-0.62, -0.33, 0, 0.33, 0.62];

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      style={{ display: 'inline-block', verticalAlign: 'middle', margin: '0 6px' }}
    >
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#111" strokeWidth="2.2" />
      {lats.map((f, i) => {
        const ly = cy + r * f;
        const hw = Math.sqrt(Math.max(0, r * r - (r * f) ** 2));
        return (
          <line key={i} x1={cx - hw} y1={ly} x2={cx + hw} y2={ly}
            stroke="#111" strokeWidth="1.6" />
        );
      })}
      <line x1={cx} y1={cy - r} x2={cx} y2={cy + r} stroke="#111" strokeWidth="1.8" />
      <ellipse cx={cx} cy={cy} rx={r * 0.5} ry={r}
        fill="none" stroke="#111" strokeWidth="1.6" />
    </svg>
  );
}

/* ── "COMES" with oval outline ── */
function OvalWord({ children }) {
  return (
    <span style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
      <svg
        style={{
          position: 'absolute',
          left: '-16px', top: '-14px',
          width: 'calc(100% + 32px)',
          height: 'calc(100% + 28px)',
          overflow: 'visible',
          pointerEvents: 'none',
        }}
        viewBox="0 0 120 48"
        preserveAspectRatio="none"
      >
        <ellipse cx="60" cy="24" rx="58" ry="22"
          fill="none" stroke="#111" strokeWidth="2.5" />
      </svg>
      {children}
    </span>
  );
}

/* ── Inline checkerboard SVG ── */
function CheckerBlock({ cell = 14, cols = 7, rows = 5 }) {
  const rects = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if ((r + c) % 2 === 0) {
        rects.push(
          <rect key={`${r}-${c}`} x={c * cell} y={r * cell} width={cell} height={cell} fill="#111" />
        );
      }
    }
  }
  return (
    <svg
      width={cols * cell}
      height={rows * cell}
      style={{ display: 'inline-block', verticalAlign: 'middle', marginLeft: '0.3em' }}
    >
      {rects}
    </svg>
  );
}

/* ════════════════════════════════════════════════════
   MAIN TEXT SECTION
════════════════════════════════════════════════════ */
export default function TextSection() {
  const fontSize = 'clamp(48px, 9.2vw, 136px)';
  const lineStyle = {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'nowrap',
    gap: '0.22em',
    lineHeight: 1.0,
    whiteSpace: 'nowrap',
  };

  return (
    <section
      style={{
        position: 'relative',
        width: '100%',
        minHeight: '100vh',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        padding: '5vh 0',
      }}
    >
      {/* Paper texture background */}
      <PaperBackground />

      {/* Text content */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          width: '100%',
          padding: '0 2.5%',
          fontFamily: '"Nippo Variable", "Inter Tight", sans-serif',
          fontWeight: 900,
          fontSize,
          color: '#111',
          letterSpacing: '-0.025em',
          overflow: 'hidden',
        }}
      >
        {/* Row 1 */}
        <div style={lineStyle}>
          <span>WE SHARE OUR PLEASURE WHEN</span>
        </div>

        {/* Row 2 — globe */}
        <div style={lineStyle}>
          <span>SOMEONE ELSE IS</span>
          <GlobeSVG size={Math.round(136 * 0.72)} />
          <span>NEEDED</span>
        </div>

        {/* Row 3 — oval around COMES */}
        <div style={lineStyle}>
          <span>THAT JOY</span>
          <OvalWord><span>COMES</span></OvalWord>
          <span>BACK TO US</span>
        </div>

        {/* Row 4 — checkerboard icon */}
        <div style={lineStyle}>
          <span>AGAIN AND WE RESPECTIVE</span>
          <CheckerBlock cell={16} cols={7} rows={5} />
        </div>

        {/* Row 5 — small text block inline */}
        <div style={{ ...lineStyle, alignItems: 'center' }}>
          <span>WORD</span>
          <span
            style={{
              fontSize: 'clamp(9px, 1.05vw, 15px)',
              fontWeight: 500,
              lineHeight: 1.35,
              letterSpacing: '0.06em',
              display: 'inline-flex',
              flexDirection: 'column',
              margin: '0 0.25em',
            }}
          >
            <span>ADVERTISEMENTS</span>
            <span>CREATIVEAGENCY</span>
            <span>OFFLINE MARKETING</span>
          </span>
          <span>LIKE THESE POSITIVE</span>
        </div>

        {/* Row 6 */}
        <div style={lineStyle}>
          <span>CONSIDERATION</span>
          <span style={{ opacity: 0 }}>_______</span>
          <span>KIND</span>
          <span style={{ opacity: 0 }}>____</span>
          <span>AGAPE</span>
        </div>

        {/* Row 7 */}
        <div style={lineStyle}>
          <span>ENERGY HAPPY PET</span>
          <span style={{ opacity: 0 }}>________</span>
          <span>PEOPLE</span>
        </div>
      </div>
    </section>
  );
}
