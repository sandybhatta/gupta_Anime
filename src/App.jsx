import React, { useEffect, useRef, Suspense } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment } from '@react-three/drei';
import Lenis from 'lenis';
import Cuboid from './components/Cuboid';
import LetterTransition from './components/LetterTransition';
import useScrollStore from './store/scrollStore';
import ManifestoSection from './components/ManifestoSection';
import FinalSphere from './components/FinalSphere';
import IntroHeader from './components/IntroHeader';
import WebGLTitle from './components/WebGLTitle';
import CustomCursor from './components/CustomCursor';
import Preloader from './components/Preloader';


// No floating stars anymore

function MovingLight() {
  const lightRef = useRef();
  const { viewport } = useThree();

  useFrame((state) => {
    if (!lightRef.current) return;
    // Map mouse (-1 to 1) to viewport coordinates
    const x = (state.mouse.x * viewport.width) / 2;
    const y = (state.mouse.y * viewport.height) / 2;
    lightRef.current.position.set(x, y, 10);
  });

  return (
    <directionalLight
      ref={lightRef}
      intensity={2.0}
      castShadow
      shadow-mapSize-width={1024}
      shadow-mapSize-height={1024}
    />
  );
}

export default function App() {
  const [isLoading, setIsLoading] = React.useState(true);
  const scrollHintRef = useRef(null);
  const setProgress = useScrollStore((s) => s.setProgress);
  const setMousePos = useScrollStore((s) => s.setMousePos);


  useEffect(() => {
    const handleMouseMove = (e) => {
      const x = (e.clientX / window.innerWidth) * 2 - 1;
      const y = -(e.clientY / window.innerHeight) * 2 + 1;
      setMousePos(x, y);
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [setMousePos]);

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.8, // Slightly slower for more premium feel
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 1.0, 
      touchMultiplier: 1.5,
      lerp: 0.1, // Added lerp for extra smoothness
    });

    let scrollTimeout;
    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);

    const onScroll = () => {
      useScrollStore.setState({ isScrolling: true });
      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => {
        useScrollStore.setState({ isScrolling: false });
      }, 150);

      // Cuboid animation plays over 250vh
      const cuboidRange = window.innerHeight * 2.5; 
      // Total scroll range includes the letter transition
      const totalRange = window.innerHeight * 5;
      
      const rawProgress = window.scrollY / cuboidRange;
      useScrollStore.setState({ progress: rawProgress });

      const isEnded = window.scrollY > cuboidRange;

      // Handle Manifesto Horizontal Progress
      const manifestoStart = window.innerHeight * 5; 
      const manifestoTextRange = window.innerHeight * 4; // Range for text scrolling to center
      const sphereEntryRange = window.innerHeight * 2;   // Range for sphere entry
      
      const mRel = window.scrollY - manifestoStart;
      
      // Calculate normalized progress over the whole sequence
      const totalManifestoScrollRange = manifestoTextRange + sphereEntryRange;
      const progress = Math.min(1, Math.max(0, mRel / totalManifestoScrollRange));
      
      // horizontalShift mapping:
      // Reach -610 at mRel = 400vh (textProgress ~0.66)
      // Continue to -900 at mRel = 600vh (progress ~1.0)
      let horizontalShift = 0;
      if (mRel > 0) {
        // Text movement: 0 to -610 (normal) then -610 to -900 (extra shift for sphere)
        const textToCenterProgress = Math.min(1, mRel / manifestoTextRange);
        const textBeyondCenterProgress = Math.min(1, Math.max(0, (mRel - manifestoTextRange) / sphereEntryRange));
        
        const baseShift = -610;
        const extraShift = -590; // Totals to -1200 for full exit
        
        // Use smoothstep for the base centring
        const easedBase = textToCenterProgress * textToCenterProgress * (3 - 2 * textToCenterProgress);
        horizontalShift = (baseShift * easedBase) + (extraShift * textBeyondCenterProgress);
      }
      
      // Sphere Progress starts after text reaches center
      const sProgress = Math.min(1, Math.max(0, (mRel - manifestoTextRange) / sphereEntryRange));
      
      useScrollStore.setState({ 
        manifestoX: horizontalShift,
        sphereProgress: sProgress 
      });

      // Fade out scroll hint
      if (scrollHintRef.current) {
        const hintOpacity = Math.max(0, 1 - window.scrollY / 160);
        scrollHintRef.current.style.opacity = hintOpacity.toString();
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
      {isLoading && <Preloader onComplete={() => setIsLoading(false)} />}
      <CustomCursor />


      {/* ── Fixed 3D scene ── */}
      <div className="canvas-fixed">
        <Canvas
          camera={{ fov: 38, position: [0, 0, 4.2] }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          shadows={{ type: THREE.PCFShadowMap }} // Correct way in R3F
          dpr={[1, 2]}
        >
          <ambientLight intensity={1.1} />
          {/* Main interactive light following cursor */}
          <MovingLight />
          {/* Static fill light */}
          <directionalLight position={[10, 10, 5]} intensity={1.0} />
          <Environment preset="city" />

          <Suspense fallback={null}>
            <WebGLTitle />
            <Cuboid />
            <LetterTransition />
            <FinalSphere />
          </Suspense>
        </Canvas>
      </div>

      {/* ── Fixed UI Overlay ── */}
      <IntroHeader />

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

      {/* ── Scroll driver (creates scroll space for animations) ── */}
      <div className="scroll-driver" style={{ height: '500vh' }}></div>

      {/* Manifesto Horizontal Scroll Section */}
      <ManifestoSection />
    </>
  );
}
