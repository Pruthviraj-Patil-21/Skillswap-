import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const count = await prisma.post.count();
  if (count > 0) {
    console.log(`[Seed Posts] Already found ${count} posts in database. Skipping.`);
    return;
  }

  // Find students
  const aarav = await prisma.user.findUnique({ where: { email: 'aarav.sharma@apex.edu' } });
  const priya = await prisma.user.findUnique({ where: { email: 'priya.patel@apex.edu' } });
  const rohan = await prisma.user.findUnique({ where: { email: 'rohan.verma@apex.edu' } });
  const sneha = await prisma.user.findUnique({ where: { email: 'sneha.iyer@apex.edu' } });

  if (!aarav || !priya) {
    console.log('[Seed Posts] Core student accounts not found. Run main seed first.');
    return;
  }

  // Find skills
  const reactSkill = await prisma.skill.findFirst({ where: { name: { contains: 'React', mode: 'insensitive' } } });
  const pythonSkill = await prisma.skill.findFirst({ where: { name: { contains: 'Python', mode: 'insensitive' } } });
  const figmaSkill = await prisma.skill.findFirst({ where: { name: { contains: 'Figma', mode: 'insensitive' } } });
  const dockerSkill = await prisma.skill.findFirst({ where: { name: { contains: 'Docker', mode: 'insensitive' } } });
  const mlSkill = await prisma.skill.findFirst({ where: { name: { contains: 'Machine Learning', mode: 'insensitive' } } });

  const postsData = [
    {
      authorId: aarav.id,
      title: 'Won 1st Runner-Up at Smart India Hackathon 2026! 🏆',
      description: 'Super thrilled to announce our team won 2nd place in the Smart Campus AI track at SIH! We engineered an autonomous student laboratory scheduler using React, Node.js, and PyTorch. Huge thanks to all my peers at Apex Institute for peer testing!',
      category: 'HACKATHON',
      skills: reactSkill ? [reactSkill.id] : [],
      mediaUrls: [],
      likesCount: 14,
      commentsCount: 3,
    },
    {
      authorId: priya.id,
      title: 'Completed AWS Certified Solutions Architect - Associate! ☁️',
      description: 'After 3 months of rigorous studying and hands-on VPC and ECS labs, I finally passed the AWS Solutions Architect exam with a score of 892/1000! Eager to help anyone in the department preparing for cloud certifications.',
      category: 'CERTIFICATE',
      skills: dockerSkill ? [dockerSkill.id] : [],
      mediaUrls: [],
      likesCount: 22,
      commentsCount: 5,
    },
    {
      authorId: (rohan || aarav).id,
      title: 'Launched Open-Source Peer Code Review CLI Tool 🚀',
      description: 'Just published `git-peer-verify` to npm! A lightweight terminal tool for students to review peer pull requests with automated linter summaries. Check out the GitHub repository and feel free to contribute.',
      category: 'PROJECT',
      skills: pythonSkill ? [pythonSkill.id] : [],
      mediaUrls: [],
      likesCount: 19,
      commentsCount: 2,
    },
    {
      authorId: (sneha || priya).id,
      title: 'Finished Google UX Professional Specialization 🎨',
      description: 'Deepened my design foundations in wireframing, usability heuristics, and accessible mobile design systems. Created high-fidelity prototypes in Figma and conducted 12 student user testing interviews.',
      category: 'COURSE',
      skills: figmaSkill ? [figmaSkill.id] : [],
      mediaUrls: [],
      likesCount: 11,
      commentsCount: 1,
    },
  ];

  for (const p of postsData) {
    const post = await prisma.post.create({
      data: {
        authorId: p.authorId,
        title: p.title,
        description: p.description,
        category: p.category,
        mediaUrls: p.mediaUrls,
        likesCount: p.likesCount,
        commentsCount: p.commentsCount,
      },
    });

    if (p.skills.length > 0) {
      await prisma.postSkill.createMany({
        data: p.skills.map((sId) => ({
          postId: post.id,
          skillId: sId,
        })),
      });
    }

    // Add a comment to SIH post
    if (p.category === 'HACKATHON' && priya) {
      await prisma.postComment.create({
        data: {
          postId: post.id,
          authorId: priya.id,
          content: 'Huge congratulations Aarav! The demo looked incredible at the campus showcase.',
        },
      });
    }
  }

  console.log(`[Seed Posts] Successfully created ${postsData.length} initial campus achievement posts!`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
