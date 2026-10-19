import React from 'react';
import { SkillIcon } from '../common/SkillIcon.jsx';

/**
 * MarqueeTicker Component
 * Infinite smooth scrolling ticker for featured technologies and campus skills with authentic logos.
 */
export function MarqueeTicker({
  items = [],
  speed = 'normal', // 'slow' | 'normal' | 'fast'
  reverse = false,
  pauseOnHover = true,
  className = '',
}) {
  const duration = speed === 'slow' ? '40s' : speed === 'fast' ? '18s' : '28s';

  // Duplicate items to guarantee infinite scroll seamless loop
  const displayItems = [...items, ...items, ...items];

  return (
    <div
      className={`relative w-full overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)] ${className}`}
    >
      <div
        className={`flex w-max gap-3.5 py-2 ${pauseOnHover ? 'hover:[animation-play-state:paused]' : ''}`}
        style={{
          animation: `${reverse ? 'marquee-reverse' : 'marquee'} ${duration} linear infinite`,
        }}
      >
        {displayItems.map((item, idx) => {
          const name = typeof item === 'string' ? item : item.name || '';
          const category = typeof item === 'object' ? item.category : '';

          return (
            <div
              key={idx}
              className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white border border-slate-200/90 shadow-xs text-xs font-semibold text-slate-700 whitespace-nowrap hover:border-brand-300 hover:text-brand-600 transition-colors select-none group"
            >
              <SkillIcon skillName={name} categoryName={category} size="xs" showContainer={false} />
              <span>{name}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default MarqueeTicker;
