import React, { useEffect, useRef, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import Lenis from 'lenis';
import Cuboid from './components/Cuboid';
import FloatingLetter from './components/FloatingLetter';
import useScrollStore from './store/scrollStore';

// No floating stars anymore

export default function App() {
  const scrollHintRef = useRef(null);
  const setProgress = useScrollStore((s) => s.setProgress);

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.5,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.9,
      touchMultiplier: 1.8,
    });

    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);

    const onScroll = () => {
      // Animation plays over first 200vh of scroll space
      const animRange = window.innerHeight * 2;
      const raw = Math.min(1, window.scrollY / animRange);
      setProgress(raw);

      // Fade out scroll hint
      if (scrollHintRef.current) {
        scrollHintRef.current.style.opacity = Math.max(0, 1 - window.scrollY / 160).toString();
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      lenis.destroy();
      window.removeEventListener('scroll', onScroll);
    };
  }, [setProgress]);

  return (
    <>
      {/* ── Fixed 3D scene ── */}
      <div className="canvas-fixed">
        <Canvas
          camera={{ fov: 38, position: [0, 0, 4.2] }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          shadows
          dpr={[1, 2]}
        >
          <ambientLight intensity={0.52} />
          <directionalLight position={[-6, 7, 5]}  intensity={1.15} castShadow
            shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
          <directionalLight position={[5, -3, 3]}  intensity={0.18} />
          <directionalLight position={[0, -6, -4]} intensity={0.08} />

          <Suspense fallback={null}>
            <Cuboid />
            <FloatingLetter url="/P.glb" position={[2.6, -1.1, 0.6]} scale={0.38} />
          </Suspense>
        </Canvas>
      </div>

      {/* ── Navigation ── */}
      <nav className="ui-nav">
        <span>HOME</span>
        <span className="sep">|</span>
        <span>PROJECTS</span>
        <span className="sep">|</span>
        <span>CONTACT</span>
      </nav>

      {/* ── Scroll hint ── */}
      <div className="ui-scroll" ref={scrollHintRef}>
        PLEASE SCROLL DOWN
      </div>

      {/* ── Scroll driver (creates scroll space for cuboid animation) ── */}
      <div className="scroll-driver" />
    </>
  );
}
