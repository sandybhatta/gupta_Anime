import React, { useRef, useEffect, useLayoutEffect } from 'react';
import { motion } from 'framer-motion';
import './ManifestoSection.css';
import useScrollStore from '../store/scrollStore';
import SunburstFrame from './SunburstFrame';


const items = [
  {
    num: '[1]',
    title: 'Wooden\nWisdom',
    body: 'Our mastery of diverse wood species—from rich Teak to solid Oak—ensures that every selection is optimized for both durability and aesthetic brilliance.'
  },
  {
    num: '[2]',
    title: 'Timeless\nTimber',
    body: 'We transform raw timber into soulful environments. Every piece is a testament to the timeless warmth of wood meeting architectural precision.'
  },
  {
    num: '[3]',
    title: 'Pure\nPrecision',
    body: 'Meticulous attention to detail ensures that every grain is respected. We build furniture that resonates with natural elegance and legacy.'
  },
  {
    num: '[4]',
    title: 'Infinite\nInteriors',
    body: 'From heritage-inspired furniture to modern minimalist interiors, we create living spaces that define luxury through simplicity.'
  },
  {
    num: '[5]',
    title: 'Distinctive\nDesigns',
    body: 'Our designs are built to endure generations. We merge heritage techniques with contemporary aesthetics for the homes of tomorrow.'
  },
  
  {
    num: '[6]',
    title: 'Gupta\nLegacy',
    body: 'We don’t just fill rooms; we curate experiences. Our holistic approach to interior design ensures a seamless transition from concept to completion.'
  },
  {
    num: '[7]',
    title: 'Refined\nResonance',
    body: 'Refining the essence of living through bespoke woodworks. We elevate everyday surroundings into extraordinary environments.'
  }
];

export default function ManifestoSection() {
  const containerRef = useRef(null);
  const manifestoX = useScrollStore((s) => s.manifestoX);
  const setPlaceholderPositions = useScrollStore((s) => s.setPlaceholderPositions);
  const stickyRef = useRef(null);
  const trackRef = useRef(null);
  const placeholdersRef = useRef({});

  const setMousePos = useScrollStore((s) => s.setMousePos);

  // Removed mouse listener - moved to App.jsx

  useLayoutEffect(() => {
    const measurePositions = () => {
      if (!trackRef.current || !stickyRef.current) return;
      const trackRect = trackRef.current.getBoundingClientRect();
      const stickyRect = stickyRef.current.getBoundingClientRect();
      const positions = {};

      Object.entries(placeholdersRef.current).forEach(([char, el]) => {
        if (el) {
          const rect = el.getBoundingClientRect();
          positions[char] = {
            // Static offset from track left edge
            // rect.left - trackRect.left is already the local offset within the track
            x: rect.left - trackRect.left,
            // Center Y relative to the sticky container's visual center
            yCenter: (rect.top + rect.height / 2) - (stickyRect.top + stickyRect.height / 2),
            width: rect.width,
            height: rect.height
          };

        }
      });

      setPlaceholderPositions(positions);
    };

    // Initial measurement
    measurePositions();

    window.addEventListener('resize', measurePositions);
    return () => window.removeEventListener('resize', measurePositions);
  }, [setPlaceholderPositions]); // Deep dependency on manifestoX avoided by calculating base

  // Background text moves at a slightly different speed for depth
  // manifestoX is in 'vw' units
  const bgX = `${manifestoX * 0.5 + 10}vw`;

  return (
    <section className="manifesto-outer" ref={containerRef}>
      <div className="manifesto-sticky" ref={stickyRef}>
        <motion.div 
          className="manifesto-background-text"
          style={{ x: bgX }}
        >
          WE ARE GUPTA WOODS & INTERIORS / THE PINNACLE OF CRAFTSMANSHIP / DESIGNING SPACES FOR LIFE / SINCE 1994
        </motion.div>
        
        {/* Header removed as requested */}

        <motion.div 
          className="manifesto-track" 
          ref={trackRef}
          style={{ x: `${manifestoX}vw` }}
        >
          {items.map((item, i) => (
            <div className="manifesto-item" key={i}>
              <span className="manifesto-num">{item.num} {item.title.split('\n')[0]}</span>
              <h2 className="manifesto-heading">
                {item.title.split('\n').map((line, idx) => {
                  const words = line.split(' ');
                  return (
                    <React.Fragment key={idx}>
                      {idx === 0 ? (
                        <>
                          <span 
                            ref={(el) => (placeholdersRef.current[line.charAt(0)] = el)}
                            style={{ opacity: 0, display: 'inline-block', width: '0.8em', fontWeight: 900 }}
                          >
                            {line.charAt(0)}
                          </span>
                          {line.slice(1)}
                        </>
                      ) : (
                        line
                      )}
                      <br />
                    </React.Fragment>
                  );
                })}
              </h2>
              <p className="manifesto-body">{item.body}</p>
            </div>
          ))}

          <SunburstFrame 
            imagePath="/Images/neon-robot-vacuum-cleaner_23-2151349208.avif"
            title="Futuristic Fusion"
            body="Where modern robotics meets the timeless warmth of handcrafted wood."
          />

          <SunburstFrame 
            imagePath="/Images/mix-minimal-nordic-interior-design-with-japanese-wabi-sabi-style.jpg"
            title="Nordic Wabi-Sabi"
            body="A harmonious blend of minimalist precision and raw, natural wood grains."
          />
          <SunburstFrame 
            imagePath="/Images/3d-room-interior-with-classic-design-furniture_23-2150895588.avif"
            title="Classic Comfort"
            body="Timeless furniture designs that bring a touch of heritage and warmth to every corner."
          />

          <SunburstFrame 
            imagePath="/Images/cozy-lively-home-interior-design_23-2151118990.avif"
            title="Lively Living"
            body="Vibrant and cozy interiors designed to resonate with the soul of the home."
          />
        </motion.div>

      </div>
    </section>
  );
}
