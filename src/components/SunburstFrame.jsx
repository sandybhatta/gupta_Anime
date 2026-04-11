import React, { useRef, useMemo, useEffect, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useTexture, Environment, ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import useScrollStore from '../store/scrollStore';


function useWoodTexture() {
    return React.useMemo(() => {
      const cv = document.createElement('canvas');
      cv.width = 1024; cv.height = 1024;
      const ctx = cv.getContext('2d');
      
      // Base premium walnut/oak tone
      const grad = ctx.createLinearGradient(0, 0, 1024, 0);
      grad.addColorStop(0, '#7a5130');
      grad.addColorStop(0.5, '#8d5524');
      grad.addColorStop(1, '#6b4226');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1024, 1024);

      // Fine grain layers
      for (let layer = 0; layer < 3; layer++) {
          for (let i = 0; i < 400; i++) {
              let x = Math.random() * 1024;
              ctx.strokeStyle = `rgba(40, 20, 5, ${0.05 + Math.random() * 0.1})`;
              ctx.lineWidth = 0.5 + Math.random() * 2;
              ctx.beginPath();
              ctx.moveTo(x, 0);
              for (let j = 0; j < 15; j++) {
                  x += (Math.random() - 0.5) * 8;
                  ctx.lineTo(x, (j + 1) * 68);
              }
              ctx.stroke();
          }
      }

      // Natural Pores
      for (let i = 0; i < 8000; i++) {
          ctx.fillStyle = `rgba(30, 10, 5, ${Math.random() * 0.2})`;
          ctx.fillRect(Math.random() * 1024, Math.random() * 1024, 1, 1.5);
      }

      // Subtle knots
      for (let i = 0; i < 4; i++) {
          const kx = Math.random() * 1024;
          const ky = Math.random() * 1024;
          const krad = 20 + Math.random() * 40;
          const kgrad = ctx.createRadialGradient(kx, ky, 5, kx, ky, krad);
          kgrad.addColorStop(0, 'rgba(30, 15, 5, 0.4)');
          kgrad.addColorStop(1, 'rgba(30, 15, 5, 0)');
          ctx.fillStyle = kgrad;
          ctx.beginPath();
          ctx.ellipse(kx, ky, krad, krad * 0.6, Math.random() * Math.PI, 0, Math.PI * 2);
          ctx.fill();
      }

      const tex = new THREE.CanvasTexture(cv);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.anisotropy = 16;
      return tex;
    }, []);
}


