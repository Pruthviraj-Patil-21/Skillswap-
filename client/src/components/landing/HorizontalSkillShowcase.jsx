import React, { useRef, useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Star,
  Repeat,
  ArrowRight,
  GraduationCap,
  Award,
  Sparkles,
  Search,
} from 'lucide-react';
import { Badge } from '../common/Badge.jsx';
import { Button } from '../common/Button.jsx';
import { CircularCarousel } from '../ui/CircularCarousel.jsx';
import { getMediaUrl, getInitials } from '../../utils/media.js';

// Real SkillSwap categories & authentic imagery showcasing student mastery
const CAROUSEL_SKILLS = [
  {
    src: '/skills/cloud.jpg',
    alt: 'Docker, Kubernetes and Cloud Systems Architecture',
    title: 'Docker & Kubernetes',
    subtitle: 'Aarav Sharma • Cloud & DevOps',
    category: 'Cloud & DevOps',
  },
  {
    src: '/skills/design.jpg',
    alt: 'Figma UI/UX Design Systems and Mobile Prototyping',
    title: 'Figma UI/UX Systems',
    subtitle: 'Priya Patel • Design & Creative',
    category: 'Design & Creative',
  },
  {
    src: '/skills/photo.jpg',
    alt: 'Cinema Camera Rig & DaVinci Resolve Color Grading',
    title: 'Cinema & Color Grading',
    subtitle: 'Sneha Rao • Video & Media Production',
    category: 'Video & Media Production',
  },
  {
    src: '/skills/music.jpg',
    alt: 'Audio Workstation, Synthesizers and Sound Mixing',
    title: 'Music & Audio Mixing',
    subtitle: 'Kavya Nair • Sound & Creative Arts',
    category: 'Sound & Creative Arts',
  },
  {
    src: '/skills/academic.jpg',
    alt: 'Peer tutoring in Computer Science Algorithms and DSA',
    title: 'Algorithms & Mentorship',
    subtitle: 'Vikram Reddy • Engineering & Academics',
    category: 'Engineering & Academics',
  },
  {
    src: '/skills/cloud.jpg',
    alt: 'AWS Cloud Microservices and CI/CD Pipelines',
    title: 'Cloud Infrastructure',
    subtitle: 'Aarav Sharma • Cloud & DevOps',
    category: 'Cloud & DevOps',
  },
  {
    src: '/skills/design.jpg',
    alt: 'Design Thinking, User Research and Component Tokens',
    title: 'Product Prototyping',
    subtitle: 'Priya Patel • Design & Creative',
    category: 'Design & Creative',
  },
  {
    src: '/skills/photo.jpg',
    alt: 'Studio Lighting, Cinematography and Storyboarding',
    title: 'Filmmaking & Lighting',
    subtitle: 'Sneha Rao • Video & Media Production',
    category: 'Video & Media Production',
  },
  {
    src: '/skills/music.jpg',
    alt: 'Beat Production, MIDI Keyboards and Mastering',
    title: 'Electronic Audio Design',
    subtitle: 'Kavya Nair • Sound & Creative Arts',
    category: 'Sound & Creative Arts',
  },
  {
    src: '/skills/academic.jpg',
    alt: 'Discrete Mathematics, Graph Algorithms and Exam Prep',
    title: 'DSA & Graph Algorithms',
    subtitle: 'Vikram Reddy • Engineering & Academics',
    category: 'Engineering & Academics',
  },
];

