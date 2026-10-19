/**
 * Standalone Realistic Preview Data
 * Used strictly for UI component demonstrations, tests, and preview states.
 * Maintained completely separate from production API data.
 */

export const PREVIEW_STUDENTS = [
  {
    id: 'preview-aarav',
    fullName: 'Aarav Sharma',
    email: 'aarav.sharma@apex.edu',
    collegeId: 'CS22B045',
    isVerified: true,
    profile: {
      department: 'Computer Science & Engineering',
      year: '3rd Year',
      bio: 'Fullstack web enthusiast building student utilities. Passionate about React, Node.js, and clean software architecture.',
      availability: 'Mon & Wed after 5 PM, Weekends anytime',
      karmaScore: 4.9,
      totalExchanges: 4,
    },
    skills: [
      { id: 's1', name: 'React.js', category: 'Software Development', type: 'TEACH', proficiency: 'ADVANCED' },
      { id: 's2', name: 'Node.js & Express', category: 'Software Development', type: 'TEACH', proficiency: 'INTERMEDIATE' },
      { id: 's3', name: 'Flutter', category: 'Software Development', type: 'LEARN', proficiency: 'BEGINNER' },
    ],
  },
  {
    id: 'preview-priya',
    fullName: 'Priya Patel',
    email: 'priya.patel@apex.edu',
    collegeId: 'IT21B012',
    isVerified: true,
    profile: {
      department: 'Information Technology',
      year: '4th Year',
      bio: 'Mobile application developer with 2 published Flutter apps. Looking to swap mobile architecture tips for React state management.',
      availability: 'Tues & Thurs 4 PM - 7 PM, Sat mornings',
      karmaScore: 5.0,
      totalExchanges: 6,
    },
    skills: [
      { id: 's4', name: 'Flutter', category: 'Software Development', type: 'TEACH', proficiency: 'ADVANCED' },
      { id: 's5', name: 'Android (Kotlin)', category: 'Software Development', type: 'TEACH', proficiency: 'INTERMEDIATE' },
      { id: 's6', name: 'React.js', category: 'Software Development', type: 'LEARN', proficiency: 'INTERMEDIATE' },
    ],
  },
  {
    id: 'preview-rohit',
    fullName: 'Rohit Verma',
    email: 'rohit.verma@apex.edu',
    collegeId: 'DES23B008',
    isVerified: true,
    profile: {
      department: 'Design & Media',
      year: '2nd Year',
      bio: 'Product designer passionate about accessibility and Figma design systems. Love turning developer wireframes into interactive prototypes.',
      availability: 'Weekdays after 6 PM, Sunday afternoons',
      karmaScore: 4.8,
      totalExchanges: 3,
    },
    skills: [
      { id: 's7', name: 'Figma UI/UX Design', category: 'Design & UI/UX', type: 'TEACH', proficiency: 'ADVANCED' },
      { id: 's8', name: 'Frontend Dev', category: 'Software Development', type: 'LEARN', proficiency: 'BEGINNER' },
    ],
  },
  {
    id: 'preview-ananya',
    fullName: 'Ananya Singh',
    email: 'ananya.singh@apex.edu',
    collegeId: 'DS22B031',
    isVerified: true,
    profile: {
      department: 'Data Science & AI',
      year: '3rd Year',
      bio: 'Researching campus ML pipelines. Love discussing pandas, data cleaning, and statistical modeling in Python.',
      availability: 'Flexible on weekends',
      karmaScore: 4.9,
      totalExchanges: 5,
    },
    skills: [
      { id: 's9', name: 'Python for Data Science', category: 'AI & Data Science', type: 'TEACH', proficiency: 'ADVANCED' },
      { id: 's10', name: 'Machine Learning', category: 'AI & Data Science', type: 'TEACH', proficiency: 'ADVANCED' },
    ],
  },
];

export const PREVIEW_CATEGORIES = [
  { id: 'cat-1', name: 'Software Development', count: 18 },
  { id: 'cat-2', name: 'AI & Data Science', count: 12 },
  { id: 'cat-3', name: 'Design & UI/UX', count: 9 },
  { id: 'cat-4', name: 'Cloud & DevOps', count: 7 },
  { id: 'cat-5', name: 'Academics & Mathematics', count: 14 },
  { id: 'cat-6', name: 'Languages & Writing', count: 6 },
];
