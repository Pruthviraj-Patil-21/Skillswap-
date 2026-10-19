import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { prisma } from '../config/prisma.js';
import { logAudit } from './audit.service.js';
import { BadRequestError, NotFoundError } from '../utils/errors.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SETTINGS_FILE_PATH = path.resolve(__dirname, '../config/platformSettings.json');

const DEFAULT_SETTINGS = {
  collegeName: 'Apex Institute of Technology',
  collegeDomain: 'apex.edu',
  allowedDomains: ['apex.edu', 'student.apex.edu'],
  operationalMode: 'DEV_TEAM_MANAGED', // 'DEV_TEAM_MANAGED' | 'SHARED_GOVERNANCE' | 'COLLEGE_OPERATED'
  handover: {
    isTransferred: false,
    transferredAt: null,
    transferredByEmail: null,
    targetCollegeEntity: 'Apex Office of Academic & Student Affairs',
    handoverNotes: 'Platform administered initially by the four-member development team.',
  },
  verificationPolicy: {
    requireStudentIdCard: true,
    requireInstitutionalEmail: true,
    autoApproveCollegeDomain: false,
  },
  moderationPolicy: {
    maxPendingReportsBeforeAlert: 5,
    autoSuspendThreshold: 3,
  },
  updatedAt: new Date().toISOString(),
};

/**
 * Retrieve current platform settings.
 * Creates default settings file if not yet existing.
 */
export const getPlatformSettings = async () => {
  try {
    if (!fs.existsSync(SETTINGS_FILE_PATH)) {
      fs.writeFileSync(SETTINGS_FILE_PATH, JSON.stringify(DEFAULT_SETTINGS, null, 2), 'utf-8');
      return { ...DEFAULT_SETTINGS };
    }
    const raw = fs.readFileSync(SETTINGS_FILE_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch (error) {
    console.error('[Settings Service Error]: Failed to read platform settings:', error.message);
    return { ...DEFAULT_SETTINGS };
  }
};

/**
 * Update platform settings and record an immutable audit log.
 */
export const updatePlatformSettings = async (updates, actorId, req) => {
  const current = await getPlatformSettings();
  const merged = {
    ...current,
    ...updates,
    verificationPolicy: {
      ...current.verificationPolicy,
      ...(updates.verificationPolicy || {}),
    },
    moderationPolicy: {
      ...current.moderationPolicy,
      ...(updates.moderationPolicy || {}),
    },
    updatedAt: new Date().toISOString(),
    lastUpdatedById: actorId,
  };

  fs.writeFileSync(SETTINGS_FILE_PATH, JSON.stringify(merged, null, 2), 'utf-8');

  await logAudit({
    actorId,
    action: 'PLATFORM_SETTINGS_UPDATED',
    targetType: 'PlatformSettings',
    targetId: 'global',
    details: {
      updatedFields: Object.keys(updates),
      operationalMode: merged.operationalMode,
    },
    req,
  });

  return merged;
};

/**
 * Transfer operational ownership to college management.
 */
export const transferOperationalOwnership = async (
  { targetAdminEmail, operationalMode = 'COLLEGE_OPERATED', collegeEntity, notes },
  actorId,
  req
) => {
  if (!targetAdminEmail) {
    throw new BadRequestError('Target college administrator email is required.');
  }

  const normalizedEmail = targetAdminEmail.toLowerCase().trim();
  const targetUser = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    include: { profile: true },
  });

  if (!targetUser) {
    throw new NotFoundError(`Administrator account with email '${normalizedEmail}' not found.`);
  }

  // Ensure target user holds an administrative role
  if (!['COLLEGE_ADMIN', 'PLATFORM_ADMIN'].includes(targetUser.role)) {
    await prisma.user.update({
      where: { id: targetUser.id },
      data: { role: 'COLLEGE_ADMIN', isVerified: true, verificationStatus: 'APPROVED' },
    });
  }

  const actor = await prisma.user.findUnique({
    where: { id: actorId },
    select: { email: true, fullName: true },
  });

  const current = await getPlatformSettings();
  const handoverData = {
    isTransferred: true,
    transferredAt: new Date().toISOString(),
    transferredByEmail: actor?.email || 'dev-team-lead',
    transferredToEmail: normalizedEmail,
    targetCollegeEntity: collegeEntity || 'Apex Institute Management',
    handoverNotes: notes?.trim() || 'Operational ownership transferred to institutional administration.',
  };

  const updatedSettings = {
    ...current,
    operationalMode,
    handover: handoverData,
    updatedAt: new Date().toISOString(),
    lastUpdatedById: actorId,
  };

  fs.writeFileSync(SETTINGS_FILE_PATH, JSON.stringify(updatedSettings, null, 2), 'utf-8');

  // Notify recipient college administrator
  await prisma.notification.create({
    data: {
      userId: targetUser.id,
      title: 'Operational Governance Handover Completed',
      message: `You have been designated as the primary operational administrator for SkillSwap Campus under ${operationalMode}. Handover note: ${handoverData.handoverNotes}`,
      type: 'SYSTEM_ALERT',
      link: '/admin',
    },
  });

  // Record immutable security audit log
  await logAudit({
    actorId,
    action: 'OPERATIONAL_OWNERSHIP_TRANSFERRED',
    targetType: 'PlatformGovernance',
    targetId: targetUser.id,
    details: {
      targetEmail: normalizedEmail,
      operationalMode,
      collegeEntity: handoverData.targetCollegeEntity,
      notes: handoverData.handoverNotes,
    },
    req,
  });

  return updatedSettings;
};
