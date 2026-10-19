import React, { useState } from 'react';
import {
  Code2,
  Terminal,
  Layout,
  Server,
  Layers,
  Smartphone,
  Brain,
  BarChart3,
  Database,
  Cloud,
  Shield,
  Palette,
  Briefcase,
  BookOpen,
  Sparkles,
  Music,
  Camera,
  GraduationCap,
  HeartPulse,
  Utensils,
  Cpu,
  PenTool,
  Globe,
  Flame,
  Award,
} from 'lucide-react';

/**
 * Authentic Technology Logo slug mapping for Simple Icons CDN
 * High-resolution SVG rendering with graceful fallback
 */
const TECH_LOGO_SLUGS = {
  // Programming Languages
  javascript: 'javascript',
  typescript: 'typescript',
  python: 'python',
  java: 'openjdk',
  c: 'c',
  'c++': 'cplusplus',
  'c#': 'csharp',
  go: 'go',
  rust: 'rust',
  php: 'php',
  ruby: 'ruby',
  swift: 'swift',
  kotlin: 'kotlin',
  dart: 'dart',
  r: 'r',
  matlab: 'mathworks',
  sql: 'postgresql',
  'html & css': 'html5',
  html: 'html5',
  css: 'css3',
  'bash & shell scripting': 'gnubash',
  bash: 'gnubash',

  // Frontend
  react: 'react',
  'react.js': 'react',
  'next.js': 'nextdotjs',
  nextjs: 'nextdotjs',
  'vue.js': 'vuedotjs',
  vue: 'vuedotjs',
  angular: 'angular',
  svelte: 'svelte',
  'tailwind css': 'tailwindcss',
  tailwind: 'tailwindcss',
  bootstrap: 'bootstrap',
  'sass / scss': 'sass',
  sass: 'sass',
  vite: 'vite',

  // Backend
  'node.js': 'nodedotjs',
  nodejs: 'nodedotjs',
  'express.js': 'express',
  express: 'express',
  nestjs: 'nestjs',
  django: 'django',
  flask: 'flask',
  fastapi: 'fastapi',
  'spring boot': 'springboot',
  graphql: 'graphql',

  // Full-Stack & Systems
  'mern stack': 'react',
  'mean stack': 'angular',
  'pern stack': 'postgresql',

  // Mobile
  flutter: 'flutter',
  'react native': 'react',
  'android development': 'android',
  'android (kotlin)': 'android',
  'ios development': 'apple',
  swiftui: 'swift',
  'kotlin android': 'android',

  // AI & Machine Learning
  tensorflow: 'tensorflow',
  pytorch: 'pytorch',
  'scikit-learn': 'scikitlearn',
  opencv: 'opencv',

  // Data & Databases
  postgresql: 'postgresql',
  mysql: 'mysql',
  mongodb: 'mongodb',
  redis: 'redis',
  pandas: 'pandas',
  numpy: 'numpy',
  'microsoft excel': 'microsoftexcel',
  excel: 'microsoftexcel',
  'power bi': 'powerbi',
  tableau: 'tableau',

  // Cloud & DevOps
  aws: 'amazonaws',
  'microsoft azure': 'microsoftazure',
  azure: 'microsoftazure',
  'google cloud platform (gcp)': 'googlecloud',
  'google cloud': 'googlecloud',
  gcp: 'googlecloud',
  docker: 'docker',
  kubernetes: 'kubernetes',
  git: 'git',
  github: 'github',
  'github actions': 'githubactions',
  linux: 'linux',
  terraform: 'terraform',

  // Design
  figma: 'figma',
  'figma ui/ux design': 'figma',
  'adobe photoshop': 'adobephotoshop',
  photoshop: 'adobephotoshop',
  'adobe illustrator': 'adobeillustrator',
  illustrator: 'adobeillustrator',
  blender: 'blender',
};

/**
 * Returns the matching Lucide Category Icon
 */
