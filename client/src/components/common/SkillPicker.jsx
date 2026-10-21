import React, { useState, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  X,
  Check,
  Plus,
  Sparkles,
  ChevronDown,
  Layers,
  HelpCircle,
  AlertCircle,
  Tag,
} from 'lucide-react';
import { SkillIcon } from './SkillIcon.jsx';
import { Badge } from './Badge.jsx';

/**
 * SkillPicker Component
 * Fast, keyboard-navigable, accessible searchable skill selector
 * with category filtering, chip tags, tech logos, and custom skill creation.
 */
export function SkillPicker({
  categories = [],
  selectedSkills = [],
  onSelectSkill,
  onRemoveSkill,
  onCreateCustomSkill,
  placeholder = 'Search skills, technologies, or interests...',
  disabled = false,
  showCategoryHeaders = true,
  allowCustomSkills = true,
  proficiency = 'INTERMEDIATE',
  onProficiencyChange,
  showProficiencySelector = false,
  closeOnSelect = true,
  className = '',
}) {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [activeCategoryFilter, setActiveCategoryFilter] = useState('ALL');
  const [isCreatingCustom, setIsCreatingCustom] = useState(false);
  const [customCategoryId, setCustomCategoryId] = useState('');
  const [isSubmittingCustom, setIsSubmittingCustom] = useState(false);
  const [customError, setCustomError] = useState('');

  const inputRef = useRef(null);
  const dropdownRef = useRef(null);
  const listRef = useRef(null);

  // Flatten all skills with category metadata for fast local search
  const allSkills = useMemo(() => {
    const list = [];
    categories.forEach((cat) => {
      (cat.skills || []).forEach((skill) => {
        list.push({
          ...skill,
          categoryName: cat.name,
          categoryIcon: cat.icon,
        });
      });
    });
    return list;
  }, [categories]);

  // Set default custom category
  useEffect(() => {
    if (categories.length > 0 && !customCategoryId) {
      setCustomCategoryId(categories[0].id);
    }
  }, [categories, customCategoryId]);

  // Selected skill IDs set for O(1) duplicate checks
  const selectedSkillIds = useMemo(() => {
    return new Set(
      selectedSkills.map((s) => (typeof s === 'string' ? s : s.skillId || s.id))
    );
  }, [selectedSkills]);

  // Filter skills based on query and active category filter
  const filteredSkills = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    return allSkills.filter((skill) => {
      // Category filter check
      if (activeCategoryFilter !== 'ALL' && skill.categoryName !== activeCategoryFilter) {
        return false;
      }
      if (!trimmed) return true;

      const nameMatch = skill.name.toLowerCase().includes(trimmed);
      const catMatch = (skill.categoryName || '').toLowerCase().includes(trimmed);
      const descMatch = (skill.description || '').toLowerCase().includes(trimmed);
      return nameMatch || catMatch || descMatch;
    });
  }, [allSkills, query, activeCategoryFilter]);

  // Exact match check for showing "Add custom skill"
  const hasExactMatch = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return false;
    return allSkills.some((s) => s.name.toLowerCase() === trimmed);
  }, [allSkills, query]);

  // Group filtered skills by category
  const groupedSkills = useMemo(() => {
    const groups = {};
    filteredSkills.forEach((skill) => {
      const cat = skill.categoryName || 'General';
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(skill);
    });
    return groups;
  }, [filteredSkills]);

  // Reset highlight index when filtered list changes
  useEffect(() => {
    setHighlightedIndex(0);
  }, [filteredSkills.length, query]);

  // Handle outside clicks to close dropdown
  useEffect(() => {
    function handleClickOutside(e) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target) &&
        inputRef.current &&
        !inputRef.current.contains(e.target)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Keyboard navigation
  const handleKeyDown = (e) => {
    if (disabled) return;

    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      setIsOpen(true);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev < filteredSkills.length - 1 ? prev + 1 : prev
      );
      scrollHighlightedIntoView(highlightedIndex + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : 0));
      scrollHighlightedIntoView(highlightedIndex - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredSkills.length > 0 && highlightedIndex < filteredSkills.length) {
        const targetSkill = filteredSkills[highlightedIndex];
        handleSelectSkill(targetSkill);
      } else if (allowCustomSkills && query.trim() && !hasExactMatch) {
        setIsCreatingCustom(true);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    } else if (e.key === 'Backspace' && !query && selectedSkills.length > 0) {
      // Remove last skill on backspace when input is empty
      const lastSkill = selectedSkills[selectedSkills.length - 1];
      const lastId = typeof lastSkill === 'string' ? lastSkill : lastSkill.id || lastSkill.skillId;
      if (onRemoveSkill && lastId) {
        onRemoveSkill(lastId);
      }
    }
  };

  const scrollHighlightedIntoView = (index) => {
    if (!listRef.current) return;
    const items = listRef.current.querySelectorAll('[data-skill-item]');
    if (items[index]) {
      items[index].scrollIntoView({ block: 'nearest' });
    }
  };

  const handleSelectSkill = (skill) => {
    if (selectedSkillIds.has(skill.id)) {
      // Already selected; optionally toggle remove or notify
      if (onRemoveSkill) {
        onRemoveSkill(skill.id);
      }
      return;
    }

    if (onSelectSkill) {
      onSelectSkill(skill);
    }
    setQuery('');
    setIsOpen(!closeOnSelect);
    inputRef.current?.focus();
  };

  const handleCreateCustom = async (e) => {
    e?.preventDefault();
    if (!query.trim()) return;
    if (!customCategoryId) {
      setCustomError('Please select a category for this skill.');
      return;
    }

    try {
      setIsSubmittingCustom(true);
      setCustomError('');
      if (onCreateCustomSkill) {
        const created = await onCreateCustomSkill(query.trim(), customCategoryId);
        if (created) {
          handleSelectSkill(created);
        }
      }
      setIsCreatingCustom(false);
      setQuery('');
    } catch (err) {
      setCustomError(err.message || 'Failed to create custom skill.');
    } finally {
      setIsSubmittingCustom(false);
    }
  };

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Selected Skill Chips Container */}
      {selectedSkills.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <AnimatePresence>
            {selectedSkills.map((item) => {
              const skillObj = item.skill || item;
              const skillId = item.id || skillObj.id || item.skillId;
              const skillName = skillObj.name || item.name || 'Skill';
              const catName = skillObj.category?.name || item.categoryName || '';

              return (
                <motion.div
                  key={skillId}
                  initial={{ opacity: 0, scale: 0.9, y: 4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.85, y: -4 }}
                  transition={{ duration: 0.18 }}
                  className="inline-flex items-center gap-2 pl-2 pr-1.5 py-1.5 rounded-xl bg-slate-800/90 border border-white/10 shadow-xs hover:border-indigo-500/40 transition-colors group"
                >
                  <SkillIcon
                    skillName={skillName}
                    categoryName={catName}
                    size="xs"
                    showContainer={false}
                  />
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-slate-100">{skillName}</span>
                    {item.proficiency && (
                      <span className="text-[10px] font-medium text-indigo-300 bg-indigo-500/20 px-1.5 py-0.5 rounded-md border border-indigo-500/30">
                        {item.proficiency.slice(0, 3)}
                      </span>
                    )}
                  </div>
                  {onRemoveSkill && (
                    <button
                      type="button"
                      onClick={() => onRemoveSkill(skillId)}
                      disabled={disabled}
                      className="p-1 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/20 transition-colors"
                      title={`Remove ${skillName}`}
                      aria-label={`Remove ${skillName}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>

          <span className="text-[11px] font-medium text-slate-400 pl-1">
            {selectedSkills.length} selected
          </span>
        </div>
      )}

      {/* Main Search Input & Dropdown Container */}
      <div className="relative" ref={dropdownRef}>
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            disabled={disabled}
            placeholder={placeholder}
            onFocus={() => setIsOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
            }}
            onKeyDown={handleKeyDown}
            className="w-full pl-10 pr-10 py-2.5 bg-slate-900/90 border border-white/10 rounded-xl text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 transition-all shadow-xs"
            aria-autocomplete="list"
            aria-expanded={isOpen}
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              className="p-1 text-slate-400 hover:text-white absolute right-3 rounded-lg"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 pointer-events-none" />
          )}
        </div>

        {/* Dropdown Menu */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className="absolute z-50 left-0 right-0 mt-2 bg-slate-900/95 backdrop-blur-xl rounded-2xl border border-white/15 shadow-2xl overflow-hidden max-h-[300px] flex flex-col ring-1 ring-white/10"
            >
              {/* Category Quick Filter Pills */}
              {categories.length > 0 && (
                <div className="px-3 pt-2.5 pb-2 border-b border-white/10 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0 bg-slate-950/70">
                  <button
                    type="button"
                    onClick={() => setActiveCategoryFilter('ALL')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                      activeCategoryFilter === 'ALL'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-slate-800 border border-white/10 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    All Skills
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setActiveCategoryFilter(cat.name)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                        activeCategoryFilter === cat.name
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'bg-slate-800 border border-white/10 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              )}

              {/* Skill Results List */}
              <div ref={listRef} className="overflow-y-auto p-2 space-y-3 flex-1">
                {filteredSkills.length === 0 ? (
                  <div className="py-6 px-4 text-center">
                    <p className="text-xs font-semibold text-slate-200">No catalogue skills match "{query}"</p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      You can add it as a new custom campus skill below.
                    </p>

                    {allowCustomSkills && query.trim() && (
                      <button
                        type="button"
                        onClick={() => setIsCreatingCustom(true)}
                        className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 text-xs font-semibold border border-indigo-500/40 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5 text-indigo-400" />
                        <span>Add "{query.trim()}" as custom skill</span>
                      </button>
                    )}
                  </div>
                ) : (
                  Object.entries(groupedSkills).map(([catName, skills]) => (
                    <div key={catName} className="space-y-1">
                      {showCategoryHeaders && (
                        <div className="px-2.5 py-1 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          <span>{catName}</span>
                          <span>{skills.length}</span>
                        </div>
                      )}

                      <div className="space-y-0.5">
                        {skills.map((skill) => {
                          const isSelected = selectedSkillIds.has(skill.id);
                          const overallIndex = filteredSkills.indexOf(skill);
                          const isHighlighted = overallIndex === highlightedIndex;

                          return (
                            <button
                              key={skill.id}
                              type="button"
                              data-skill-item
                              onClick={() => handleSelectSkill(skill)}
                              onMouseEnter={() => setHighlightedIndex(overallIndex)}
                              className={`w-full px-2.5 py-2 rounded-xl text-left flex items-center justify-between gap-3 text-xs transition-colors ${
                                isSelected
                                  ? 'bg-indigo-500/20 text-indigo-200 border border-indigo-500/40'
                                  : isHighlighted
                                  ? 'bg-slate-800 text-white'
                                  : 'hover:bg-slate-800/60 text-slate-200'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <SkillIcon
                                  skillName={skill.name}
                                  categoryName={catName}
                                  size="sm"
                                  showContainer={true}
                                />
                                <div className="truncate">
                                  <span className="font-semibold text-white block truncate">
                                    {skill.name}
                                  </span>
                                  {skill.description && (
                                    <span className="text-[11px] text-slate-400 block truncate max-w-sm">
                                      {skill.description}
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div className="shrink-0 flex items-center gap-1.5">
                                {isSelected ? (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400 bg-emerald-500/20 px-2 py-0.5 rounded-lg border border-emerald-500/30">
                                    <Check className="w-3 h-3" />
                                    Added
                                  </span>
                                ) : (
                                  <span className="text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Plus className="w-3.5 h-3.5" />
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Bottom Quick-Add Custom Skill Bar */}
              {allowCustomSkills && query.trim() && !hasExactMatch && (
                <div className="p-2.5 bg-slate-950/80 border-t border-white/10 shrink-0 flex items-center justify-between gap-2">
                  <div className="truncate text-xs text-slate-300">
                    Not finding what you need?
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsCreatingCustom(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs border border-indigo-400/30 shadow-xs transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create "{query.trim()}"</span>
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Inline Custom Skill Creator Dialog / Expansion */}
      <AnimatePresence>
        {isCreatingCustom && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="p-4 rounded-2xl bg-slate-900/90 border border-indigo-500/40 space-y-3 shadow-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-400" />
                  <span className="text-xs font-bold text-white font-display">
                    Add Custom Skill to Directory
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCreatingCustom(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {customError && (
                <div className="p-2.5 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-300 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  <span>{customError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    Skill Name
                  </label>
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="e.g. Next.js, Rust, Blender"
                    className="w-full px-3 py-2 bg-slate-800 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                    required
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    Category
                  </label>
                  <select
                    value={customCategoryId}
                    onChange={(e) => setCustomCategoryId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-800 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsCreatingCustom(false)}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isSubmittingCustom || !query.trim()}
                  onClick={handleCreateCustom}
                  className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-xs disabled:opacity-50 transition-colors"
                >
                  {isSubmittingCustom ? 'Saving...' : 'Save & Select Skill'}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default SkillPicker;
