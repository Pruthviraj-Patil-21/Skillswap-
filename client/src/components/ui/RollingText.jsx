import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * RollingText Component (Rolling.design & Kinetic Typography)
 * Smooth vertical slot-machine / odometer rolling text animation.
 *
 * Props:
 * - words: Array of strings to cycle through
 * - interval: time in ms between word rolls (default 2600ms)
 * - className: CSS classes for wrapper
 */
export function RollingText({
  words = ['React & Node.js', 'Python & Machine Learning', 'Figma UI/UX', 'Flutter & Mobile', 'Cloud & DevOps'],
  interval = 2800,
  className = '',
}) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (words.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % words.length);
    }, interval);
    return () => clearInterval(timer);
  }, [words.length, interval]);

  return (
    <span className={`inline-flex overflow-hidden align-baseline relative py-1 ${className}`}>
      {/* Screen reader text */}
      <span className="sr-only">{words[index]}</span>

      <AnimatePresence mode="wait">
        <motion.span
          key={index}
          initial={{ y: '100%', opacity: 0, rotateX: -60 }}
          animate={{ y: '0%', opacity: 1, rotateX: 0 }}
          exit={{ y: '-100%', opacity: 0, rotateX: 60 }}
          transition={{
            y: { type: 'spring', stiffness: 280, damping: 24 },
            opacity: { duration: 0.25 },
            rotateX: { duration: 0.3 },
          }}
          className="inline-block whitespace-nowrap bg-gradient-to-r from-brand-600 via-violet-600 to-indigo-600 bg-clip-text text-transparent font-extrabold"
          aria-hidden="true"
        >
          {words[index]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/**
 * RollingHoverButtonText Component
 * Rolls text upwards on button hover
 */
export function RollingHoverButtonText({
  defaultText,
  hoverText,
  isHovered,
  className = '',
}) {
  return (
    <span className={`relative inline-block overflow-hidden h-[1.3em] leading-[1.3em] ${className}`}>
      <motion.span
        animate={{ y: isHovered ? '-100%' : '0%' }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="block"
      >
        {defaultText}
      </motion.span>
      <motion.span
        animate={{ y: isHovered ? '0%' : '100%' }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="absolute inset-0 block text-brand-200"
        aria-hidden="true"
      >
        {hoverText || defaultText}
      </motion.span>
    </span>
  );
}
