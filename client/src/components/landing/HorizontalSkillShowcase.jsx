import React, { useRef, useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Star,
  Repeat,
  Compass,
} from 'lucide-react';
import { Badge } from '../common/Badge.jsx';
import { Button } from '../common/Button.jsx';
import { SkillIcon } from '../common/SkillIcon.jsx';
import { getMediaUrl, getInitials } from '../../utils/media.js';

// Curated campus skills showcasing real reciprocal exchanges
const FEATURED_EXCHANGES = [
  {
    id: 'feat-1',
    studentName: 'Aarav Sharma',
    department: 'Computer Science',
    year: 'Year 3',
    avatarUrl: '',
    rating: '4.9',
    category: 'Frontend Development',
    teachesSkill: 'React & Next.js',
    teachesLevel: 'ADVANCED',
    wantsSkill: 'Figma & UI Design',
    description: 'Can guide you through modern React hooks, server components, and production deployment in exchange for Figma design mentorship.',
  },
  {
    id: 'feat-2',
    studentName: 'Priya Patel',
    department: 'Interaction Design',
    year: 'Year 4',
    avatarUrl: '',
    rating: '5.0',
    category: 'Design & Creative',
    teachesSkill: 'Figma Design Systems',
    teachesLevel: 'ADVANCED',
    wantsSkill: 'Frontend Dev',
    description: 'Will teach auto-layout, component tokens, and user testing. Looking to partner with a developer to turn designs into live code.',
  },
  {
    id: 'feat-3',
    studentName: 'Rohan Mehra',
    department: 'AI & Data Science',
    year: 'Year 3',
    avatarUrl: '',
    rating: '4.8',
    category: 'AI & Machine Learning',
    teachesSkill: 'Python & PyTorch',
    teachesLevel: 'INTERMEDIATE',
    wantsSkill: 'Docker & DevOps',
    description: 'Comfortable with data preprocessing, deep neural nets, and transformers. Want to learn Dockerizing models for clean cloud deployment.',
  },
  {
    id: 'feat-4',
    studentName: 'Sneha Rao',
    department: 'Information Technology',
    year: 'Year 3',
    avatarUrl: '',
    rating: '4.9',
    category: 'Cloud & DevOps',
    teachesSkill: 'Docker & CI/CD Pipelines',
    teachesLevel: 'ADVANCED',
    wantsSkill: 'Machine Learning',
    description: 'Hands-on containerization and automated GitHub Actions. Want to understand machine learning workflows and dataset pipelines.',
  },
  {
    id: 'feat-5',
    studentName: 'Vikram Reddy',
    department: 'Software Engineering',
    year: 'Year 2',
    avatarUrl: '',
    rating: '4.7',
    category: 'Programming Languages',
    teachesSkill: 'Data Structures & Algorithms',
    teachesLevel: 'ADVANCED',
    wantsSkill: 'Flutter Mobile',
    description: 'Passionate about graph algorithms, dynamic programming, and interview prep. Seeking a peer to learn cross-platform mobile apps.',
  },
  {
    id: 'feat-6',
    studentName: 'Ananya Singh',
    department: 'Computer Engineering',
    year: 'Year 4',
    avatarUrl: '',
    rating: '5.0',
    category: 'Mobile Development',
    teachesSkill: 'Flutter & Dart',
    teachesLevel: 'ADVANCED',
    wantsSkill: 'Backend Node.js',
    description: 'Built multiple production Flutter apps with clean state management. Want to expand into building resilient REST and GraphQL APIs.',
  },
];