// Curated verified campus student profiles showcasing authentic reciprocal skill exchanges
const FEATURED_PROFILES = [
  {
    id: 'student-aarav',
    studentName: 'Aarav Sharma',
    department: 'Computer Science',
    year: '3rd Year',
    avatarUrl: '',
    rating: '4.9',
    totalExchanges: 39,
    category: 'Cloud & DevOps',
    teachesSkill: 'Docker & Kubernetes',
    teachesLevel: 'ADVANCED',
    wantsSkill: 'Figma UI/UX Systems',
    description: 'Can guide you through modern container orchestration, Dockerfiles, and cloud deployment in exchange for Figma design mentorship.',
    availability: 'Weekdays 5–8 PM',
  },
  {
    id: 'student-priya',
    studentName: 'Priya Patel',
    department: 'Interaction Design',
    year: '4th Year',
    avatarUrl: '',
    rating: '5.0',
    totalExchanges: 44,
    category: 'Design & Creative',
    teachesSkill: 'Figma Design Systems',
    teachesLevel: 'ADVANCED',
    wantsSkill: 'React Frontend & Hooks',
    description: 'Will teach auto-layout, component tokens, and interactive prototyping. Looking to partner with a developer to turn designs into live code.',
    availability: 'Weekends & Evenings',
  },
  {
    id: 'student-rohan',
    studentName: 'Rohan Mehra',
    department: 'AI & Data Science',
    year: '3rd Year',
    avatarUrl: '',
    rating: '4.8',
    totalExchanges: 28,
    category: 'Engineering & Academics',
    teachesSkill: 'Python & PyTorch',
    teachesLevel: 'INTERMEDIATE',
    wantsSkill: 'Docker & Cloud Systems',
    description: 'Comfortable with deep learning pipelines and neural nets. Want to learn Dockerizing models for clean cloud deployment.',
    availability: 'Tues / Thurs 4–7 PM',
  },
  {
    id: 'student-sneha',
    studentName: 'Sneha Rao',
    department: 'Media & Communications',
    year: '3rd Year',
    avatarUrl: '',
    rating: '4.9',
    totalExchanges: 32,
    category: 'Video & Media Production',
    teachesSkill: 'DaVinci Resolve Color Grading',
    teachesLevel: 'ADVANCED',
    wantsSkill: 'Sound & Audio Mixing',
    description: 'Experienced video colorist and editor. Seeking peers in audio engineering to collaborate on short campus documentary films.',
    availability: 'Mon / Wed 5–8 PM',
  },
  {
    id: 'student-vikram',
    studentName: 'Vikram Reddy',
    department: 'Software Engineering',
    year: '2nd Year',
    avatarUrl: '',
    rating: '4.7',
    totalExchanges: 21,
    category: 'Engineering & Academics',
    teachesSkill: 'Data Structures & Algorithms',
    teachesLevel: 'ADVANCED',
    wantsSkill: 'Flutter Mobile App Dev',
    description: 'Passionate about graph algorithms, dynamic programming, and interview prep. Seeking a peer to learn cross-platform mobile apps.',
    availability: 'Flexible Campus Hours',
  },
  {
    id: 'student-kavya',
    studentName: 'Kavya Nair',
    department: 'Digital Arts',
    year: '3rd Year',
    avatarUrl: '',
    rating: '5.0',
    totalExchanges: 36,
    category: 'Sound & Creative Arts',
    teachesSkill: 'Audio Production & DAW',
    teachesLevel: 'ADVANCED',
    wantsSkill: 'UI/UX Design Systems',
    description: 'Proficient in Ableton Live, MIDI composition, and vocal mixing. Looking to learn product design principles for portfolio apps.',
    availability: 'Friday afternoons',
  },
];

const CATEGORIES = [
  'ALL',
  'Cloud & DevOps',
  'Design & Creative',
  'Video & Media Production',
  'Sound & Creative Arts',
  'Engineering & Academics',
];

