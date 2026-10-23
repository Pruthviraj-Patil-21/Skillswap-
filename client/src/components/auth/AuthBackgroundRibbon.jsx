import React from 'react';

// Diverse authentic student profile data matching the reference image's cards
const RIBBON_STUDENTS = [
  {
    id: 1,
    name: 'Maya',
    subtitle: 'Interaction Design',
    color: 'bg-emerald-500',
    img: '/students/student-7.jpg',
  },
  {
    id: 2,
    name: 'Karan',
    subtitle: 'Computer Science',
    color: 'bg-blue-500',
    img: '/students/student-2.jpg',
  },
  {
    id: 3,
    name: 'Ananya',
    subtitle: 'Data Science',
    color: 'bg-pink-500',
    img: '/students/student-3.jpg',
  },
  {
    id: 4,
    name: 'Rohan',
    subtitle: 'Robotics & AI',
    color: 'bg-violet-500',
    img: '/students/student-4.jpg',
  },
  {
    id: 5,
    name: 'Priya',
    subtitle: 'UI/UX Systems',
    color: 'bg-cyan-500',
    img: '/students/student-5.jpg',
  },
  {
    id: 6,
    name: 'Vikram',
    subtitle: 'Software Eng',
    color: 'bg-amber-500',
    img: '/students/student-6.jpg',
  },
  {
    id: 7,
    name: 'Sneha',
    subtitle: 'Digital Media',
    color: 'bg-purple-500',
    img: '/students/student-1.jpg',
  },
  {
    id: 8,
    name: 'Aarav',
    subtitle: 'Cloud Infra',
    color: 'bg-blue-600',
    img: '/students/student-8.jpg',
  },
  {
    id: 9,
    name: 'Kavya',
    subtitle: 'Product Design',
    color: 'bg-rose-500',
    img: '/students/student-3.jpg',
  },
  {
    id: 10,
    name: 'Dev',
    subtitle: 'Machine Learning',
    color: 'bg-indigo-500',
    img: '/students/student-2.jpg',
  },
  {
    id: 11,
    name: 'Diya',
    subtitle: 'Computer Vision',
    color: 'bg-teal-500',
    img: '/students/student-5.jpg',
  },
  {
    id: 12,
    name: 'Samir',
    subtitle: 'Cybersecurity',
    color: 'bg-sky-500',
    img: '/students/student-4.jpg',
  },
];

export function AuthBackgroundRibbon() {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 overflow-hidden pointer-events-none select-none z-0"
      style={{
        background: '#f6f6f6',
      }}
    >
      {/* 3D Perspective Scene Container for Diagonal Card Ribbon */}
      <div
        className="absolute inset-0 flex items-center justify-center"
        style={{
          perspective: '1200px',
          perspectiveOrigin: '50% 50%',
        }}
      >
        {/* Diagonal track extending from bottom-left to top-right */}
        <div
          className="relative w-[1800px] h-[900px] flex items-center justify-center"
          style={{
            transform: 'rotate(-26deg) translateY(-20px)',
            filter: 'blur(3px)',
            opacity: 0.96,
          }}
        >
          <div className="flex items-center gap-6 sm:gap-7 lg:gap-8 translate-x-[-40px]">
            {RIBBON_STUDENTS.map((student, idx) => (
              <div
                key={`${student.id}-${idx}`}
                className="relative shrink-0 rounded-2xl bg-white overflow-hidden"
                style={{
                  width: '128px',
                  height: '240px',
                  transform: 'rotateY(-24deg) rotateX(12deg)',
                  boxShadow: '-16px 24px 32px -4px rgba(0, 0, 0, 0.16), -4px 8px 12px rgba(0, 0, 0, 0.08)',
                  border: '1px solid rgba(0, 0, 0, 0.06)',
                }}
              >
                {/* Student Photo */}
                <div className="w-full h-[155px] bg-slate-100 overflow-hidden relative">
                  <img
                    src={student.img}
                    alt={student.name}
                    className="w-full h-full object-cover"
                    loading="eager"
                  />
                  {/* Subtle shine overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/15 via-transparent to-transparent pointer-events-none" />
                </div>

                {/* Card Bottom Meta */}
                <div className="p-3 bg-white flex flex-col justify-between h-[85px]">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-bold text-slate-800 tracking-tight leading-none">
                      {student.name}
                    </span>
                    <span className={`w-2.5 h-2.5 rounded-full ${student.color} shadow-xs shrink-0`} />
                  </div>
                  <div className="space-y-1.5 mt-auto">
                    <span className="text-[10px] font-medium text-slate-400 block truncate leading-none">
                      {student.subtitle}
                    </span>
                    <div className="flex items-center gap-1.5 pt-1">
                      <div className="h-1.5 w-10 bg-slate-200 rounded-full" />
                      <div className="h-1.5 w-4 bg-slate-200 rounded-full" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default AuthBackgroundRibbon;
