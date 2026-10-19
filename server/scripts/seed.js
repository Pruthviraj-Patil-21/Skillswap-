import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { generateLocalEmbedding } from '../src/services/ai.service.js';

const prisma = new PrismaClient();

async function main() {
  console.log('[Seed] Starting database seeding for SkillSwap Campus...');

  // 1. Clear existing data in reverse dependency order
  await prisma.auditLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.feedback.deleteMany();
  await prisma.sessionDetail.deleteMany();
  await prisma.message.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.exchangeRequest.deleteMany();
  await prisma.blockedUser.deleteMany();
  await prisma.report.deleteMany();
  await prisma.userSkill.deleteMany();
  await prisma.skill.deleteMany();
  await prisma.skillCategory.deleteMany();
  await prisma.studentProfile.deleteMany();
  await prisma.user.deleteMany();

  console.log('[Seed] Cleared old records.');

  // Common password hash for test accounts: 'Password123!'
  const defaultPasswordHash = await bcrypt.hash('Password123!', 10);

  // 2. Create Skill Categories
  const categoriesData = [
    { name: 'Software Development', icon: 'Code', description: 'Web, mobile, desktop, and backend development' },
    { name: 'AI & Data Science', icon: 'Brain', description: 'Machine learning, data analysis, deep learning, and statistics' },
    { name: 'Design & UI/UX', icon: 'Palette', description: 'Product design, Figma, wireframing, and user research' },
    { name: 'Cloud & DevOps', icon: 'Cloud', description: 'AWS, Docker, CI/CD, and Linux administration' },
    { name: 'Academics & Mathematics', icon: 'BookOpen', description: 'Calculus, linear algebra, discrete math, and algorithms' },
    { name: 'Languages & Communication', icon: 'Languages', description: 'Technical writing, public speaking, and foreign languages' },
    { name: 'Hardware & Embedded', icon: 'Cpu', description: 'Arduino, IoT, robotics, and circuit design' },
  ];

  const categories = {};
  for (const cat of categoriesData) {
    const created = await prisma.skillCategory.create({ data: cat });
    categories[cat.name] = created;
  }
  console.log(`[Seed] Created ${Object.keys(categories).length} skill categories.`);

  // 3. Create Skills with embeddings
  const skillsData = [
    // Software Development
    { name: 'React.js', category: 'Software Development', desc: 'Modern frontend development with React, hooks, component state, and Tailwind CSS.' },
    { name: 'Flutter', category: 'Software Development', desc: 'Cross-platform mobile app development with Dart, responsive widgets, and state management.' },
    { name: 'Node.js & Express', category: 'Software Development', desc: 'Backend REST API development, middleware, JWT authentication, and database access.' },
    { name: 'Android (Kotlin)', category: 'Software Development', desc: 'Native Android application development using Kotlin, Jetpack Compose, and Coroutines.' },
    { name: 'Data Structures & Algorithms', category: 'Software Development', desc: 'Mastering arrays, trees, graphs, dynamic programming, and interview prep in C++/Java.' },
    
    // AI & Data Science
    { name: 'Python for Data Science', category: 'AI & Data Science', desc: 'Data manipulation and analysis using NumPy, Pandas, Matplotlib, and Jupyter Notebooks.' },
    { name: 'Machine Learning Fundamentals', category: 'AI & Data Science', desc: 'Supervised and unsupervised learning, Scikit-learn, regression, clustering, and model evaluation.' },
    { name: 'Deep Learning & PyTorch', category: 'AI & Data Science', desc: 'Neural networks, computer vision, NLP transformers, and training models with PyTorch.' },

    // Design & UI/UX
    { name: 'Figma UI/UX Design', category: 'Design & UI/UX', desc: 'Wireframing, UI prototyping, design systems, autolayout, and interactive user flows.' },
    { name: 'Product Research & Usability', category: 'Design & UI/UX', desc: 'User interviews, usability testing, heuristics, and creating user journey maps.' },

    // Cloud & DevOps
    { name: 'Docker & Containerization', category: 'Cloud & DevOps', desc: 'Building Docker images, multi-stage builds, docker-compose, and container networking.' },
    { name: 'AWS Cloud Basics', category: 'Cloud & DevOps', desc: 'Core AWS services including EC2, S3, RDS, IAM roles, and basic cloud architecture.' },

    // Academics & Mathematics
    { name: 'Calculus & Linear Algebra', category: 'Academics & Mathematics', desc: 'Multivariable calculus, matrix decompositions, eigenvalues, and vector spaces for engineering.' },
    { name: 'Discrete Mathematics', category: 'Academics & Mathematics', desc: 'Graph theory, combinatorics, proof methods, and propositional logic for computer science.' },
  ];

  const skills = {};
  for (const s of skillsData) {
    const text = `${s.name} ${s.category} ${s.desc}`;
    const emb = generateLocalEmbedding(text);
    const created = await prisma.skill.create({
      data: {
        name: s.name,
        categoryId: categories[s.category].id,
        description: s.desc,
        embedding: JSON.stringify(emb),
      },
    });
    skills[s.name] = created;
  }
  console.log(`[Seed] Created ${Object.keys(skills).length} skills with embeddings.`);

  // 4. Create Project Team / Administrator Accounts
  const adminUsers = [
    {
      fullName: 'Alex Mercer (Project Lead)',
      email: 'admin.platform@apex.edu',
      role: 'PLATFORM_ADMIN',
      collegeId: 'FAC-2024-001',
      dept: 'Computer Science & Engineering',
    },
    {
      fullName: 'Dean Sarah Jenkins',
      email: 'admin.college@apex.edu',
      role: 'COLLEGE_ADMIN',
      collegeId: 'FAC-2024-002',
      dept: 'Academic Affairs',
    },
    {
      fullName: 'Devon Patel (Tech Lead)',
      email: 'admin.tech@apex.edu',
      role: 'TECHNICAL_ADMIN',
      collegeId: 'FAC-2024-003',
      dept: 'Campus IT Infrastructure',
    },
    {
      fullName: 'Maya Lin (Moderator)',
      email: 'admin.moderator@apex.edu',
      role: 'COLLEGE_ADMIN',
      collegeId: 'FAC-2024-004',
      dept: 'Student Affairs',
    },
  ];

  for (const adm of adminUsers) {
    await prisma.user.create({
      data: {
        fullName: adm.fullName,
        email: adm.email,
        passwordHash: defaultPasswordHash,
        role: adm.role,
        isVerified: true,
        verificationStatus: 'APPROVED',
        collegeId: adm.collegeId,
        profile: {
          create: {
            department: adm.dept,
            year: 'Faculty / Staff',
            bio: 'Campus administrator ensuring a safe and productive learning community on SkillSwap.',
          },
        },
      },
    });
  }
  console.log(`[Seed] Created ${adminUsers.length} administrator team accounts.`);

  // 5. Create Verified Student Accounts
  const studentsData = [
    {
      fullName: 'Aarav Sharma',
      email: 'aarav.sharma@apex.edu',
      collegeId: 'CS22B045',
      dept: 'Computer Science',
      year: '3rd Year',
      bio: 'Fullstack enthusiast building web apps. Happy to teach React & Node.js in exchange for Flutter or UI/UX help!',
      availability: 'Mon & Wed after 5 PM, Weekends anytime',
      karmaScore: 4.9,
      totalExchanges: 4,
      teaches: [
        { skill: 'React.js', prof: 'ADVANCED', desc: 'Can teach hooks, state management, and modern component architecture with hands-on practice.' },
        { skill: 'Node.js & Express', prof: 'INTERMEDIATE', desc: 'Experienced in building RESTful APIs, JWT authentication, and Prisma integration.' },
      ],
      learns: [
        { skill: 'Flutter', prof: 'BEGINNER', desc: 'Looking to build my first cross-platform mobile app.' },
        { skill: 'Figma UI/UX Design', prof: 'BEGINNER', desc: 'Want to make my developer prototypes look cleaner and more professional.' },
      ],
    },
    {
      fullName: 'Priya Patel',
      email: 'priya.patel@apex.edu',
      collegeId: 'IT21B012',
      dept: 'Information Technology',
      year: '4th Year',
      bio: 'Mobile application developer with 2 published Flutter apps. Looking to learn React.js and AWS cloud fundamentals.',
      availability: 'Tues & Thurs 4 PM - 7 PM, Sat mornings',
      karmaScore: 5.0,
      totalExchanges: 6,
      teaches: [
        { skill: 'Flutter', prof: 'ADVANCED', desc: 'Deep knowledge of widget lifecycle, responsive layouts, animations, and Riverpod.' },
        { skill: 'Android (Kotlin)', prof: 'INTERMEDIATE', desc: 'Native Android architecture, Jetpack components, and Kotlin best practices.' },
      ],
      learns: [
        { skill: 'React.js', prof: 'INTERMEDIATE', desc: 'Want to level up in modern web frontend frameworks.' },
        { skill: 'AWS Cloud Basics', prof: 'BEGINNER', desc: 'Preparing for cloud certifications.' },
      ],
    },
    {
      fullName: 'Rohit Verma',
      email: 'rohit.verma@apex.edu',
      collegeId: 'DES23B008',
      dept: 'Design & Media',
      year: '2nd Year',
      bio: 'Product designer passionate about accessible user experiences. I can help developers transform wireframes into slick Figma prototypes.',
      availability: 'Weekdays after 6 PM, Sunday afternoons',
      karmaScore: 4.8,
      totalExchanges: 3,
      teaches: [
        { skill: 'Figma UI/UX Design', prof: 'ADVANCED', desc: 'Auto-layout master, component variants, design tokens, and user flow prototyping.' },
        { skill: 'Product Research & Usability', prof: 'INTERMEDIATE', desc: 'Learn how to test your app with actual campus users and synthesize feedback.' },
      ],
      learns: [
        { skill: 'React.js', prof: 'BEGINNER', desc: 'Excited to learn how to code my own design designs in code.' },
      ],
    },
    {
      fullName: 'Ananya Singh',
      email: 'ananya.singh@apex.edu',
      collegeId: 'DS22B031',
      dept: 'Data Science & AI',
      year: '3rd Year',
      bio: 'Researching ML applications on campus. Love discussing data pipelines, feature engineering, and model training in Python.',
      availability: 'Flexible on weekends, Friday evenings',
      karmaScore: 4.9,
      totalExchanges: 5,
      teaches: [
        { skill: 'Python for Data Science', prof: 'ADVANCED', desc: 'Hands-on Pandas, data cleaning, statistical modeling, and EDA techniques.' },
        { skill: 'Machine Learning Fundamentals', prof: 'ADVANCED', desc: 'From linear regression to ensemble models and gradient boosting.' },
      ],
      learns: [
        { skill: 'Docker & Containerization', prof: 'BEGINNER', desc: 'Want to learn how to containerize and serve ML model APIs.' },
      ],
    },
    {
      fullName: 'Vikram Reddy',
      email: 'vikram.reddy@apex.edu',
      collegeId: 'CS23B099',
      dept: 'Computer Science',
      year: '2nd Year',
      bio: 'Competitive programmer and problem solver. Looking to swap algorithms guidance for machine learning mentorship.',
      availability: 'Everyday 7 PM - 10 PM',
      karmaScore: 4.7,
      totalExchanges: 2,
      teaches: [
        { skill: 'Data Structures & Algorithms', prof: 'ADVANCED', desc: 'Tree traversals, graph algorithms, dynamic programming patterns, and time complexity.' },
        { skill: 'Discrete Mathematics', prof: 'INTERMEDIATE', desc: 'Logic, proofs, set theory, and graph theory problem solving.' },
      ],
      learns: [
        { skill: 'Machine Learning Fundamentals', prof: 'BEGINNER', desc: 'Want to transition from pure algorithmic problem solving to ML.' },
      ],
    },
    {
      fullName: 'Sneha Gupta',
      email: 'sneha.gupta@apex.edu',
      collegeId: 'ECE24B015',
      dept: 'Electronics & Communication',
      year: '1st Year',
      bio: 'Freshman curious about web development and hardware IoT projects. Excited to join the campus community.',
      availability: 'Weekends',
      karmaScore: 5.0,
      totalExchanges: 0,
      isPending: true, // Verification Queue test account
      teaches: [
        { skill: 'Calculus & Linear Algebra', prof: 'INTERMEDIATE', desc: 'Aced engineering mathematics and happy to tutor freshmen!' },
      ],
      learns: [
        { skill: 'Python for Data Science', prof: 'BEGINNER', desc: 'Starting from scratch with Python scripting.' },
      ],
    },
  ];

  const studentUsers = {};
  for (const s of studentsData) {
    const isVerified = !s.isPending;
    const user = await prisma.user.create({
      data: {
        fullName: s.fullName,
        email: s.email,
        passwordHash: defaultPasswordHash,
        role: 'STUDENT',
        isVerified,
        verificationStatus: isVerified ? 'APPROVED' : 'PENDING',
        collegeId: s.collegeId,
        studentIdCardUrl: s.isPending ? '/placeholder-id-card.png' : null,
        verificationNotes: s.isPending ? 'Uploaded student ID card awaiting college admin review.' : 'Verified student identity.',
        profile: {
          create: {
            department: s.dept,
            year: s.year,
            bio: s.bio,
            availability: s.availability,
            karmaScore: s.karmaScore,
            totalExchanges: s.totalExchanges,
          },
        },
      },
      include: { profile: true },
    });

    studentUsers[s.email] = user;

    // Attach skills
    for (const t of s.teaches) {
      const targetSkill = skills[t.skill];
      if (targetSkill) {
        const text = `${targetSkill.name} ${t.desc}`;
        const emb = generateLocalEmbedding(text);
        await prisma.userSkill.create({
          data: {
            profileId: user.profile.id,
            skillId: targetSkill.id,
            type: 'TEACH',
            proficiency: t.prof,
            description: t.desc,
            embedding: JSON.stringify(emb),
          },
        });
      }
    }

    for (const l of s.learns) {
      const targetSkill = skills[l.skill];
      if (targetSkill) {
        await prisma.userSkill.create({
          data: {
            profileId: user.profile.id,
            skillId: targetSkill.id,
            type: 'LEARN',
            proficiency: l.prof,
            description: l.desc,
          },
        });
      }
    }
  }
  console.log(`[Seed] Created ${Object.keys(studentUsers).length} student accounts with listed skills.`);

  // 6. Create realistic sample active & completed exchanges
  const aarav = studentUsers['aarav.sharma@apex.edu'];
  const priya = studentUsers['priya.patel@apex.edu'];
  const rohit = studentUsers['rohit.verma@apex.edu'];

  // Exchange 1: Aarav & Priya (ACCEPTED - active conversation for Flutter <-> React)
  const exchange1 = await prisma.exchangeRequest.create({
    data: {
      senderId: aarav.id,
      receiverId: priya.id,
      skillWantedId: skills['Flutter'].id,
      skillOfferedId: skills['React.js'].id,
      status: 'ACCEPTED',
      message: 'Hi Priya! I saw you have published Flutter apps. I am building a mobile version of my campus web app and would love some guidance on Flutter architecture!',
    },
  });

  const conv1 = await prisma.conversation.create({
    data: {
      exchangeRequestId: exchange1.id,
      participant1Id: aarav.id,
      participant2Id: priya.id,
    },
  });

  await prisma.message.createMany({
    data: [
      {
        conversationId: conv1.id,
        senderId: aarav.id,
        content: 'Hey Priya! Thanks for accepting the exchange request!',
        createdAt: new Date(Date.now() - 3600000 * 2),
      },
      {
        conversationId: conv1.id,
        senderId: priya.id,
        content: 'Hey Aarav! Super excited to swap skills. I have been wanting to level up my React state management anyway.',
        createdAt: new Date(Date.now() - 3600000),
      },
      {
        conversationId: conv1.id,
        senderId: aarav.id,
        content: 'Awesome. Shall we meet at the Campus Library Room 3B this Thursday at 4 PM?',
        createdAt: new Date(Date.now() - 1800000),
      },
    ],
  });

  // Session proposal for Exchange 1
  await prisma.sessionDetail.create({
    data: {
      exchangeRequestId: exchange1.id,
      proposedById: aarav.id,
      scheduledAt: new Date(Date.now() + 86400000 * 2), // 2 days from now
      locationType: 'IN_PERSON',
      locationDetails: 'Campus Library, Collaborative Room 3B',
      notes: 'First 45 mins: Flutter state management walkthrough. Second 45 mins: React component state & hooks.',
      status: 'CONFIRMED',
    },
  });

  // Exchange 2: Aarav & Rohit (COMPLETED with Feedback)
  const exchange2 = await prisma.exchangeRequest.create({
    data: {
      senderId: rohit.id,
      receiverId: aarav.id,
      skillWantedId: skills['React.js'].id,
      skillOfferedId: skills['Figma UI/UX Design'].id,
      status: 'COMPLETED',
      message: 'Hey Aarav, can we swap React fundamentals for Figma design system tips?',
      completedAt: new Date(Date.now() - 86400000),
    },
  });

  // Feedback for completed exchange
  await prisma.feedback.createMany({
    data: [
      {
        exchangeRequestId: exchange2.id,
        authorId: rohit.id,
        recipientId: aarav.id,
        rating: 5,
        comment: 'Aarav is an incredible peer teacher! Explained React hooks so clearly with real code examples.',
        skillId: skills['React.js'].id,
      },
      {
        exchangeRequestId: exchange2.id,
        authorId: aarav.id,
        recipientId: rohit.id,
        rating: 5,
        comment: 'Rohit showed me auto-layout and design token best practices in Figma. Highly recommended!',
        skillId: skills['Figma UI/UX Design'].id,
      },
    ],
  });

  // 7. Create a Sample Moderation Report
  await prisma.report.create({
    data: {
      reporterId: aarav.id,
      reportedUserId: priya.id,
      reason: 'Off-topic test inquiry',
      details: 'Automated test report to demonstrate the administrative moderation queue and resolution workflow.',
      status: 'PENDING',
    },
  });

  console.log('[Seed] Database seeding completed successfully.');
  console.log('\n================ TEST CREDENTIALS ================');
  console.log('Password for ALL accounts: Password123!');
  console.log('\nStudent Accounts:');
  console.log('- aarav.sharma@apex.edu (Verified Student - React & Node.js)');
  console.log('- priya.patel@apex.edu (Verified Student - Flutter & Android)');
  console.log('- rohit.verma@apex.edu (Verified Student - Figma UI/UX)');
  console.log('- ananya.singh@apex.edu (Verified Student - Python & ML)');
  console.log('- sneha.gupta@apex.edu (Pending Verification Student)');
  console.log('\nAdministrator Accounts:');
  console.log('- admin.platform@apex.edu (PLATFORM_ADMIN)');
  console.log('- admin.college@apex.edu (COLLEGE_ADMIN)');
  console.log('- admin.tech@apex.edu (TECHNICAL_ADMIN)');
  console.log('==================================================\n');
}

main()
  .catch((e) => {
    console.error('[Seed Error]:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
