import React, { useRef } from 'react';
import { Text } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import useScrollStore from '../store/scrollStore';

export default function BrandTitle() {
  const ref = useRef();
  const progress = useScrollStore((s) => s.progress) || 0;

  useFrame(() => {
    if (!ref.current) return;
    const progress = useScrollStore.getState().progress || 0;
    
    // Reveal between 0.85 and 1.2
    const start = 0.85;
    const end = 1.2;
    
    if (progress < start) {
      ref.current.visible = false;
      return;
    }
    ref.current.visible = true;
    
    const opacity = Math.max(0, Math.min(1, (1.2 - progress) / 0.2));
    const fadeOut = Math.max(0, 1 - (progress - 1.6) / 0.2); // Sync with Manifesto scroll depth
    
    ref.current.material.opacity = opacity * fadeOut;
    
    // Slight scale up
    const s = 1 + (progress - start) * 0.1;
    ref.current.scale.set(s, s, s);
  });

  return (
    <Text
      ref={ref}
      fontSize={0.3}
      color="#111"
      anchorX="center"
      anchorY="middle"
      position={[0, 0, 0]}
      maxWidth={3}
      textAlign="center"
      transparent
      opacity={0}
      font={undefined} // Standard fallback
    >
     
    </Text>
  );
}
