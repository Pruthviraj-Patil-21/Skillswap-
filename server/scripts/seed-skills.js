import { PrismaClient } from '@prisma/client';
import { generateLocalEmbedding } from '../src/services/ai.service.js';

const prisma = new PrismaClient();

export const CATEGORIES_DATA = [
  {
    name: 'Programming Languages',
    icon: 'Code',
    description: 'Core procedural, object-oriented, functional, and scripting languages',
    skills: [
      { name: 'JavaScript', desc: 'Modern ECMAScript, closures, async/await, DOM, and Node.js fundamentals.' },
      { name: 'TypeScript', desc: 'Static typing, generics, interfaces, type inference, and modern toolchains.' },
      { name: 'Python', desc: 'Pythonic programming, OOP, data structures, automation, and script design.' },
      { name: 'Java', desc: 'Enterprise Java, OOP principles, multi-threading, JVM internals, and collections.' },
      { name: 'C', desc: 'Low-level systems programming, memory management, pointers, and performance.' },
      { name: 'C++', desc: 'Modern C++ (C++17/20), STL containers, memory pointers, OOP, and algorithms.' },
      { name: 'C#', desc: '.NET ecosystem, object-oriented software, Unity game development, and LINQ.' },
      { name: 'Go', desc: 'Concurrency with goroutines, channels, microservices, and high-throughput systems.' },
      { name: 'Rust', desc: 'Memory safety without garbage collection, borrow checker, concurrency, and WebAssembly.' },
      { name: 'PHP', desc: 'Modern PHP 8+, backend scripting, Laravel ecosystem, and server architecture.' },
      { name: 'Ruby', desc: 'Dynamic programming, metaprogramming, and Ruby on Rails web framework.' },
      { name: 'Swift', desc: 'Apple platform development, Swift standard library, memory safety, and protocols.' },
      { name: 'Kotlin', desc: 'Modern expressive language for Android, coroutines, DSLs, and multiplatform.' },
      { name: 'Dart', desc: 'Object-oriented programming language optimized for client development and Flutter.' },
      { name: 'R', desc: 'Statistical computing, graphics, scientific data exploration, and bioinformatics.' },
      { name: 'MATLAB', desc: 'Matrix manipulation, numerical simulations, signal processing, and engineering.' },
      { name: 'SQL', desc: 'Relational database querying, joins, aggregations, indexing, and normalization.' },
      { name: 'HTML & CSS', desc: 'Semantic web structuring, modern CSS layouts (Flexbox, Grid), and responsive design.' },
      { name: 'Bash & Shell Scripting', desc: 'Unix automation, command line pipelines, scripting, and developer tooling.' },
    ],
  },
  {
    name: 'Frontend Development',
    icon: 'Layout',
    description: 'Client-side UI frameworks, styling engines, and modern web platforms',
    skills: [
      { name: 'React', desc: 'React component architecture, custom hooks, context, state management, and modern patterns.' },
      { name: 'React.js', desc: 'Modern frontend development with React, hooks, component state, and Tailwind CSS.' },
      { name: 'Next.js', desc: 'React framework with SSR, SSG, App Router, server actions, and edge rendering.' },
      { name: 'Vue.js', desc: 'Reactive frontend framework, Composition API, Pinia state, and single-file components.' },
      { name: 'Angular', desc: 'Component-based framework, dependency injection, TypeScript, and RxJS observables.' },
      { name: 'Svelte', desc: 'Compiler-driven UI library, run-time reactivity, store patterns, and SvelteKit.' },
      { name: 'Tailwind CSS', desc: 'Utility-first CSS framework, responsive design, custom theming, and plugins.' },
      { name: 'Bootstrap', desc: 'Responsive grid system, prebuilt UI components, and fast layout prototyping.' },
      { name: 'Sass / SCSS', desc: 'CSS preprocessor with variables, nested rules, mixins, and modular stylesheets.' },
      { name: 'Responsive Design', desc: 'Mobile-first design, fluid layouts, viewport media queries, and touch interaction.' },
      { name: 'Web Accessibility (a11y)', desc: 'WCAG standards, semantic HTML, ARIA landmarks, screen reader optimization.' },
      { name: 'UI Development', desc: 'Component libraries, design token implementation, micro-interactions, and animations.' },
      { name: 'Vite', desc: 'Next-generation frontend tooling, lightning-fast HMR, Rollup bundler, and plugins.' },
    ],
  },
  {
    name: 'Backend Development',
    icon: 'Server',
    description: 'Server architectures, REST APIs, GraphQL, microservices, and databases',
    skills: [
      { name: 'Node.js', desc: 'Event-driven JavaScript runtime, asynchronous I/O, npm packages, and server architecture.' },
      { name: 'Express.js', desc: 'Minimalist Node.js web framework for robust routing, middleware, and REST APIs.' },
      { name: 'NestJS', desc: 'Progressive TypeScript Node.js framework with modular architecture and decorators.' },
      { name: 'Django', desc: 'High-level Python web framework, built-in ORM, admin dashboard, and security.' },
      { name: 'Flask', desc: 'Lightweight, flexible Python micro-framework for REST APIs and rapid web services.' },
      { name: 'FastAPI', desc: 'Modern high-performance Python API framework with automatic OpenAPI docs and type hints.' },
      { name: 'Spring Boot', desc: 'Enterprise Java framework, inversion of control, microservices, and Spring Data.' },
      { name: 'REST APIs', desc: 'Resource-oriented API design, HTTP status codes, pagination, rate-limiting, and Swagger.' },
      { name: 'GraphQL', desc: 'Schema-first query language, resolvers, mutations, subscriptions, and Apollo Server.' },
      { name: 'Authentication & Security', desc: 'JWT tokens, OAuth2, session management, bcrypt hashing, and CSRF protection.' },
      { name: 'Microservices', desc: 'Distributed architectures, service discovery, API gateways, and asynchronous messaging.' },
    ],
  },
  {
    name: 'Full-Stack Development',
    icon: 'Layers',
    description: 'End-to-end web architectures, full-stack stacks, and system integrations',
    skills: [
      { name: 'MERN Stack', desc: 'Full-stack development using MongoDB, Express.js, React, and Node.js.' },
      { name: 'MEAN Stack', desc: 'End-to-end web application development with MongoDB, Express.js, Angular, and Node.js.' },
      { name: 'PERN Stack', desc: 'Full-stack web development with PostgreSQL, Express.js, React, and Node.js.' },
      { name: 'Full-Stack Web Development', desc: 'Comprehensive full-cycle web engineering, frontend, backend, and database.' },
      { name: 'API Integration', desc: 'Third-party REST/GraphQL integration, webhooks, payment gateways, and error handling.' },
      { name: 'System Design', desc: 'Scalable software architecture, caching, load balancing, sharding, and resilience.' },
    ],
  },
  {
    name: 'Mobile Development',
    icon: 'Smartphone',
    description: 'Cross-platform and native mobile app engineering for iOS and Android',
    skills: [
      { name: 'Flutter', desc: 'Google UI toolkit for multiplatform apps from a single codebase with Dart.' },
      { name: 'React Native', desc: 'Cross-platform mobile app development with React, native bridges, and Expo.' },
      { name: 'Android Development', desc: 'Native Android ecosystem, Activity lifecycle, Android Studio, and SDKs.' },
      { name: 'iOS Development', desc: 'Native Apple iOS app engineering, Xcode, UIKit, SwiftUI, and App Store guidelines.' },
      { name: 'Kotlin Android', desc: 'Modern Android apps with Kotlin, Jetpack Compose, Room DB, and Coroutines.' },
      { name: 'SwiftUI', desc: 'Declarative user interface framework for iOS, macOS, watchOS, and tvOS.' },
      { name: 'Mobile UI Design', desc: 'Touch ergonomics, mobile navigation patterns, gestures, and fluid transitions.' },
    ],
  },
  {
    name: 'AI & Machine Learning',
    icon: 'Brain',
    description: 'Artificial intelligence, neural architectures, deep learning, and generative models',
    skills: [
      { name: 'Artificial Intelligence', desc: 'Foundations of AI, search algorithms, heuristic agents, and intelligent systems.' },
      { name: 'Machine Learning', desc: 'Supervised and unsupervised learning, regression, classification, and cross-validation.' },
      { name: 'Deep Learning', desc: 'Artificial neural networks, backpropagation, CNNs, RNNs, and transformer models.' },
      { name: 'Generative AI', desc: 'Foundational models, text/image generation, diffusion models, and fine-tuning.' },
      { name: 'Prompt Engineering', desc: 'Context crafting, few-shot prompting, chain-of-thought, and LLM orchestration.' },
      { name: 'Natural Language Processing (NLP)', desc: 'Tokenization, embeddings, sentiment analysis, named entity recognition, and transformers.' },
      { name: 'Computer Vision', desc: 'Image processing, object detection, feature extraction, segmentation, and YOLO.' },
      { name: 'TensorFlow', desc: 'Google machine learning platform, Keras high-level API, and tensor computations.' },
      { name: 'PyTorch', desc: 'Dynamic computation graphs, model training loops, neural networks, and TorchVision.' },
      { name: 'Scikit-Learn', desc: 'Python library for classical ML algorithms, clustering, dimensional reduction, and pipelines.' },
      { name: 'OpenCV', desc: 'Real-time computer vision, image manipulation, video capture, and facial detection.' },
      { name: 'LLM Applications', desc: 'Building LLM-powered applications, RAG pipelines, vector databases, and LangChain.' },
    ],
  },
  {
    name: 'Data & Analytics',
    icon: 'BarChart3',
    description: 'Data manipulation, statistical analysis, business intelligence, and databases',
    skills: [
      { name: 'Data Analysis', desc: 'Exploratory data analysis (EDA), trend identification, metrics, and actionable reporting.' },
      { name: 'Data Science', desc: 'Data wrangling, statistical hypothesis testing, predictive modeling, and feature engineering.' },
      { name: 'Data Visualization', desc: 'Visual storytelling with interactive charts, dashboard layout, and human perception.' },
      { name: 'Microsoft Excel', desc: 'Advanced spreadsheets, pivot tables, VLOOKUP/XLOOKUP, formulas, and dashboards.' },
      { name: 'Power BI', desc: 'Microsoft business intelligence platform, DAX queries, Power Query, and interactive reports.' },
      { name: 'Tableau', desc: 'Visual business analytics, interactive dashboard creation, workbooks, and data connections.' },
      { name: 'Statistics', desc: 'Probability theory, normal distributions, p-values, hypothesis tests, and variance.' },
      { name: 'Pandas', desc: 'Python DataFrames, series, indexing, data cleaning, aggregation, and merging.' },
      { name: 'NumPy', desc: 'High-performance N-dimensional numerical arrays, linear algebra, and vector math in Python.' },
      { name: 'Data Engineering', desc: 'Data modeling, schema design, batch and stream processing, and data warehousing.' },
      { name: 'ETL Pipelines', desc: 'Extract, transform, load workflows, data orchestration, validation, and scheduling.' },
      { name: 'PostgreSQL', desc: 'Advanced open-source relational database, complex queries, JSONB, and indexing.' },
      { name: 'MySQL', desc: 'Popular relational DBMS, transaction handling, schema design, and query optimization.' },
      { name: 'MongoDB', desc: 'NoSQL document database, BSON collections, indexing, aggregation pipeline, and Mongoose.' },
      { name: 'Redis', desc: 'In-memory key-value data store, caching strategies, pub/sub messaging, and sessions.' },
    ],
  },
  {
    name: 'Cloud & DevOps',
    icon: 'Cloud',
    description: 'Cloud hosting platforms, containerization, orchestration, and CI/CD pipelines',
    skills: [
      { name: 'AWS', desc: 'Amazon Web Services, EC2, S3, RDS, Lambda, IAM permissions, and VPC architecture.' },
      { name: 'Microsoft Azure', desc: 'Azure virtual machines, Blob storage, App Services, Entra ID, and cloud networking.' },
      { name: 'Google Cloud Platform (GCP)', desc: 'Compute Engine, Cloud Storage, BigQuery, Cloud Run, and IAM security.' },
      { name: 'Docker', desc: 'Containerization, Dockerfiles, multi-stage builds, docker-compose, and volume mapping.' },
      { name: 'Kubernetes', desc: 'Container orchestration, Pods, Deployments, Services, Ingress, and cluster management.' },
      { name: 'Git', desc: 'Distributed version control, branching strategies, merge conflicts, rebasing, and commits.' },
      { name: 'GitHub', desc: 'Pull requests, code review, issues, releases, organization governance, and collaboration.' },
      { name: 'GitHub Actions', desc: 'CI/CD workflow automation, automated test execution, deployment pipelines, and secrets.' },
      { name: 'CI/CD', desc: 'Continuous Integration & Continuous Deployment principles, test automation, and release gates.' },
      { name: 'Linux', desc: 'Linux system administration, file permissions, shell commands, process management, and SSH.' },
      { name: 'Computer Networking', desc: 'OSI model, TCP/IP, DNS, HTTP/HTTPS, subnets, routing protocols, and firewalls.' },
      { name: 'Terraform', desc: 'Infrastructure as Code (IaC), declarative cloud resource provisioning, and state files.' },
    ],
  },
  {
    name: 'Cybersecurity',
    icon: 'Shield',
    description: 'Offensive and defensive security, ethical hacking, cryptography, and network defense',
    skills: [
      { name: 'Ethical Hacking', desc: 'Authorized penetration testing, reconnaissance, privilege escalation, and security ethics.' },
      { name: 'Penetration Testing', desc: 'System vulnerability testing, exploitation methods, reporting, and remediation.' },
      { name: 'Network Security', desc: 'Firewalls, intrusion detection/prevention systems (IDS/IPS), packet sniffing, and VPNs.' },
      { name: 'Web Application Security', desc: 'Defending against XSS, SQL injection, CSRF, insecure deserialization, and IDOR.' },
      { name: 'Cryptography', desc: 'Symmetric and asymmetric encryption, hashing, RSA, AES, digital signatures, and PKI.' },
      { name: 'Digital Forensics', desc: 'Incident response, memory analysis, disk imaging, artifact extraction, and audit trails.' },
      { name: 'OWASP Top 10', desc: 'Understanding and mitigating the most critical web application security vulnerabilities.' },
      { name: 'Vulnerability Assessment', desc: 'Security scanning, CVE tracking, patch management, and risk score calculation.' },
    ],
  },
  {
    name: 'Design & Creative',
    icon: 'Palette',
    description: 'Product design, UI/UX, 3D modelling, visual arts, and multimedia production',
    skills: [
      { name: 'UI/UX Design', desc: 'User-centered design processes, information architecture, wireframing, and design thinking.' },
      { name: 'Figma', desc: 'Collaborative UI design, autolayout, components, design systems, and clickable prototyping.' },
      { name: 'Figma UI/UX Design', desc: 'Wireframing, UI prototyping, design systems, autolayout, and interactive user flows.' },
      { name: 'Adobe Photoshop', desc: 'Raster image editing, photo manipulation, layer masks, retouching, and digital graphics.' },
      { name: 'Adobe Illustrator', desc: 'Vector artwork, logo creation, branding assets, typography, and SVG illustration.' },
      { name: 'Graphic Design', desc: 'Visual hierarchy, composition, color theory, balance, and commercial branding assets.' },
      { name: 'Logo Design', desc: 'Memorable brand marks, conceptual sketching, geometric precision, and brand identity.' },
      { name: 'Typography', desc: 'Font pairing, kerning, leading, type hierarchy, and readability in digital interfaces.' },
      { name: 'Video Editing', desc: 'Non-linear video editing, pacing, b-roll, audio synchronization, and color grading.' },
      { name: 'Motion Graphics', desc: 'Animated titles, UI micro-animations, After Effects keyframing, and kinetic typography.' },
      { name: 'Blender', desc: '3D modeling, lighting, materials, UV unwrapping, rendering engines, and visual assets.' },
      { name: '3D Modelling', desc: 'Polygon modeling, topology, subdivision surfaces, hard-surface modeling, and asset export.' },
      { name: 'Animation', desc: 'Principles of animation, timing, squash and stretch, rigging, and keyframe motion.' },
      { name: 'Photography', desc: 'Exposure triangle, composition, portraiture, lighting techniques, and RAW processing.' },
    ],
  },
  {
    name: 'Business & Management',
    icon: 'Briefcase',
    description: 'Leadership, product delivery, commercial strategy, and project methodologies',
    skills: [
      { name: 'Entrepreneurship', desc: 'Startup validation, lean canvas, customer discovery, minimum viable products, and pitching.' },
      { name: 'Marketing', desc: 'Target audience identification, value propositions, branding strategy, and campaign execution.' },
      { name: 'Digital Marketing', desc: 'Online customer acquisition, conversion funnels, analytics tracking, and social ads.' },
      { name: 'SEO', desc: 'Search engine optimization, keyword research, on-page optimization, and technical site health.' },
      { name: 'Content Writing', desc: 'Engaging storytelling, technical blogging, copywriting, and clear written messaging.' },
      { name: 'Business Analysis', desc: 'Requirements gathering, stakeholder interviews, process flows, and cost-benefit analysis.' },
      { name: 'Project Management', desc: 'Scope management, task scheduling, risk mitigation, milestones, and deliverable tracking.' },
      { name: 'Product Management', desc: 'Product vision, feature prioritization, user stories, roadmapping, and metrics (KPIs).' },
      { name: 'Public Speaking', desc: 'Stage presence, speech structuring, vocal variety, audience engagement, and confidence.' },
      { name: 'Leadership', desc: 'Team empowerment, empathetic leadership, conflict resolution, and vision communication.' },
      { name: 'Communication', desc: 'Interpersonal effectiveness, active listening, clear email communication, and negotiation.' },
      { name: 'Sales & Pitching', desc: 'Value-based selling, objection handling, presentation decks, and building trust.' },
      { name: 'Finance & Accounting', desc: 'Budgeting, financial statements, cash flow management, valuation, and unit economics.' },
    ],
  },
  {
    name: 'Academic & Engineering',
    icon: 'BookOpen',
    description: 'Computer science core theory, physical sciences, mathematics, and hardware',
    skills: [
      { name: 'Data Structures and Algorithms', desc: 'Arrays, linked lists, trees, graphs, sorting, dynamic programming, and complexity.' },
      { name: 'Operating Systems', desc: 'Process scheduling, threads, virtual memory, paging, file systems, and concurrency.' },
      { name: 'Database Management Systems (DBMS)', desc: 'Relational algebra, ACID properties, transaction isolation, ER modeling, and indexing.' },
      { name: 'Computer Networks', desc: 'Packet switching, IP addressing, TCP congestion control, DNS, and HTTP protocols.' },
      { name: 'Computer Organization & Architecture', desc: 'CPU design, instruction sets (MIPS/RISC-V), pipelining, caching, and assembly.' },
      { name: 'Mathematics', desc: 'Calculus, linear algebra, multivariable analysis, probability, and mathematical proofs.' },
      { name: 'Electronics', desc: 'Semiconductors, operational amplifiers, diode circuits, transistors, and power supplies.' },
      { name: 'Internet of Things (IoT)', desc: 'Microcontrollers, sensor integration, ESP32, MQTT protocol, and IoT architectures.' },
      { name: 'Embedded Systems', desc: 'Firmware programming, microcontrollers, real-time operating systems (RTOS), and I2C/SPI.' },
      { name: 'Robotics', desc: 'Kinematics, actuator control, ROS (Robot Operating System), sensors, and path planning.' },
      { name: 'CAD Design', desc: 'Computer-aided design, 3D parametric modeling, mechanical assembly, and technical drafting.' },
      { name: 'Circuit Design', desc: 'Schematic capture, PCB layout, signal integrity, prototyping, and circuit debugging.' },
      { name: 'Technical Writing', desc: 'Documentation writing, API references, research reports, and clear engineering specs.' },
    ],
  },
  {
    name: 'Student & Life Skills',
    icon: 'Sparkles',
    description: 'Campus life, career advancement, soft skills, peer tutoring, and personal growth',
    skills: [
      { name: 'English Communication', desc: 'Fluency, professional vocabulary, business correspondence, and conversational confidence.' },
      { name: 'Foreign Languages', desc: 'Second language acquisition, vocabulary retention, grammar structures, and speaking practice.' },
      { name: 'Peer Tutoring', desc: 'Guiding fellow students through difficult coursework, breaking down complex concepts.' },
      { name: 'Exam Preparation', desc: 'Structured revision methodologies, active recall, spaced repetition, and time allocation.' },
      { name: 'Presentation Skills', desc: 'Slide deck design, visual clarity, audience interaction, and impactful delivery.' },
      { name: 'Resume Building', desc: 'Crafting ATS-compliant resumes, highlighting project impact, and tailoring for internships.' },
      { name: 'Interview Preparation', desc: 'Behavioral interview techniques (STAR method), technical interview prep, and mock questions.' },
      { name: 'Competitive Programming', desc: 'Algorithmic problem solving, Codeforces/LeetCode practice, speed coding, and edge cases.' },
      { name: 'Hackathons', desc: 'Rapid product prototyping, 24-hour sprints, MVP scoping, and team coordination.' },
      { name: 'Academic Research', desc: 'Literature reviews, methodology design, paper drafting, citation styles, and peer review.' },
      { name: 'Music & Instruments', desc: 'Music theory, rhythm reading, instrument practice techniques, and musical ear training.' },
      { name: 'Acoustic Guitar', desc: 'Chord progressions, fingerpicking patterns, strumming rhythm, and song accompaniment.' },
      { name: 'Vocal Singing', desc: 'Breath control, pitch accuracy, vocal range expansion, resonance, and song interpretation.' },
      { name: 'Drawing & Illustration', desc: 'Perspective drawing, shading, figure sketching, linework, and creative illustration.' },
      { name: 'Fitness & Workout', desc: 'Strength training form, workout routine design, cardiovascular health, and wellness.' },
      { name: 'Cooking & Culinary Arts', desc: 'Meal prep, knife skills, seasoning fundamentals, kitchen safety, and quick recipes.' },
    ],
  },
];

