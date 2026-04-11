import React from 'react';
import { motion } from 'framer-motion';
import useScrollStore from '../store/scrollStore';
import './IntroHeader.css';

const IntroHeader = () => {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2,
        delayChildren: 0.5
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { duration: 0.8, ease: "easeOut" }
    }
  };

  return (
    <motion.header 
      className="intro-header"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      {/* Title is now handled by WebGLTitle component in the Canvas */}
      <div className="intro-top" style={{ height: '30vh' }}></div>
      
      <div className="intro-columns">
        <motion.div className="intro-col left" variants={itemVariants}>
          <span className="col-label">[01] HISTORY</span>
          <p className="col-text">
            Premium Craftsmanship <br />
            Since 1994. New Delhi.
          </p>
        </motion.div>
        
        <motion.div className="intro-col middle" variants={itemVariants}>
          <span className="col-label">[02] PHILOSOPHY</span>
          <p className="col-text">
            Architectural Integrity <br />
            Meets Natural Textures.
          </p>
        </motion.div>
        
        <motion.div className="intro-col right" variants={itemVariants}>
          <span className="col-label">[03] SERVICES</span>
          <p className="col-text">
            Bespoke Furniture & <br />
            Luxury Soulful Interiors.
          </p>
        </motion.div>
      </div>
    </motion.header>
  );
};

export default IntroHeader;