export function HorizontalSkillShowcase({ realItems = [] }) {
  const navigate = useNavigate();
  const scrollContainerRef = useRef(null);

  const [activeCategory, setActiveCategory] = useState('ALL');
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  // Filter out automated vitest test artifacts from database listings
  const validRealItems = realItems.filter((item) => {
    const name = item.skill?.name || '';
    return name && !name.toLowerCase().startsWith('test');
  });

  // Merge real items from API with authentic fallback profiles
  const displayItems = validRealItems.length >= 4
    ? validRealItems.slice(0, 10).map((item, idx) => ({
        id: item.id || `real-${idx}`,
        studentId: item.student?.id,
        studentName: item.student?.fullName || 'Student Peer',
        department: item.student?.department || 'Computer Science',
        year: item.student?.year || 'Student',
        avatarUrl: item.student?.avatarUrl || '',
        rating: item.student?.karmaScore ? Number(item.student.karmaScore).toFixed(1) : '4.9',
        totalExchanges: item.student?.totalExchanges || 12,
        category: item.skill?.category || 'Cloud & DevOps',
        teachesSkill: item.skill?.name || 'Peer Mastery',
        teachesLevel: item.proficiency || 'ADVANCED',
        wantsSkill: 'Reciprocal Learning',
        description: item.description || `Verified campus peer offering collaborative study and skill swap sessions.`,
        availability: item.student?.availability || 'Campus Library / Lab',
      }))
    : FEATURED_PROFILES;

  const filteredProfiles = activeCategory === 'ALL'
    ? displayItems
    : displayItems.filter((i) => i.category.toLowerCase().includes(activeCategory.toLowerCase()));

  // Items for CircularCarousel panorama animation
  const carouselItems = activeCategory === 'ALL'
    ? CAROUSEL_SKILLS
    : CAROUSEL_SKILLS.filter((i) => i.category.toLowerCase().includes(activeCategory.toLowerCase()));

  // Ensure enough items for the 3D cylinder geometry (fallback to full array if category has few)
  const items = carouselItems.length >= 4 ? carouselItems : CAROUSEL_SKILLS;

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
  }, [filteredProfiles]);

  const scrollByOffset = (offset) => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };

  const handleCarouselItemClick = (item) => {
    navigate(`/discover?q=${encodeURIComponent(item.title)}`);
  };

  return (
    <section
      id="skills-showcase"
      className="py-16 sm:py-20 bg-slate-50/70 dark:bg-[#070b14] border-b border-slate-200/80 dark:border-white/5 relative overflow-hidden transition-colors duration-200"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-6">
          <div className="space-y-2">
            <Badge variant="indigo" className="gap-1.5 w-fit">
              <GraduationCap className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
              <span>Verified Peer Exchanges</span>
            </Badge>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight font-display">
              Active Student Peer Exchanges
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
              Direct barter exchanges from verified peers ready to swap skills one-on-one. Rotate the 3D panorama below or connect with student peers directly.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto">
            <Link to="/discover">
              <Button variant="secondary" size="sm" className="gap-1.5 rounded-xl border-slate-300 dark:border-white/10">
                <Search className="w-3.5 h-3.5" />
                <span>Search Full Directory</span>
              </Button>
            </Link>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 scrollbar-none text-xs">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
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

        {/* ======================================================== */}
        {/* CIRCULAR CAROUSEL 3D PANORAMA ANIMATION                  */}
        {/* ======================================================== */}
        <div className="relative w-full h-[380px] sm:h-[440px] my-6 rounded-3xl bg-slate-950/80 border border-slate-200/60 dark:border-white/10 shadow-2xl overflow-hidden flex items-center justify-center backdrop-blur-xl">
          {/* Atmospheric vignette */}
          <div className="pointer-events-none absolute inset-0 bg-radial from-transparent via-black/40 to-black/80 z-10" />

          <CircularCarousel
            items={items}
            preset="panorama"
            intro="assemble"
            cardWidth={220}
            aspectRatio={1}
            speed={14}
            captions
            tilt={0}
            perspective={1800}
            onItemClick={handleCarouselItemClick}
            className="w-full h-full"
          />

          {/* Interactive Navigation Guide Indicator */}
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 z-20 px-3.5 py-1 rounded-full bg-slate-900/90 text-slate-300 border border-white/15 text-[11px] font-semibold backdrop-blur-md shadow-lg flex items-center gap-2">
            <Sparkles className="w-3 h-3 text-cyan-400" />
            <span>‹ Drag to rotate 3D skill cylinder • Click card to match ›</span>
          </div>
        </div>

        {/* ======================================================== */}
        {/* ACTIVE STUDENT PEER LISTINGS TRACK                       */}
        {/* ======================================================== */}
        <div className="mt-10 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Verified Peer Profiles</span>
                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                  ({filteredProfiles.length} available)
                </span>
              </h3>
            </div>

            {/* Glide Controls */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollByOffset(-360)}
                disabled={!canScrollLeft}
                className="p-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-xs"
                aria-label="Scroll listings left"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollByOffset(360)}
                disabled={!canScrollRight}
                className="p-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-xs"
                aria-label="Scroll listings right"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Horizontal Scrolling Cards */}
          <div
            ref={scrollContainerRef}
            onScroll={checkScroll}
            className="flex gap-5 overflow-x-auto pt-2 pb-4 scroll-smooth snap-x snap-mandatory overscroll-x-contain"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {filteredProfiles.map((item, idx) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-20px' }}
                transition={{ duration: 0.3, delay: idx * 0.04 }}
                className="w-[310px] sm:w-[350px] shrink-0 snap-start flex flex-col justify-between rounded-3xl bg-white/95 dark:bg-slate-900/90 border border-slate-200/90 dark:border-white/10 p-5 sm:p-6 shadow-xl shadow-slate-200/40 dark:shadow-black/50 hover:border-brand-500/50 hover:-translate-y-1 transition-all duration-200 group"
              >
                <div>
                  {/* Student Header */}
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="flex items-center gap-3">
                      <div className="relative w-12 h-12 rounded-2xl overflow-hidden bg-gradient-to-tr from-brand-600 via-indigo-600 to-violet-600 text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-sm">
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
                          <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" title="Verified College Student" />
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {item.department} • {item.year}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-bold shrink-0">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span>{item.rating}</span>
                    </div>
                  </div>

                  {/* Skill Exchange Pair */}
                  <div className="space-y-2.5 mb-4">
                    <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-white/5 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400 flex items-center gap-1">
                          <Award className="w-3 h-3" />
                          <span>Offers Mastery</span>
                        </span>
                        <span className="text-[10px] font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/20 px-2 py-0.5 rounded-full border border-indigo-200 dark:border-indigo-500/30">
                          {item.teachesLevel}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {item.teachesSkill}
                      </p>
                    </div>

                    <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-white/5 space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400 flex items-center gap-1">
                        <Repeat className="w-3 h-3" />
                        <span>Seeking Peer In</span>
                      </span>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {item.wantsSkill}
                      </p>
                    </div>
                  </div>

                  {/* Description */}
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2 mb-4">
                    {item.description}
                  </p>
                </div>

                {/* Footer Action */}
                <div className="pt-3.5 border-t border-slate-100 dark:border-white/10 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                    {item.availability}
                  </span>
                  <Link to="/discover">
                    <Button
                      variant="secondary"
                      size="xs"
                      className="gap-1 font-bold rounded-xl shrink-0 group-hover:bg-brand-600 group-hover:text-white group-hover:border-brand-600 transition-colors"
                    >
                      <span>Connect</span>
                      <ArrowRight className="w-3 h-3" />
                    </Button>
                  </Link>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Bottom Banner */}
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-between p-4 rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-white/10 shadow-xs text-xs text-slate-600 dark:text-slate-400 gap-3">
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
