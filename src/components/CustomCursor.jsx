import React, { useEffect, useState } from 'react';
import { motion, useSpring, useMotionValue } from 'framer-motion';
import './CustomCursor.css';

const CustomCursor = () => {
  const [isHovering, setIsHovering] = useState(false);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  // Smooth springs for premium feel
  const springConfig = { damping: 25, stiffness: 200, restDelta: 0.001 };
  const cursorX = useSpring(mouseX, springConfig);
  const cursorY = useSpring(mouseY, springConfig);

  useEffect(() => {
    const handleMouseMove = (e) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
    };

    const handleMouseOver = (e) => {
      const target = e.target;
      if (
        target.tagName === 'A' || 
        target.tagName === 'BUTTON' || 
        target.closest('.ui-nav') ||
        target.closest('span') ||
        target.getAttribute('role') === 'button'
      ) {
        setIsHovering(true);
      } else {
        setIsHovering(false);
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseover', handleMouseOver);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseover', handleMouseOver);
    };
  }, [mouseX, mouseY]);

  return (
    <motion.div
      className="custom-cursor-container"
      style={{
        left: cursorX,
        top: cursorY,
        scale: isHovering ? 1.4 : 1,
      }}
    >
      <svg
        width="48"
        height="48"
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="wooden-arrow-svg"
      >
        <defs>
          <pattern
            id="wood-grain"
            patternUnits="userSpaceOnUse"
            width="48"
            height="48"
          >
            <rect width="48" height="48" fill="#8d5524" />
            {/* Horizontal wood grain lines */}
            <rect y="2" width="48" height="1" fill="#714221" opacity="0.4" />
            <rect y="12" width="48" height="2" fill="#9b6b43" opacity="0.3" />
            <rect y="24" width="48" height="1.5" fill="#5c381d" opacity="0.5" />
            <rect y="36" width="48" height="1" fill="#a67c52" opacity="0.2" />
            {/* Fine grain noise */}
            {[...Array(20)].map((_, i) => (
              <rect
                key={i}
                x={Math.random() * 48}
                y={Math.random() * 48}
                width="1"
                height="1"
                fill="#4a2c16"
                opacity={Math.random() * 0.3}
              />
            ))}
          </pattern>
          <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur in="SourceAlpha" stdDeviation="1.5" />
            <feOffset dx="1" dy="2" result="offsetblur" />
            <feComponentTransfer>
              <feFuncA type="linear" slope="0.4" />
            </feComponentTransfer>
            <feMerge>
              <feMergeNode />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <path
          d="M2,2 L18,46 L24,24 L46,18 Z"
          fill="url(#wood-grain)"
          stroke="#4a2c16"
          strokeWidth="1.5"
          filter="url(#shadow)"
          strokeLinejoin="round"
        />
      </svg>
    </motion.div>
  );
};

export default CustomCursor;
