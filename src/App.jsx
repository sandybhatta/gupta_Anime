import React, { useEffect, useRef, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment } from '@react-three/drei';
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
      const animRange = window.innerHeight * 1.5; // Slightly faster transition
      const raw = Math.min(1, window.scrollY / animRange);
      const isEnded = window.scrollY > animRange;
      
      useScrollStore.setState({ progress: raw });

      // Handle the "Exit" of the cuboid canvas layer
      const canvasLayer = document.querySelector('.canvas-fixed');
      if (canvasLayer) {
        if (isEnded) {
          canvasLayer.style.position = 'absolute';
          canvasLayer.style.top = `${animRange}px`;
        } else {
          canvasLayer.style.position = 'fixed';
          canvasLayer.style.top = '0';
        }
      }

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
          <ambientLight intensity={0.9} />
          {/* Light focus 1: Left face */}
          <directionalLight position={[-12, 10, 5]} intensity={1.8} castShadow
            shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
          {/* Light focus 2: Front face */}
          <directionalLight position={[5, 10, 15]} intensity={2.2} />
          <Environment preset="city" />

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
      <div className="scroll-driver" style={{ height: '300vh' }}></div>

      {/* NEW SECTION: Demonstrates transition */}
      <div style={{
        backgroundColor: '#111',
        height: '100vh',
        width: '100%',
        color: '#fff',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '5rem',
        textAlign: 'center',
        zIndex: 2,
        position: 'relative'
      }}>
        <h2 style={{ fontSize: '4rem', fontWeight: 300, marginBottom: '2rem' }}>ARCHITECTURAL INTEGRATION</h2>
        <p style={{ maxWidth: '600px', fontSize: '1.2rem', lineHeight: 1.6, opacity: 0.8 }}>
          Beyond the initial installation, our work evolves into the fabric of the building itself. 
          Minimalist, functional, and inherently architectural.
        </p>
      </div>
    </>
  );
}
