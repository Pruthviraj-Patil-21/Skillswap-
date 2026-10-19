import React from 'react';

/**
 * AnimatedBackground Component (Lightswind & Aceternity UI Inspiration)
 * Provides an atmospheric, elegant background with subtle dot/grid pattern
 * and soft glowing radial ambient light orbs.
 */
export function AnimatedBackground({
  children,
  className = '',
  pattern = 'grid', // 'grid' | 'dots' | 'radial'
}) {
  return (
    <div className={`relative w-full overflow-hidden ${className}`}>
      {/* Background Pattern */}
      <div
        className="pointer-events-none absolute inset-0 z-0 opacity-[0.4]"
        style={{
          backgroundImage:
            pattern === 'dots'
              ? 'radial-gradient(#cbd5e1 1px, transparent 1px)'
              : 'linear-gradient(to right, #e2e8f0 1px, transparent 1px), linear-gradient(to bottom, #e2e8f0 1px, transparent 1px)',
          backgroundSize: pattern === 'dots' ? '20px 20px' : '48px 48px',
          maskImage: 'radial-gradient(ellipse 65% 50% at 50% 0%, #000 70%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 65% 50% at 50% 0%, #000 70%, transparent 100%)',
        }}
        aria-hidden="true"
      />

      {/* Primary Ambient Glow - Indigo */}
      <div
        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[650px] h-[350px] rounded-full blur-[110px] opacity-25 z-0"
        style={{
          background: 'radial-gradient(circle, #6366f1 0%, #4338ca 60%, transparent 100%)',
        }}
        aria-hidden="true"
      />

      {/* Secondary Ambient Glow - Violet */}
      <div
        className="pointer-events-none absolute top-20 right-[15%] w-[400px] h-[300px] rounded-full blur-[100px] opacity-20 z-0"
        style={{
          background: 'radial-gradient(circle, #8b5cf6 0%, #6d28d9 60%, transparent 100%)',
        }}
        aria-hidden="true"
      />

      {/* Content */}
      <div className="relative z-10">{children}</div>
    </div>
  );
}