async function seedSkills() {
  console.log('[Seed] Populating rich skill catalogue without clearing user accounts...');

  let totalCategories = 0;
  let totalSkills = 0;

  for (const catData of CATEGORIES_DATA) {
    // Upsert Category
    const category = await prisma.skillCategory.upsert({
      where: { name: catData.name },
      update: {
        icon: catData.icon,
        description: catData.description,
      },
      create: {
        name: catData.name,
        icon: catData.icon,
        description: catData.description,
      },
    });
    totalCategories++;

    // Upsert Skills
    for (const skillItem of catData.skills) {
      const textToEmbed = `${skillItem.name} ${catData.name} ${skillItem.desc}`;
      const emb = generateLocalEmbedding(textToEmbed);

      await prisma.skill.upsert({
        where: { name: skillItem.name },
        update: {
          categoryId: category.id,
          description: skillItem.desc,
          embedding: JSON.stringify(emb),
        },
        create: {
          name: skillItem.name,
          categoryId: category.id,
          description: skillItem.desc,
          embedding: JSON.stringify(emb),
        },
      });
      totalSkills++;
    }
  }

  console.log(`[Seed] Success! Upserted ${totalCategories} categories and ${totalSkills} skills.`);
}

seedSkills()
  .catch((e) => {
    console.error('[Seed Error]:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
