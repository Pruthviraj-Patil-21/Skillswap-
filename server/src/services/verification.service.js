import { env } from '../config/env.js';
import { BadRequestError } from '../utils/errors.js';

/**
 * Service to handle configurable, college-approved student membership verification.
 * Does not assume any fixed email domain without configuration.
 */
export function getCollegeVerificationConfig() {
  const allowedDomains = (env.COLLEGE_ALLOWED_DOMAINS || env.COLLEGE_EMAIL_DOMAIN || '')
    .split(',')
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean);

  return {
    collegeName: env.COLLEGE_NAME,
    allowedDomains,
    verificationMethod: env.COLLEGE_VERIFICATION_METHOD,
    requireAdminVerification: env.REQUIRE_ADMIN_VERIFICATION,
    allowAnyEmailDomain: env.ALLOW_ANY_EMAIL_DOMAIN,
    studentIdPattern: env.COLLEGE_STUDENT_ID_PATTERN || null,
  };
}

/**
 * Verifies if a student email and institutional identifier meet the institution's criteria.
 * @param {Object} params
 * @param {string} params.email - Normalized lowercase email
 * @param {string} [params.collegeId] - Optional institutional student ID
 * @returns {{ isVerified: boolean, verificationStatus: 'APPROVED' | 'PENDING' | 'REJECTED', verificationNotes: string }}
 */
export function verifyCollegeMembership({ email, collegeId }) {
  const normalizedEmail = email.toLowerCase().trim();
  const emailDomain = normalizedEmail.split('@')[1];

  if (!emailDomain) {
    throw new BadRequestError('Invalid email format provided.');
  }

  const config = getCollegeVerificationConfig();
  const { allowedDomains, verificationMethod, allowAnyEmailDomain, requireAdminVerification, studentIdPattern } = config;

  // 1. Verify Email Domain (unless allowAnyEmailDomain is explicitly enabled or verificationMethod is ADMIN_APPROVAL / OPEN_CAMPUS)
  const isAnyEmailAllowed = allowAnyEmailDomain || verificationMethod === 'ADMIN_APPROVAL' || verificationMethod === 'OPEN_CAMPUS';

  if (!isAnyEmailAllowed) {
    if (allowedDomains.length === 0) {
      // If no domain is configured, default to safe institutional requirement
      throw new BadRequestError(
        'Campus configuration error: No authorized college email domains have been configured by the administrator.'
      );
    }

    const isDomainAllowed = allowedDomains.some((d) => emailDomain === d || emailDomain.endsWith(`.${d}`));
    if (!isDomainAllowed) {
      const formattedDomains = allowedDomains.map((d) => `@${d}`).join(', ');
      throw new BadRequestError(
        `Registration is restricted to authorized college members. Please use your official institutional email (${formattedDomains}).`
      );
    }
  }

  // 2. Validate Institutional Student ID if required or pattern provided
  if (verificationMethod === 'STUDENT_ID_AND_EMAIL') {
    if (!collegeId || !collegeId.trim()) {
      throw new BadRequestError('Institutional Student ID / Roll Number is required by your college for registration.');
    }

    if (studentIdPattern) {
      try {
        const regex = new RegExp(studentIdPattern);
        if (!regex.test(collegeId.trim())) {
          throw new BadRequestError(
            `Student ID '${collegeId}' does not match the college's approved ID format pattern.`
          );
        }
      } catch (err) {
        console.warn('[Verification] Invalid studentIdPattern regex in configuration:', err.message);
      }
    }
  }

  // 3. Determine Initial Verification Status
  let isVerified = false;
  let verificationStatus = 'PENDING';
  let verificationNotes = '';

  if (verificationMethod === 'ADMIN_APPROVAL' || requireAdminVerification) {
    isVerified = false;
    verificationStatus = 'PENDING';
    verificationNotes = 'Awaiting institutional administrator ID credential review.';
  } else if (verificationMethod === 'OPEN_CAMPUS') {
    isVerified = false;
    verificationStatus = 'PENDING';
    verificationNotes = 'Open campus registration pending moderator confirmation.';
  } else {
    // EMAIL_DOMAIN or STUDENT_ID_AND_EMAIL without strict admin queue
    isVerified = true;
    verificationStatus = 'APPROVED';
    verificationNotes = `Automatically verified via official institutional email domain (@${emailDomain}).`;
  }

  return {
    isVerified,
    verificationStatus,
    verificationNotes,
  };
}
