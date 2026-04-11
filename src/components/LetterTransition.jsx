import React, { useRef, useMemo } from 'react';
import { useGLTF, Text } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import useScrollStore from '../store/scrollStore';

const LETTERS = ['D', 'G', 'I', 'P', 'R', 'T', 'W'];

function Letter({ char, index, total, placeholder }) {
  const ref = useRef();
  const { scene } = useGLTF(`/${char === 'T' ? 'T' : char}.glb`); // Ensure 'T' is loaded

  // Ensure materials are always on top
  useMemo(() => {
    scene.traverse((node) => {
      if (node.isMesh) {
        node.material.depthTest = false;
        node.material.transparent = true;
        node.renderOrder = 100;
      }
    });
  }, [scene]);
  
  // Diverse flight paths (Targeting left/right off-screen)
  const flightTarget = useMemo(() => {
    const side = index % 2 === 0 ? 1.5 : -1.5; // Alternate left/right
    const height = (Math.random() - 0.5) * 20; // Dramatically vary height
    const spread = 20 + Math.random() * 15; // Further off-screen
    return new THREE.Vector3(side * spread, height, 8); // Target past camera
  }, [index]);

  const isScrolling = useScrollStore((s) => s.isScrolling);
  const rotationUser = useRef(new THREE.Euler(0, 0, 0));
  const isDragging = useRef(false);
  const [canInteract, setCanInteract] = React.useState(false);

  useFrame((state, delta) => {
    if (!ref.current) return;
    const p = useScrollStore.getState().progress || 0;
    const manifestoX = useScrollStore.getState().manifestoX || 0;

    // Auto-release drag if scrolling starts
    if (isScrolling && isDragging.current) {
      isDragging.current = false;
      document.body.style.cursor = 'auto';
    }

    // Trigger starting at 25% rotation
    const startProgress = 0.8; 
    const endProgress = 2.0; 
    
    if (p < startProgress) {
      ref.current.visible = false;
      ref.current.scale.set(0, 0, 0);
      return;
    }
    
    const t = Math.max(0, Math.min(1, (p - startProgress) / (endProgress - startProgress)));

    // Constants for coordinate conversion at targetZ
    const targetZ = 1.6;
    const viewportAtZ = state.viewport.getCurrentViewport(state.camera, new THREE.Vector3(0, 0, targetZ));
    const unitsPerPixelX = viewportAtZ.width / state.size.width;
    const unitsPerPixelY = viewportAtZ.height / state.size.height;
    const vwToWorld = viewportAtZ.width / 100;

    // Default target positions (will be overridden by placeholders)
    let targetX = 0;
    let targetY = 0;
    let landingProgress = 0;

    if (placeholder) {
      // Calculate targetX as the world position when manifestoX is 0 
      // (origin is screen center)
      targetX = (placeholder.x + placeholder.width / 2 - state.size.width / 2) * unitsPerPixelX;
      
      // yCenter is pixels from viewport center (measured relative to sticky container center)
      targetY = -placeholder.yCenter * unitsPerPixelY;
    }

    if (char === 'W') {
      ref.current.visible = true;
      
      const phase1 = Math.max(0, Math.min(1, t / 0.4));
      const phase3 = Math.max(0, Math.min(1, (t - 0.5) / 0.5));
      
      const wTargetX = placeholder ? targetX : -1.4; 
      const wTargetY = placeholder ? targetY : 0.4; 

      if (phase3 >= 1 && !canInteract) setCanInteract(true);
      if (phase3 < 1 && canInteract) setCanInteract(false);

      if (phase3 <= 0) {
        const maxWScale = 0.9;
        const s = phase1 < 1 ? Math.pow(phase1, 1.5) * maxWScale : maxWScale;
        ref.current.scale.set(s, s, s);
        const surgeZ = THREE.MathUtils.lerp(0.5, 2.0, phase1);
        ref.current.position.set(0, 0, surgeZ);
        const rotationSpeed = phase1 < 1 ? 12 : 4;
        ref.current.rotation.x = t * Math.PI * rotationSpeed;
        ref.current.rotation.y = Math.PI / 2;
        ref.current.rotation.z = 0;
      } else {
        const finalScale = 0.42; 
        const s = THREE.MathUtils.lerp(0.9, finalScale, phase3);
        ref.current.scale.set(s, s, s);
        
        const easeLand = 1 - Math.pow(1 - phase3, 5); 
        const worldShift = manifestoX * vwToWorld; 
        ref.current.position.x = THREE.MathUtils.lerp(0, wTargetX, easeLand) + worldShift;
        ref.current.position.y = THREE.MathUtils.lerp(0, wTargetY, easeLand);
        ref.current.position.z = THREE.MathUtils.lerp(2.0, targetZ, easeLand);

        const rotStartX = Math.PI * 2; 
        const targetRotX = (-90 * Math.PI) / 180; 
        const targetRotY = (180 * Math.PI) / 180; 
        const targetRotZ = (180 * Math.PI) / 180;
        
        ref.current.rotation.x = THREE.MathUtils.lerp(rotStartX, targetRotX, easeLand) + rotationUser.current.x;
        ref.current.rotation.y = THREE.MathUtils.lerp(Math.PI / 2, targetRotY, easeLand) + rotationUser.current.y;
        ref.current.rotation.z = THREE.MathUtils.lerp(0, targetRotZ, easeLand);
      }

    } else {
      const blastStart = 0.5;
      const blastEnd = 2.5;
      const stagger = index * 0.1;
      const tBlast = Math.max(0, Math.min(1, (p - (blastStart + stagger)) / (blastEnd - blastStart)));

      if (char === 'T') {
        landingProgress = Math.max(0, Math.min(1, (manifestoX - 0) / (-50 - 0)));
      } else if (char === 'P') {
        landingProgress = Math.max(0, Math.min(1, (manifestoX - -85) / (-165 - -85)));
      } else if (char === 'I') {
        landingProgress = Math.max(0, Math.min(1, (manifestoX - -170) / (-250 - -170)));
      } else if (char === 'D') {
        landingProgress = Math.max(0, Math.min(1, (manifestoX - -265) / (-310 - -265)));
      } else if (char === 'G') {
        landingProgress = Math.max(0, Math.min(1, (manifestoX - -350) / (-395 - -350)));
      } else if (char === 'R') {
        landingProgress = Math.max(0, Math.min(1, (manifestoX - -435) / (-490 - -435)));
      }

      const worldShift = manifestoX * vwToWorld;

      if (landingProgress > 0) {
        ref.current.visible = true;
        const s = 0.42;
        ref.current.scale.set(s, s, s);

        const easeLand = THREE.MathUtils.smoothstep(landingProgress, 0, 1);

        ref.current.position.x = THREE.MathUtils.lerp(targetX - 12, targetX, easeLand) + worldShift;
        ref.current.position.y = THREE.MathUtils.lerp(-12, targetY, easeLand);
        ref.current.position.z = THREE.MathUtils.lerp(-5, targetZ, easeLand);

        const targetRotX = (char === 'R' ? 80 : -90) * Math.PI / 180;
        const targetRotY = (char === 'R' ? 0 : 180) * Math.PI / 180;
        const targetRotZ = (char === 'R' ? 0 : 180) * Math.PI / 180;

        const spinFactor = 1 - easeLand;
        const spinAmount = Math.PI * 18;
        ref.current.rotation.x = targetRotX + spinFactor * spinAmount;
        ref.current.rotation.y = targetRotY + spinFactor * (spinAmount * 1.5);
        ref.current.rotation.z = targetRotZ + spinFactor * (spinAmount * 0.5);

      } else if (tBlast > 0 && tBlast < 1) {
        ref.current.visible = true;
        const scaleFactor = THREE.MathUtils.lerp(0, 20.0, tBlast);
        ref.current.scale.set(scaleFactor, scaleFactor, scaleFactor);
        ref.current.position.x = THREE.MathUtils.lerp(0, flightTarget.x, tBlast);
        ref.current.position.y = THREE.MathUtils.lerp(0, flightTarget.y, tBlast);
        ref.current.position.z = THREE.MathUtils.lerp(0.5, flightTarget.z, tBlast);
        ref.current.rotation.x = tBlast * (210 + index * 60);
        ref.current.rotation.y = tBlast * (180 + index * 50);
        ref.current.rotation.z = tBlast * (150 + index * 40);
      } else {
        ref.current.visible = false;
        ref.current.scale.set(0, 0, 0);
      }
    }
  });

  const handlePointerDown = (e) => {
    if (!canInteract || isScrolling) return;
    e.stopPropagation();
    isDragging.current = true;
    e.target.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e) => {
    if (!isDragging.current || !canInteract) return;
    e.stopPropagation();
    const sensitivity = 0.01;
    rotationUser.current.y += e.movementX * sensitivity;
    rotationUser.current.x += e.movementY * sensitivity;
  };

  const handlePointerUp = (e) => {
    isDragging.current = false;
    if (e.target.hasPointerCapture(e.pointerId)) {
      e.target.releasePointerCapture(e.pointerId);
    }
  };

  return (
    <primitive 
      ref={ref} 
      object={scene} 
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerOver={() => canInteract && !isScrolling && (document.body.style.cursor = 'grab')}
      onPointerOut={() => (document.body.style.cursor = 'auto')}
    />
  );
}

export default function LetterTransition() {
  const placeholderPositions = useScrollStore((s) => s.placeholderPositions);
  
  return (
    <group>
      {LETTERS.map((char, i) => (
        <Letter 
          key={char} 
          char={char} 
          index={i} 
          total={LETTERS.length} 
          placeholder={placeholderPositions[char]}
        />
      ))}
    </group>
  );
}
