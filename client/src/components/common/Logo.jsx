import React from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext.jsx';

/**
 * Skillswap Campus - Official Brand Mark and Identity Component
 *
 * Distinctive geometric dual-loop emblem representing reciprocal student skill exchange
 * with an intersecting spark/node of collaborative learning.
 *
 * Variants:
 *  - 'full': Icon mark + styled 'SkillSwap' wordmark + 'CAMPUS' pill badge
 *  - 'icon': Standalone vector mark in rounded protective frame
 *  - 'compact': Icon + bold title only (no pill)
 *
 * Themes:
 *  - 'light': Dark text for light background surfaces (navbars, landing light sections)
 *  - 'dark': White/light text for dark hero, auth panels, and dark surfaces
 */
export function LogoIcon({ size = 36, className = '' }) {
  return (
    <img
      src="/skillswap-logo.png"
      alt="SkillSwap Logo"
      width={size}
      height={size}
      className={`shrink-0 rounded-full object-contain transition-transform duration-200 group-hover:scale-105 ${className}`}
      style={{ width: `${size}px`, height: `${size}px` }}
    />
  );
}

export function Logo({
  variant = 'full',
  theme = 'auto',
  size = 'md',
  to = '/',
  clickable = true,
  className = '',
}) {
  let isContextDark = false;
  try {
    const themeContext = useTheme();
    isContextDark = themeContext.isDark;
  } catch (e) {
    // fallback if used outside ThemeProvider
    isContextDark = false;
  }

  const isDark = theme === 'auto' ? isContextDark : theme === 'dark';

  const iconSizes = {
    sm: 28,
    md: 34,
    lg: 42,
    xl: 52,
  };

  const textSizes = {
    sm: 'text-base',
    md: 'text-lg',
    lg: 'text-xl',
    xl: 'text-2xl',
  };

  const badgeSizes = {
    sm: 'text-[9px] px-1.5 py-0.2',
    md: 'text-[10px] px-2 py-0.5',
    lg: 'text-[11px] px-2.5 py-0.5',
    xl: 'text-xs px-3 py-1',
  };

  const content = (
    <div className={`inline-flex items-center gap-2.5 group select-none ${className}`}>
      {/* Icon Frame */}
      <div
        className={`relative flex items-center justify-center rounded-full transition-all duration-200 ${
          isDark
            ? 'bg-slate-900/90 border border-slate-700/80 shadow-md shadow-indigo-950/40 group-hover:border-indigo-500/50'
            : 'bg-white border border-black/10 shadow-xs group-hover:border-black/20'
        } p-0.5 overflow-hidden`}
      >
        <LogoIcon size={iconSizes[size] || 34} />
      </div>

      {variant !== 'icon' && (
        <div className="flex items-center tracking-tight">
          <span
            className={`font-black ${textSizes[size] || 'text-lg'} transition-colors ${
              isDark
                ? 'text-white group-hover:text-indigo-300'
                : 'text-slate-900 group-hover:text-indigo-600'
            }`}
          >
            Skill<span className="text-indigo-600 dark:text-indigo-400">swap</span>
          </span>

          {variant === 'full' && (
            <span
              className={`ml-1.5 font-bold uppercase tracking-wider rounded-md border ${
                badgeSizes[size] || 'text-[10px]'
              } ${
                isDark
                  ? 'bg-indigo-950/80 text-indigo-300 border-indigo-700/50'
                  : 'bg-indigo-50 text-indigo-700 border-indigo-200/80'
              }`}
            >
              Campus
            </span>
          )}
        </div>
      )}
    </div>
  );

  if (clickable && to) {
    const handleClick = () => {
      if (to === '/' || window.location.pathname === '/') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };
    return (
      <Link
        to={to}
        onClick={handleClick}
        className="inline-flex focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-xl cursor-pointer"
      >
        {content}
      </Link>
    );
  }

  return content;
}

export default Logo;
