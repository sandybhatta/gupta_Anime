import React, { useRef, useMemo } from 'react';
import { Text, Float } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import useScrollStore from '../store/scrollStore';

const WebGLTitle = () => {
  const groupRef = useRef();
  const textRef = useRef();
  const progress = useScrollStore((s) => s.progress) || 0;
  const mouse = useScrollStore((s) => s.mousePos);
  
  // Custom material with a bit of metallic shine for "interactivity" with light
  const material = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#000000',
    roughness: 0.05,
    metalness: 0.9,
    transparent: true,
    opacity: 1
  }), []);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    
    // 1. Reveal and Fade logic
    const fadeTarget = 0.4;
    const fadeProgress = Math.min(progress / fadeTarget, 1);
    
    // Scale slightly bounces at the start
    const revealFactor = Math.sin(Math.min(1, state.clock.elapsedTime * 2) * Math.PI / 2);
    const scale = (0.8 + revealFactor * 0.2) * (1 - fadeProgress * 0.4);
    const opacity = Math.max(0, 1 - Math.pow(fadeProgress, 1.5));
    
    groupRef.current.scale.setScalar(scale);
    
    // 2. Position: Stay in the upper half (above y=0)
    // Drift up as scroll happens, and also follow the natural viewport scroll
    const scrollOffset = (progress * 2.5) * state.viewport.height;
    groupRef.current.position.y = (0.65 + fadeProgress * 0.45) + scrollOffset;

    // 3. Playable Tilt: React to mouse
    const targetRotX = mouse.y * 0.4; // More intense tilt
    const targetRotY = mouse.x * 0.4;
    
    groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetRotX, 0.08);
    groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetRotY, 0.08);

    // 4. Update material for fade out
    if (textRef.current && textRef.current.material) {
        textRef.current.material.opacity = opacity;
    }
  });

  return (
    <Float
      speed={3} 
      rotationIntensity={0.8} 
      floatIntensity={0.3}
      position={[0, 0, 1.5]}
    >
      <group ref={groupRef}>
        <Text
          ref={textRef}
          fontSize={0.35}
          maxWidth={10}
          lineHeight={1.0}
          textAlign="center"
          anchorX="center"
          anchorY="middle"
          material={material}
          depthTest={false} 
          renderOrder={100}
        >
          Gupta Woods{"\n"}& Interiors
        </Text>
      </group>
    </Float>
  );
};

export default WebGLTitle;
