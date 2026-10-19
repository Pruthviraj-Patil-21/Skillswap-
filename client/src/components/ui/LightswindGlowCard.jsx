import React, { useRef, useState } from 'react';

/**
 * LightswindGlowCard Component (Lightswind: lightswind.com)
 * A modern card with a dynamic mouse-following radial spotlight glow
 * and subtle animated border effects.
 */
export function LightswindGlowCard({
  children,
  className = '',
  spotlightColor = 'rgba(99, 102, 241, 0.12)',
  borderColor = 'rgba(129, 140, 248, 0.3)',
  onClick,
  ...props
}) {
  const cardRef = useRef(null);
  const [mousePos, setMousePos] = useState({ x: -100, y: -100 });
  const [isHovered, setIsHovered] = useState(false);

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    setMousePos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={onClick}
      className={`group relative rounded-2xl bg-white border border-slate-200/90 p-6 shadow-soft transition-all duration-300 hover:shadow-card hover:border-slate-300 overflow-hidden ${
        onClick ? 'cursor-pointer hover:-translate-y-1' : ''
      } ${className}`}
      {...props}
    >
      {/* Radial Spotlight Glow on Mouse Hover */}
      <div
        className="pointer-events-none absolute -inset-px rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{
          background: isHovered
            ? `radial-gradient(400px circle at ${mousePos.x}px ${mousePos.y}px, ${spotlightColor}, transparent 70%)`
            : 'none',
        }}
        aria-hidden="true"
      />

      {/* Subtle Border Spotlight */}
      <div
        className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{
          border: `1.5px solid ${borderColor}`,
          maskImage: isHovered
            ? `radial-gradient(280px circle at ${mousePos.x}px ${mousePos.y}px, black 30%, transparent 80%)`
            : 'none',
          WebkitMaskImage: isHovered
            ? `radial-gradient(280px circle at ${mousePos.x}px ${mousePos.y}px, black 30%, transparent 80%)`
            : 'none',
        }}
        aria-hidden="true"
      />

      {/* Content */}
      <div className="relative z-10">{children}</div>
    </div>
  );
}