export function HorizontalSkillShowcase({ realItems = [] }) {
  const scrollContainerRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [activeCategory, setActiveCategory] = useState('ALL');

  // Merge real items if available, otherwise use curated high-fidelity exchanges
  const displayItems = realItems.length > 0
    ? realItems.slice(0, 8).map((item, idx) => ({
        id: item.id || `real-${idx}`,
        studentName: item.student?.fullName || 'Student Peer',
        department: item.student?.department || 'Engineering',
        year: item.student?.year ? `Year ${item.student.year}` : 'Student',
        avatarUrl: item.student?.avatarUrl || '',
        rating: item.student?.karmaScore ? (Math.min(5, 4.5 + item.student.karmaScore / 100)).toFixed(1) : '4.9',
        category: item.skill?.category || 'Technology',
        teachesSkill: item.skill?.name || 'Peer Skill',
        teachesLevel: item.proficiency || 'INTERMEDIATE',
        wantsSkill: 'Peer Collaboration',
        description: item.description || `Offers peer sessions in ${item.skill?.name || 'skill'} for fellow college students.`,
      }))
    : FEATURED_EXCHANGES;

  const categories = ['ALL', 'Frontend Development', 'Design & Creative', 'AI & Machine Learning', 'Cloud & DevOps', 'Mobile Development'];

  const filteredItems = activeCategory === 'ALL'
    ? displayItems
    : displayItems.filter((i) => i.category.toLowerCase().includes(activeCategory.toLowerCase()));

  const checkScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 20);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 20);
  };

  useEffect(() => {
    checkScroll();
    window.addEventListener('resize', checkScroll);
    return () => window.removeEventListener('resize', checkScroll);
  }, [filteredItems]);

  const scrollBy = (offset) => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };

  return (
    <section className="py-20 bg-slate-50/60 dark:bg-[#070b14] border-y border-slate-200/80 dark:border-white/5 relative overflow-hidden transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div className="space-y-3 max-w-2xl">
            <Badge variant="indigo" className="gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
              <span>Campus Skill Directory Showcase</span>
            </Badge>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Featured Peer Exchanges Happening Now
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
              Explore skills students are actively offering and requesting. Discover a match and send an exchange request with zero friction.
            </p>
          </div>

          {/* Glide Navigation Controls */}
          <div className="flex items-center gap-2 self-start md:self-end">
            <button
              type="button"
              onClick={() => scrollBy(-360)}
              disabled={!canScrollLeft}
              className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-xs"
              aria-label="Scroll left"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => scrollBy(360)}
              disabled={!canScrollRight}
              className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-xs"
              aria-label="Scroll right"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 scrollbar-none text-xs">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-3.5 py-1.5 rounded-full font-semibold whitespace-nowrap transition-all ${
                activeCategory === cat
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900/80 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/10 hover:border-brand-400'
              }`}
            >
              {cat === 'ALL' ? 'All Skill Categories' : cat}
            </button>
          ))}
        </div>

        {/* Horizontal Scrolling Track */}
        <div
          ref={scrollContainerRef}
          onScroll={checkScroll}
          className="flex gap-5 overflow-x-auto pt-3 pb-6 scroll-smooth snap-x snap-mandatory overscroll-x-contain"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {filteredItems.map((item, idx) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-20px' }}
              transition={{ duration: 0.35, delay: idx * 0.05 }}
              className="w-[310px] sm:w-[350px] shrink-0 snap-start flex flex-col justify-between rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-white/10 p-5 shadow-xs dark:shadow-xl hover:border-brand-400 dark:hover:border-indigo-500/40 hover:-translate-y-1.5 transition-all duration-200 group"
            >
              <div>
                {/* Student Header */}
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3">
                    <div className="relative w-11 h-11 rounded-2xl overflow-hidden bg-gradient-to-tr from-brand-600 to-indigo-600 text-white font-black text-sm flex items-center justify-center shrink-0 shadow-xs">
                      {item.avatarUrl ? (
                        <img
                          src={getMediaUrl(item.avatarUrl)}
                          alt={item.studentName}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.target.style.display = 'none';
                          }}
                        />
                      ) : null}
                      <span className={item.avatarUrl ? 'sr-only' : ''}>
                        {getInitials(item.studentName)}
                      </span>
                    </div>

                    <div>
                      <div className="flex items-center gap-1.5">
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-300 transition-colors">
                          {item.studentName}
                        </h4>
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {item.department} • {item.year}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-bold">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    <span>{item.rating}</span>
                  </div>
                </div>

                {/* Exchange Pair Details */}
                <div className="space-y-2.5 mb-4">
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-white/5 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400 block">
                      Can Teach
                    </span>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        {item.teachesSkill}
                      </span>
                      <Badge variant="indigo" size="xs">
                        {item.teachesLevel}
                      </Badge>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-white/5 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400 block">
                      Wants To Learn
                    </span>
                    <span className="text-xs font-bold text-slate-900 dark:text-white block">
                      {item.wantsSkill}
                    </span>
                  </div>
                </div>

                {/* Description */}
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2 mb-4">
                  {item.description}
                </p>
              </div>

              {/* Action */}
              <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Zero cost • Barter
                </span>
                <Link to="/discover">
                  <Button variant="secondary" size="xs" className="gap-1 font-bold rounded-lg">
                    <span>View Profile</span>
                    <ArrowRight className="w-3 h-3" />
                  </Button>
                </Link>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Bottom Banner */}
        <div className="mt-4 flex flex-col sm:flex-row items-center justify-between p-4 rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-white/10 shadow-xs text-xs text-slate-600 dark:text-slate-400 gap-3">
          <div className="flex items-center gap-2.5">
            <Repeat className="w-4 h-4 text-brand-600 dark:text-brand-400 shrink-0" />
            <span>Have a skill to share? Add it to your profile and connect with verified peers instantly.</span>
          </div>
          <Link to="/register" className="shrink-0 font-bold text-brand-600 dark:text-brand-400 hover:underline inline-flex items-center gap-1">
            <span>List Your Skills</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

      </div>
    </section>
  );
}

export default HorizontalSkillShowcase;