function SunburstFrameMesh({ imagePath, rotationRef }) {
    const groupRef = useRef();
    const interactionGroupRef = useRef();
    const lightRef = useRef();
    const imageTexture = useTexture(imagePath);
    const woodTexture = useWoodTexture();

    const { frameGeo, backGeo, backPlateGeo, imageGeo, thickness } = useMemo(() => {
        const baseR = 2.2;
        const outerR = baseR + 0.1; 
        const innerR = 1.8; 
        const stretch = 1.2; 
        const thickness = 0.55;

        const createPillPath = (r, s) => {
            const path = new THREE.Shape();
            path.absarc(s, 0, r, -Math.PI/2, Math.PI/2, false);
            path.absarc(-s, 0, r, Math.PI/2, Math.PI/2 * 3, false);
            path.closePath();
            return path;
        };

        const frameShape = createPillPath(outerR, stretch);
        const frameHole = new THREE.Path();
        frameHole.absarc(stretch, 0, innerR, -Math.PI/2, Math.PI/2, false);
        frameHole.absarc(-stretch, 0, innerR, Math.PI/2, Math.PI/2 * 3, false);
        frameHole.closePath();
        frameShape.holes.push(frameHole);

        const segments = 120;
        const frameGeo = new THREE.RingGeometry(innerR, outerR, segments, 1);
        const pos = frameGeo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
            let x = pos.getX(i);
            let y = pos.getY(i);
            const angle = Math.atan2(y, x);
            if (x > 0) x += stretch;
            else if (x < 0) x -= stretch;
            pos.setX(i, x);
            const grooves = Math.sin(angle * 60) * 0.05;
            pos.setZ(i, pos.getZ(i) + grooves);
        }
        frameGeo.computeVertexNormals();

        const backShape = createPillPath(outerR, stretch);
        const backHolePath = new THREE.Path();
        backHolePath.absarc(stretch, 0, innerR, -Math.PI/2, Math.PI/2, false);
        backHolePath.absarc(-stretch, 0, innerR, Math.PI/2, Math.PI/2 * 3, false);
        backHolePath.closePath();
        backShape.holes.push(backHolePath);
        
        const backGeo = new THREE.ExtrudeGeometry(backShape, { 
            depth: thickness, 
            bevelEnabled: true, 
            bevelSize: 0.03, 
            bevelThickness: 0.03 
        });

        const imageR = innerR + 0.05; 
        const imageGeo = new THREE.ShapeGeometry(createPillPath(imageR, stretch));
        const backPlateGeo = new THREE.ShapeGeometry(createPillPath(outerR, stretch));

        return { frameGeo, backGeo, backPlateGeo, imageGeo, thickness };
    }, []);

    useEffect(() => {
        if (imageTexture && imageTexture.image) {
            imageTexture.wrapS = imageTexture.wrapT = THREE.ClampToEdgeWrapping;
            const imgAspect = imageTexture.image.width / imageTexture.image.height;
            const innerR = 1.8;
            const stretch = 1.2;
            const imageR = innerR + 0.05;
            const Wg = 2 * (stretch + imageR); 
            const Hg = 2 * imageR;
            const targetAspect = Wg / Hg;

            let zoomX = 1;
            let zoomY = 1;
            if (imgAspect > targetAspect) {
                zoomX = targetAspect / imgAspect;
            } else {
                zoomY = imgAspect / targetAspect;
            }

            imageTexture.repeat.set(zoomX / Wg, zoomY / Hg);
            imageTexture.offset.set(0.5, 0.5);
            imageTexture.center.set(0, 0);
            imageTexture.needsUpdate = true;
        }
    }, [imageTexture, imageTexture?.image]);

    const scrollX = useScrollStore((s) => s.manifestoX);
    const globalMouse = useScrollStore((s) => s.mousePos);
    const scrollRotation = (scrollX / 400) * Math.PI;

    const currentRotation = useRef({ x: 0, y: 0 });

    useFrame((state) => {
        if (lightRef.current) {
            const targetX = globalMouse.x * 12;
            const targetY = globalMouse.y * 12;
            lightRef.current.position.x = THREE.MathUtils.lerp(lightRef.current.position.x, targetX, 0.1);
            lightRef.current.position.y = THREE.MathUtils.lerp(lightRef.current.position.y, targetY, 0.1);
            lightRef.current.position.z = 10; 
        }

        // Smooth rotation interpolation
        currentRotation.current.x = THREE.MathUtils.lerp(currentRotation.current.x, rotationRef.current.x, 0.15);
        currentRotation.current.y = THREE.MathUtils.lerp(currentRotation.current.y, rotationRef.current.y, 0.15);
        
        if (interactionGroupRef.current) {
            interactionGroupRef.current.rotation.x = currentRotation.current.x;
            interactionGroupRef.current.rotation.y = currentRotation.current.y;
        }

        if (groupRef.current) {
            const targetScale = rotationRef.current.isDragging ? 1.05 : 1.0;
            groupRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.1);
        }
    });

    return (
        <>
            <directionalLight 
                ref={lightRef} 
                intensity={8.0} 
                castShadow 
                shadow-mapSize={[1024, 1024]}
            />
            <group rotation={[0, scrollRotation, 0]}>
                <group ref={interactionGroupRef}>
                    <group ref={groupRef}>
                        <mesh geometry={frameGeo} position={[0, 0, thickness]} castShadow receiveShadow>
                            <meshStandardMaterial map={woodTexture} color="#d4b48c" roughness={0.5} metalness={0.15} />
                        </mesh>
                        <mesh geometry={backGeo} position={[0, 0, 0]} castShadow receiveShadow>
                            <meshStandardMaterial map={woodTexture} color="#bc9e74" roughness={0.7} />
                        </mesh>
                        <mesh geometry={imageGeo} position={[0, 0, 0.02]} receiveShadow>
                            <meshStandardMaterial map={imageTexture} roughness={0.1} />
                        </mesh>
                        <mesh geometry={backPlateGeo} position={[0, 0, 0.01]} receiveShadow>
                            <meshStandardMaterial color="#2a1808" roughness={1.0} />
                        </mesh>
                    </group>
                </group>
            </group>
        </>
    );
}

export default function SunburstFrame({ imagePath, title, body }) {
  const rotationRef = useRef({ x: 0, y: 0, isDragging: false });
  const lastPointer = useRef({ x: 0, y: 0 });
  const [isGrabbing, setIsGrabbing] = useState(false);

  const handlePointerDown = (e) => {
    rotationRef.current.isDragging = true;
    lastPointer.current = { x: e.clientX, y: e.clientY };
    setIsGrabbing(true);
    // Important: touchAction none is required on the element for pointermove to work reliably
  };

  useEffect(() => {
    const handlePointerMove = (e) => {
      if (!rotationRef.current.isDragging) return;
      
      const dx = (e.clientX - lastPointer.current.x) * 0.01;
      const dy = (e.clientY - lastPointer.current.y) * 0.01;
      
      rotationRef.current.y += dx;
      rotationRef.current.x += dy;
      
      lastPointer.current = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = () => {
      // Small timeout to ensure state update after move
      requestAnimationFrame(() => {
        rotationRef.current.isDragging = false;
        setIsGrabbing(false);
      });
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, []);

  return (
    <div className="pill-3d-item"> 
      <div 
        className="pill-3d-canvas-wrapper" 
        style={{ 
          height: '70vh', 
          cursor: isGrabbing ? 'grabbing' : 'grab', 
          touchAction: 'none',
          userSelect: 'none',
          WebkitUserSelect: 'none'
        }}
        onPointerDown={handlePointerDown}
      >
        <Canvas camera={{ position: [0, 1, 7.5], fov: 40 }} shadows>
          <ambientLight intensity={0.2} />
          <spotLight position={[10, 15, 10]} angle={0.3} penumbra={1} intensity={1.5} />
          <pointLight position={[-5, 5, -5]} intensity={0.3} />
          
          <React.Suspense fallback={null}>
            <SunburstFrameMesh imagePath={imagePath} rotationRef={rotationRef} />
            <Environment preset="city" />
            <ContactShadows position={[0, -3.5, 0]} opacity={0.5} scale={15} blur={2} />
          </React.Suspense>
        </Canvas>
      </div>
      <div className="pill-3d-info">
        <h3 className="pill-3d-title">{title}</h3>
        <p className="pill-3d-body">{body}</p>
      </div>
    </div>
  );
}
