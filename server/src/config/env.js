import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().default(5000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  CLIENT_URL: z.string().default('http://localhost:5173'),
  
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required for PostgreSQL connection'),
  
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters for token security'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  
  COLLEGE_NAME: z.string().default('Apex Institute of Technology'),
  COLLEGE_ALLOWED_DOMAINS: z.string().default('apex.edu,mail.apex.edu'),
  COLLEGE_EMAIL_DOMAIN: z.string().default('apex.edu'),
  COLLEGE_VERIFICATION_METHOD: z
    .enum(['EMAIL_DOMAIN', 'STUDENT_ID_AND_EMAIL', 'ADMIN_APPROVAL', 'OPEN_CAMPUS'])
    .default('EMAIL_DOMAIN'),
  COLLEGE_STUDENT_ID_PATTERN: z.string().optional(),
  ALLOW_ANY_EMAIL_DOMAIN: z
    .preprocess((val) => val === 'true' || val === true, z.boolean())
    .default(false),
  REQUIRE_ADMIN_VERIFICATION: z
    .preprocess((val) => val === 'true' || val === true, z.boolean())
    .default(false),
    
  AI_EMBEDDING_PROVIDER: z.enum(['local', 'openai', 'gemini', 'none']).default('local'),
  AI_API_KEY: z.string().optional().default(''),
  AI_MODEL_NAME: z.string().optional().default(''),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('[SkillSwap Config] FATAL: Invalid environment variables:');
  parsed.error.errors.forEach((err) => {
    console.error(`  - ${err.path.join('.')}: ${err.message}`);
  });
  if (process.env.NODE_ENV !== 'test') {
    process.exit(1);
  }
}

export const env = parsed.success ? parsed.data : process.env;
export default env;
