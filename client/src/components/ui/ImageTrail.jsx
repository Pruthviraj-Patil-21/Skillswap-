import React, { useRef, useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SkillIcon } from '../common/SkillIcon.jsx';

/**
 * ImageTrail Component
 * Subtly previews technology logos on canvas interaction with authentic logos.
 */
const SKILL_ITEMS = [
  { name: 'React 19', category: 'Frontend' },
  { name: 'Python', category: 'Data Science' },
  { name: 'Figma UI/UX', category: 'Design & Creative' },
  { name: 'Flutter Mobile', category: 'Mobile App' },
  { name: 'TypeScript', category: 'Programming Languages' },
  { name: 'Docker & Cloud', category: 'DevOps' },
  { name: 'PyTorch & AI', category: 'Machine Learning' },
  { name: 'Next.js', category: 'Frontend' },
  { name: 'PostgreSQL', category: 'Backend' },
  { name: 'DSA & Algorithms', category: 'Engineering' },
];

export function ImageTrail({
  children,
  threshold = 60, // Smooth responsive threshold for cursor pops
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
        const currentId = idCounterRef.current;

        const newItem = {
          id: currentId,
          x,
          y,
          item: currentItem,
          rotation: (Math.random() - 0.5) * 16,
        };

        setTrailItems((prev) => [...prev.slice(-6), newItem]);

        // Independent timer to retire each badge after its float animation
        setTimeout(() => {
          setTrailItems((prev) => prev.filter((it) => it.id !== currentId));
        }, 1100);
      }
    },
    [threshold]
  );

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      className={`relative ${className}`}
    >
      {children}

      {/* Floating Trail Elements */}
      <div className="pointer-events-none absolute inset-0 z-30 overflow-visible" aria-hidden="true">
        <AnimatePresence>
          {trailItems.map((item) => (
            <motion.div
              key={item.id}
              initial={{ scale: 0.3, opacity: 0, y: 15, rotate: item.rotation }}
              animate={{
                scale: [0.3, 1.12, 1],
                opacity: [0, 1, 0.95],
                y: -22,
                rotate: item.rotation,
              }}
              exit={{
                scale: 0.6,
                opacity: 0,
                y: -45,
                transition: { duration: 0.28 },
              }}
              transition={{
                type: 'spring',
                stiffness: 400,
                damping: 20,
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none select-none"
              style={{
                left: item.x,
                top: item.y,
              }}
            >
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-white/95 dark:bg-slate-900/95 border border-brand-500/30 dark:border-indigo-500/40 text-slate-900 dark:text-white text-xs font-bold shadow-lg shadow-brand-500/15 dark:shadow-indigo-500/20 backdrop-blur-xl ring-1 ring-black/5 dark:ring-white/10">
                <SkillIcon
                  skillName={item.item.name}
                  categoryName={item.item.category}
                  size="xs"
                  showContainer={false}
                />
                <span className="tracking-tight">{item.item.name}</span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default ImageTrail;
