#!/usr/bin/env node

/**
 * SkillSwap Campus — Administrator Provisioning Script
 *
 * Safe, out-of-band bootstrap script to provision the first Platform Administrator
 * or create authorized campus administrators without hardcoded credentials.
 *
 * Usage:
 *   node scripts/create-admin.js --email admin@apex.edu --password "SecurePass123!" --name "Dr. Jennifer Vance" --role PLATFORM_ADMIN --department "Computer Science"
 *
 * Flags:
 *   --email        (Required) Institutional college email address
 *   --password     (Required) Strong initial password (min 8 chars, 1 uppercase, 1 number)
 *   --name         (Required) Full name of administrator
 *   --role         (Optional) PLATFORM_ADMIN (default), COLLEGE_ADMIN, or TECHNICAL_ADMIN
 *   --department   (Optional) Department / Office (default: 'Campus Administration')
 */

import readline from 'readline';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Parse CLI arguments
function parseArgs() {
  const args = process.argv.slice(2);
  const params = {};
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg.startsWith('--')) {
      const key = arg.slice(2);
      const next = args[i + 1];
      if (next && !next.startsWith('--')) {
        params[key] = next;
        i++;
      } else {
        params[key] = true;
      }
    }
  }
  return params;
}

function prompt(query) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  return new Promise((resolve) =>
    rl.question(query, (ans) => {
      rl.close();
      resolve(ans.trim());
    })
  );
}

function validatePassword(password) {
  if (!password || password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!/[A-Z]/.test(password)) {
    return 'Password must include at least one uppercase letter.';
  }
  if (!/[0-9]/.test(password)) {
    return 'Password must include at least one numeric digit.';
  }
  return null;
}

async function main() {
  console.log('\n======================================================');
  console.log('  SkillSwap Campus — Administrator Provisioning Tool  ');
  console.log('======================================================\n');

  const args = parseArgs();

  let email = args.email;
  let password = args.password;
  let name = args.name;
  let role = (args.role || 'PLATFORM_ADMIN').toUpperCase();
  let department = args.department || 'Campus Administration';

  // Interactive prompts if CLI arguments were not provided
  if (!email) {
    email = await prompt('Enter administrator college email: ');
  }
  if (!name) {
    name = await prompt('Enter administrator full name: ');
  }
  if (!password) {
    password = await prompt('Enter strong initial password: ');
  }
  if (!args.role) {
    const inputRole = await prompt('Enter role [PLATFORM_ADMIN / COLLEGE_ADMIN / TECHNICAL_ADMIN] (Default: PLATFORM_ADMIN): ');
    if (inputRole) role = inputRole.toUpperCase();
  }

  const validRoles = ['PLATFORM_ADMIN', 'COLLEGE_ADMIN', 'TECHNICAL_ADMIN'];
  if (!validRoles.includes(role)) {
    console.error(`\n[ERROR]: Invalid role '${role}'. Must be one of: ${validRoles.join(', ')}`);
    process.exit(1);
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    console.error('\n[ERROR]: Invalid email format provided.');
    process.exit(1);
  }

  const pwdErr = validatePassword(password);
  if (pwdErr) {
    console.error(`\n[ERROR]: ${pwdErr}`);
    process.exit(1);
  }

  const normalizedEmail = email.toLowerCase().trim();
  console.log(`\n[INFO]: Checking account status for ${normalizedEmail}...`);

  const existing = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    include: { profile: true },
  });

  const passwordHash = await bcrypt.hash(password, 10);
  let adminUser;
  let actionType = 'FIRST_ADMIN_BOOTSTRAP';

  if (existing) {
    actionType = 'ADMINISTRATOR_APPOINTED';
    adminUser = await prisma.user.update({
      where: { id: existing.id },
      data: {
        role,
        passwordHash,
        isVerified: true,
        verificationStatus: 'APPROVED',
        isSuspended: false,
      },
    });

    if (existing.profile) {
      await prisma.studentProfile.update({
        where: { id: existing.profile.id },
        data: { department },
      });
    } else {
      await prisma.studentProfile.create({
        data: {
          userId: existing.id,
          department,
          year: 'Faculty / Staff',
          bio: 'Authorized campus platform administrator.',
        },
      });
    }

    console.log(`[SUCCESS]: Existing user elevated to ${role}.`);
  } else {
    adminUser = await prisma.user.create({
      data: {
        fullName: name.trim(),
        email: normalizedEmail,
        passwordHash,
        role,
        isVerified: true,
        verificationStatus: 'APPROVED',
        collegeId: `ADM-${Date.now().toString().slice(-4)}`,
        profile: {
          create: {
            department,
            year: 'Faculty / Administration',
            bio: 'Authorized campus platform administrator.',
          },
        },
      },
    });
    console.log(`[SUCCESS]: New administrator account created with role ${role}.`);
  }

  // Create immutable security audit log record
  await prisma.auditLog.create({
    data: {
      actorId: adminUser.id,
      action: actionType,
      targetType: 'User',
      targetId: adminUser.id,
      details: JSON.stringify({
        email: normalizedEmail,
        role,
        department,
        provisionedVia: 'CLI_BOOTSTRAP_SCRIPT',
      }),
      ipAddress: '127.0.0.1 (CLI)',
    },
  });

  console.log('\n======================================================');
  console.log('  Administrator Provisioned Successfully!             ');
  console.log('======================================================');
  console.log(`  User ID:       ${adminUser.id}`);
  console.log(`  Full Name:     ${adminUser.fullName}`);
  console.log(`  Email:         ${adminUser.email}`);
  console.log(`  Role:          ${adminUser.role}`);
  console.log(`  Verification:  APPROVED (Verified Account)`);
  console.log(`  Audit Log:     Recorded (${actionType})`);
  console.log('======================================================\n');

  await prisma.$disconnect();
  process.exit(0);
}

main().catch(async (e) => {
  console.error('[FATAL ERROR]:', e.message);
  await prisma.$disconnect();
  process.exit(1);
});
