import React, { useEffect, useState, useRef } from 'react';
import { useProgress } from '@react-three/drei';
import gsap from 'gsap';
import './Preloader.css';

const Preloader = ({ onComplete }) => {
  const { progress } = useProgress();
  const [counter, setCounter] = useState(0);
  const loaderRef = useRef(null);
  const contentRef = useRef(null);

  // Smooth counter animation
  useEffect(() => {
    const target = Math.floor(progress);
    const obj = { value: counter };
    gsap.to(obj, {
      value: target,
      duration: 0.6,
      ease: "power2.out",
      onUpdate: () => setCounter(Math.floor(obj.value))
    });
  }, [progress]);

  // Handle Loading Completion
  useEffect(() => {
    if (progress === 100) {
      const tl = gsap.timeline({
        onComplete: () => {
          if (onComplete) onComplete();
        }
      });

      // Simple, elegant slide-up animation
      tl.to(contentRef.current, {
        y: -40,
        opacity: 0,
        duration: 0.8,
        ease: "power3.inOut"
      })
      .to(loaderRef.current, {
        y: "-100%",
        duration: 1.2,
        ease: "expo.inOut"
      }, "-=0.4");
    }
  }, [progress, onComplete]);

  return (
    <div className="preloader" ref={loaderRef}>
      <div className="preloader-content" ref={contentRef}>
        <div className="preloader-top">
          <h1 className="preloader-brand">GUPTA</h1>
          <div className="preloader-divider" />
          <p className="preloader-tagline">DIGITAL CRAFT & DESIGN</p>
        </div>
        
        <div className="preloader-bottom">
          <div className="preloader-progress-wrapper">
            <div className="preloader-counter">{counter}%</div>
            <div className="preloader-bar">
              <div 
                className="preloader-fill" 
                style={{ width: `${counter}%` }}
              />
            </div>
          </div>
          <div className="preloader-status">LOADING SYSTEM MATERIALS</div>
        </div>
      </div>
    </div>
  );
};

export default Preloader;