export function getCategoryFallbackIcon(categoryName, skillName) {
  const normCat = (categoryName || '').toLowerCase();
  const normSkill = (skillName || '').toLowerCase();

  // Special skill keyword fallbacks
  if (normSkill.includes('music') || normSkill.includes('guitar') || normSkill.includes('singing')) return Music;
  if (normSkill.includes('photo') || normSkill.includes('camera')) return Camera;
  if (normSkill.includes('fitness') || normSkill.includes('workout')) return HeartPulse;
  if (normSkill.includes('cook') || normSkill.includes('culinary')) return Utensils;
  if (normSkill.includes('robot') || normSkill.includes('embedded') || normSkill.includes('iot')) return Cpu;
  if (normSkill.includes('draw') || normSkill.includes('art')) return PenTool;
  if (normSkill.includes('security') || normSkill.includes('hacking') || normSkill.includes('owasp')) return Shield;
  if (normSkill.includes('exam') || normSkill.includes('tutor') || normSkill.includes('study')) return GraduationCap;
  if (normSkill.includes('database') || normSkill.includes('dbms') || normSkill.includes('sql')) return Database;

  // Category based fallbacks
  if (normCat.includes('programming') || normCat.includes('language')) return Code2;
  if (normCat.includes('frontend')) return Layout;
  if (normCat.includes('backend')) return Server;
  if (normCat.includes('full-stack') || normCat.includes('fullstack')) return Layers;
  if (normCat.includes('mobile')) return Smartphone;
  if (normCat.includes('ai') || normCat.includes('machine learning')) return Brain;
  if (normCat.includes('data') || normCat.includes('analytics')) return BarChart3;
  if (normCat.includes('cloud') || normCat.includes('devops')) return Cloud;
  if (normCat.includes('security')) return Shield;
  if (normCat.includes('design') || normCat.includes('creative')) return Palette;
  if (normCat.includes('business') || normCat.includes('management')) return Briefcase;
  if (normCat.includes('academic') || normCat.includes('engineering')) return BookOpen;
  if (normCat.includes('student') || normCat.includes('life')) return Sparkles;

  return Code2;
}

/**
 * SkillIcon Component
 * Renders authentic tech logo via Simple Icons with instant fallback to a styled category icon.
 */
export function SkillIcon({
  skillName = '',
  categoryName = '',
  size = 'md',
  className = '',
  showContainer = true,
}) {
  const [imgError, setImgError] = useState(false);

  const normalizedSkill = skillName.trim().toLowerCase();
  const slug = TECH_LOGO_SLUGS[normalizedSkill];

  // Sizing definitions
  const sizeMap = {
    xs: { box: 'w-5 h-5 min-w-5', icon: 'w-3 h-3', img: 'w-3 h-3', text: 'text-[10px]' },
    sm: { box: 'w-6 h-6 min-w-6', icon: 'w-3.5 h-3.5', img: 'w-3.5 h-3.5', text: 'text-xs' },
    md: { box: 'w-8 h-8 min-w-8', icon: 'w-4 h-4', img: 'w-4 h-4', text: 'text-sm' },
    lg: { box: 'w-10 h-10 min-w-10', icon: 'w-5 h-5', img: 'w-5 h-5', text: 'text-base' },
    xl: { box: 'w-12 h-12 min-w-12', icon: 'w-6 h-6', img: 'w-6 h-6', text: 'text-lg' },
  };

  const currentSize = sizeMap[size] || sizeMap.md;
  const FallbackIcon = getCategoryFallbackIcon(categoryName, skillName);

  const containerClasses = showContainer
    ? `${currentSize.box} rounded-lg bg-slate-100/90 border border-slate-200/70 flex items-center justify-center shrink-0 shadow-xs transition-colors group-hover:bg-white group-hover:border-slate-300`
    : 'flex items-center justify-center shrink-0';

  if (slug && !imgError) {
    return (
      <div className={`${containerClasses} ${className}`} title={skillName}>
        <img
          src={`https://cdn.simpleicons.org/${slug}`}
          alt={`${skillName} logo`}
          className={`${currentSize.img} object-contain transition-transform duration-150 group-hover:scale-105`}
          loading="lazy"
          onError={() => setImgError(true)}
        />
      </div>
    );
  }

  return (
    <div className={`${containerClasses} ${className}`} title={skillName || categoryName}>
      <FallbackIcon className={`${currentSize.icon} text-slate-600 transition-colors group-hover:text-brand-600`} />
    </div>
  );
}

export default SkillIcon;
