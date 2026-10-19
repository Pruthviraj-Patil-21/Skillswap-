import React, { useRef, useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SkillIcon } from '../common/SkillIcon.jsx';

/**
 * ImageTrail Component
 * Subtly previews technology logos on canvas interaction with authentic logos.
 */
const SKILL_ITEMS = [
  { name: 'React', category: 'Frontend Development' },
  { name: 'Python', category: 'Programming Languages' },
  { name: 'Figma', category: 'Design & Creative' },
  { name: 'Flutter', category: 'Mobile Development' },
  { name: 'TypeScript', category: 'Programming Languages' },
  { name: 'Node.js', category: 'Backend Development' },
  { name: 'Docker', category: 'Cloud & DevOps' },
  { name: 'PostgreSQL', category: 'Data & Analytics' },
];

export function ImageTrail({
  children,
  threshold = 85, // Generous threshold to avoid excessive triggers
  className = '',
}) {
  const containerRef = useRef(null);
  const [trailItems, setTrailItems] = useState([]);
  const lastPosRef = useRef({ x: 0, y: 0 });
  const itemIndexRef = useRef(0);
  const idCounterRef = useRef(0);

  const handlePointerMove = useCallback(
    (e) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const dist = Math.hypot(x - lastPosRef.current.x, y - lastPosRef.current.y);

      if (dist >= threshold) {
        lastPosRef.current = { x, y };

        const currentItem = SKILL_ITEMS[itemIndexRef.current % SKILL_ITEMS.length];
        itemIndexRef.current += 1;
        idCounterRef.current += 1;

        const newItem = {
          id: idCounterRef.current,
          x,
          y,
          item: currentItem,
          rotation: (Math.random() - 0.5) * 16,
        };

        setTrailItems((prev) => [...prev.slice(-5), newItem]);
      }
    },
    [threshold]
  );

  useEffect(() => {
    if (trailItems.length === 0) return;
    const timer = setTimeout(() => {
      setTrailItems((prev) => prev.slice(1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [trailItems]);

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      className={`relative overflow-hidden ${className}`}
    >
      {children}

      {/* Floating Trail Elements */}
      <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden" aria-hidden="true">
        <AnimatePresence>
          {trailItems.map((item) => (
            <motion.div
              key={item.id}
              initial={{ scale: 0.5, opacity: 0, y: 10, rotate: item.rotation }}
              animate={{
                scale: 1,
                opacity: 0.95,
                y: -15,
                rotate: item.rotation,
              }}
              exit={{
                scale: 0.7,
                opacity: 0,
                y: -30,
                transition: { duration: 0.3 },
              }}
              transition={{
                type: 'spring',
                stiffness: 320,
                damping: 24,
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none select-none shadow-md"
              style={{
                left: item.x,
                top: item.y,
              }}
            >
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/95 border border-slate-200 text-slate-800 text-xs font-semibold shadow-sm backdrop-blur-md">
                <SkillIcon
                  skillName={item.item.name}
                  categoryName={item.item.category}
                  size="xs"
                  showContainer={false}
                />
                <span>{item.item.name}</span>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default ImageTrail;
