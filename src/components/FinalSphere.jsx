import React, { useRef, useMemo, useState, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import useScrollStore from '../store/scrollStore';

// Function to generate a premium dark Walnut-style wood texture
function generatePlywoodTexture() {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // 1. Base Wood Color
  ctx.fillStyle = '#6b3404ff';
  ctx.fillRect(0, 0, size, size);

  // 2. Generate Grain Variation
  for (let i = 0; i < 400; i++) {
    const x = Math.random() * size;
    const w = 1 + Math.random() * 3;
    ctx.globalAlpha = 0.05 + Math.random() * 0.1;
    ctx.fillStyle = Math.random() > 0.5 ? '#3d2b1f' : '#1a110a';
    ctx.fillRect(x, 0, w, size);
  }

  // 3. Add subtle knots
  ctx.globalAlpha = 0.1;
  for (let i = 0; i < 5; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, 50 + Math.random() * 100);
    grad.addColorStop(0, '#000000');
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, 50 + Math.random() * 50, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 16;
  return texture;
}

// Function to generate a text texture for branding
function generateTextTexture(text) {
  const size = 2048; // Higher resolution for sharpness
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, size, size);
  
  // High quality text with subtle "branding" blur
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 2; // Reduced blur for crisper edges
  ctx.fillStyle = '#ffffff'; 
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Larger font for higher res
  ctx.font = 'bold 400px "Sharpie Variable", sans-serif'; 
  ctx.fillText(text, size / 2, size / 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 16;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  return texture;
}

const triplanarWoodShader = {
  uniforms: {
    uTexture: { value: null },
    uWoodsTex: { value: null },
    uInteriorsTex: { value: null },
    uPlywoodTex: { value: null },
    uGuptaTex: { value: null },
    uScale: { value: 0.5 },
    uRadius: { value: 2.0 },
    uLightPos: { value: new THREE.Vector3(1, 1, 5) },
    uTime: { value: 0 },
  },
  vertexShader: `
    varying vec3 vLocalPos;
    varying vec3 vNormal;
    varying vec3 vWorldNormal;
    void main() {
      vLocalPos = position;
      vNormal = normalize(normal);
      vWorldNormal = normalize(normalMatrix * normal);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D uTexture;
    uniform sampler2D uWoodsTex;
    uniform sampler2D uInteriorsTex;
    uniform sampler2D uPlywoodTex;
    uniform sampler2D uGuptaTex;
    uniform float uScale;
    uniform float uRadius;
    uniform vec3 uLightPos;
    uniform float uTime;
    varying vec3 vLocalPos;
    varying vec3 vNormal;
    varying vec3 vWorldNormal;

    float hash(float n) { return fract(sin(n) * 43758.5453123); }
    float noise(vec3 x) {
      vec3 p = floor(x);
      vec3 f = fract(x);
      f = f*f*(3.0-2.0*f);
      float n = p.x + p.y*57.0 + 113.0*p.z;
      return mix(mix(mix(hash(n+0.0), hash(n+1.0), f.x),
                     mix(hash(n+57.0), hash(n+58.0), f.x), f.y),
                 mix(mix(hash(n+113.0), hash(n+114.0), f.x),
                     mix(hash(n+170.0), hash(n+171.0), f.x), f.y), f.z);
    }

    vec3 applyStamp(vec3 baseColor, sampler2D tex, vec2 uv, float weight) {
        if (weight <= 0.0001) return baseColor;
        if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return baseColor;
        
        vec4 t = texture2D(tex, uv);
        float alpha = t.a * weight;
        
        vec3 burnt = baseColor * 0.2;
        vec2 shadowUV = uv - vec2(0.003);
        float shadowAlpha = texture2D(tex, shadowUV).a * weight;
        burnt = mix(burnt, burnt * 0.4, shadowAlpha * 0.6);
        
        return mix(baseColor, mix(vec3(1.0), burnt, 0.3), alpha * 0.95);
    }

    void main() {
      float noiseVal = noise(vLocalPos * 2.0);
      vec3 warpedPos = vLocalPos + noiseVal * 0.15;

      vec3 blending = pow(abs(vNormal), vec3(4.0));
      blending /= (blending.x + blending.y + blending.z);

      vec3 xTex = texture2D(uTexture, warpedPos.yz * uScale).rgb;
      vec3 yTex = texture2D(uTexture, warpedPos.zx * uScale).rgb;
      vec3 zTex = texture2D(uTexture, warpedPos.xy * uScale).rgb;

      vec3 baseColor = xTex * blending.x + yTex * blending.y + zTex * blending.z;

      float grain = noise(warpedPos * 40.0 * vec3(1.0, 0.1, 1.0));
      baseColor *= (0.85 + 0.15 * grain);

      // Logo projection mapping
      // logoSize scaled for arc length mapping (R * PI/2 is ~1.57*R)
      // Smaller value = larger text projection
      float logoSize = uRadius * 1.6; 

      // 1. "Woods" - Front (Z+)
      float wWoods = pow(max(0.0, dot(vNormal, vec3(0.0, 0.0, 1.0))), 4.0);
      // Front mapping: Equidistant projection to fix edge squeezing
      float dWoods = length(vLocalPos.xy);
      float thetaWoods = asin(clamp(dWoods / uRadius, 0.0, 1.0));
      vec2 uvWoods = (vLocalPos.xy / max(dWoods, 0.0001)) * (thetaWoods * uRadius) / logoSize + 0.5;
      baseColor = applyStamp(baseColor, uWoodsTex, uvWoods, wWoods);

      // 2. "Interiors" - Left (X-)
      float wInteriors = pow(max(0.0, dot(vNormal, vec3(-1.0, 0.0, 0.0))), 4.0);
      // Left mapping: Z is horizontal, Y is vertical
      float dInteriors = length(vLocalPos.zy);
      float thetaInteriors = asin(clamp(dInteriors / uRadius, 0.0, 1.0));
      vec2 uvInteriors = (vec2(vLocalPos.z, vLocalPos.y) / max(dInteriors, 0.0001)) * (thetaInteriors * uRadius) / logoSize + 0.5;
      baseColor = applyStamp(baseColor, uInteriorsTex, uvInteriors, wInteriors);

      // 3. "Plywood" - Right (X+)
      float wPlywood = pow(max(0.0, dot(vNormal, vec3(1.0, 0.0, 0.0))), 4.0);
      // Right mapping: Z is horizontal (Front is Z+), Y is vertical
      float dPlywood = length(vLocalPos.zy);
      float thetaPlywood = asin(clamp(dPlywood / uRadius, 0.0, 1.0));
      vec2 uvPlywood = (vec2(-vLocalPos.z, vLocalPos.y) / max(dPlywood, 0.0001)) * (thetaPlywood * uRadius) / logoSize + 0.5;
      baseColor = applyStamp(baseColor, uPlywoodTex, uvPlywood, wPlywood);

      // 4. "GUPTA" - Back (Z-)
      float wGupta = pow(max(0.0, dot(vNormal, vec3(0.0, 0.0, -1.0))), 4.0);
      // Back mapping: -X is horizontal, Y is vertical
      float dGupta = length(vLocalPos.xy);
      float thetaGupta = asin(clamp(dGupta / uRadius, 0.0, 1.0));
      vec2 uvGupta = (vec2(-vLocalPos.x, vLocalPos.y) / max(dGupta, 0.0001)) * (thetaGupta * uRadius) / logoSize + 0.5;
      baseColor = applyStamp(baseColor, uGuptaTex, uvGupta, wGupta);

      vec3 lightDir = normalize(uLightPos);
      float diff = max(0.0, dot(vWorldNormal, lightDir));
      float rim = pow(1.0 - max(0.0, dot(vWorldNormal, vec3(0.0, 0.0, 1.0))), 4.0);
      float spec = pow(max(dot(vec3(0.0, 0.0, 1.0), reflect(-lightDir, vWorldNormal)), 0.0), 16.0);
      
      vec3 finalColor = baseColor * (diff * 0.8 + 0.2) + vec3(1.0) * spec * 0.1 + vec3(0.8, 0.9, 1.0) * rim * 0.2;
      gl_FragColor = vec4(finalColor, 1.0);
    }
  `
};




export default function FinalSphere() {
  const meshRef = useRef();
  const { viewport, size: windowSize } = useThree();
  const sphereProgress = useScrollStore((s) => s.sphereProgress);
  
  // Interaction State
  const [isDragging, setIsDragging] = useState(false);
  const mousePos = useRef({ x: 0, y: 0 });
  const velocity = useRef({ x: 0, y: 0 });

  // Textures
  const woodTexture = useMemo(() => generatePlywoodTexture(), []);
  const woodsTex = useMemo(() => generateTextTexture('Woods'), []);
  const interiorsTex = useMemo(() => generateTextTexture('Interiors'), []);
  const plywoodTex = useMemo(() => generateTextTexture('Plywood'), []);
  const guptaTex = useMemo(() => generateTextTexture('GUPTA'), []);

  const radius = useMemo(() => {
    return viewport.height * 0.45;
  }, [viewport.height]);

  const uniforms = useMemo(() => {
    const u = THREE.UniformsUtils.clone(triplanarWoodShader.uniforms);
    u.uTexture.value = woodTexture;
    u.uWoodsTex.value = woodsTex;
    u.uInteriorsTex.value = interiorsTex;
    u.uPlywoodTex.value = plywoodTex;
    u.uGuptaTex.value = guptaTex;
    u.uRadius.value = radius;
    return u;
  }, [woodTexture, woodsTex, interiorsTex, plywoodTex, guptaTex, radius]);




  useFrame((state, delta) => {
    if (!meshRef.current) return;

    // 1. Position handling (fixed during entry, free during interaction)
    const entryX = THREE.MathUtils.lerp(viewport.width * 1.5, 0, sphereProgress);
    meshRef.current.position.set(entryX, 0, 0);
    
    // 2. Rotation handling
    if (isDragging) {
      // While dragging, rotation is handled by handlePointerMove + velocity dampening
      // We still apply a tiny bit of auto-rotation or just keep it active
    } else {
      // Idle/Inertial rotation
      // Apply velocity from dragging
      meshRef.current.rotation.y += velocity.current.x;
      meshRef.current.rotation.x += velocity.current.y;
      
      // Slow cinematic rotation when velocity is near zero or sphere is just sitting
      const idleRotation = delta * 0.05;
      meshRef.current.rotation.y += idleRotation * (1.0 - Math.min(1.0, Math.abs(velocity.current.x) * 100.0));
    }

    // Damping velocity
    velocity.current.x *= 0.95;
    velocity.current.y *= 0.95;
    
    meshRef.current.visible = sphereProgress > 0;

    // 3. Cursor Following Light
    const targetX = state.mouse.x * 5;
    const targetY = state.mouse.y * 5;
    uniforms.uLightPos.value.lerp(new THREE.Vector3(targetX, targetY, 5), 0.1);
    
    // 4. Update Time
    uniforms.uTime.value = state.clock.elapsedTime;
  });


  const handlePointerDown = (e) => {
    e.stopPropagation();
    e.target.setPointerCapture(e.pointerId);
    setIsDragging(true);
    mousePos.current = { x: e.clientX, y: e.clientY };
    // Reset velocity on new interaction
    velocity.current = { x: 0, y: 0 };
  };

  const handlePointerUp = (e) => {
    e.stopPropagation();
    e.target.releasePointerCapture(e.pointerId);
    setIsDragging(false);
  };

  const handlePointerMove = (e) => {
    if (!isDragging || !meshRef.current) return;
    
    const deltaX = e.clientX - mousePos.current.x;
    const deltaY = e.clientY - mousePos.current.y;
    
    // Sensitivity scale
    const sensitivity = 0.005;
    const moveX = deltaX * sensitivity;
    const moveY = deltaY * sensitivity;

    meshRef.current.rotation.y += moveX;
    meshRef.current.rotation.x += moveY;
    
    // Set velocity for inertia
    velocity.current = { x: moveX, y: moveY };
    
    mousePos.current = { x: e.clientX, y: e.clientY };
  };

  return (
    <group>
      <mesh 
        ref={meshRef} 
        castShadow 
        receiveShadow
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerMove={handlePointerMove}
        style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
      >
        <sphereGeometry args={[radius, 128, 128]} />
        <shaderMaterial 
          vertexShader={triplanarWoodShader.vertexShader}
          fragmentShader={triplanarWoodShader.fragmentShader}
          uniforms={uniforms}
        />
      </mesh>
    </group>
  );
}

