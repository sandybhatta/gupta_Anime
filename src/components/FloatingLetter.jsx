import React, { useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import useScrollStore from '../store/scrollStore';

export default function FloatingLetter({ url, position, scale = 1 }) {
  const ref = useRef();
  const { scene } = useGLTF(url);

  useFrame(({ clock }) => {
    if (!ref.current) return;

    const progress = useScrollStore.getState().progress;

    // Only show during the mid-scroll phase
    const visible = progress > 0.25 && progress < 0.92;
    ref.current.visible = visible;

    if (!visible) return;

    // Gentle spin + float
    ref.current.rotation.y = clock.elapsedTime * 0.5;
    ref.current.rotation.x = Math.sin(clock.elapsedTime * 0.3) * 0.15;
    ref.current.position.y = position[1] + Math.sin(clock.elapsedTime * 0.65) * 0.1;

    // Fade in/out with opacity via scale
    const fadeIn  = Math.min(1, (progress - 0.25) / 0.15);
    const fadeOut = Math.min(1, (0.92 - progress) / 0.12);
    const s = scale * Math.min(fadeIn, fadeOut);
    ref.current.scale.set(s, s, s);
  });

  return (
    <primitive
      ref={ref}
      object={scene.clone()}
      position={[position[0], position[1], position[2]]}
      scale={[0, 0, 0]} // starts invisible; scale set each frame
    />
  );
}
