/**
 * pgvector Support Service
 * Dynamically detects if PostgreSQL has the pgvector extension installed.
 * When available, enables native vector storage and similarity querying.
 * When unavailable, enables seamless, high-performance in-memory cosine similarity fallback.
 */

let pgVectorStatus = null; // cached boolean or null
let tableVectorColumnEnsured = false;

/**
 * Checks if the PostgreSQL database environment supports pgvector.
 * @param {import('@prisma/client').PrismaClient} prisma
 * @returns {Promise<boolean>}
 */
export async function isPgVectorAvailable(prisma) {
  if (pgVectorStatus !== null) {
    return pgVectorStatus;
  }

  try {
    // Check if extension is present in pg_available_extensions first
    const availableRows = await prisma.$queryRawUnsafe(
      "SELECT 1 FROM pg_available_extensions WHERE name = 'vector';"
    );
    if (!availableRows || availableRows.length === 0) {
      pgVectorStatus = false;
    } else {
      // Extension binary exists in system; attempt activation
      await prisma.$executeRawUnsafe('CREATE EXTENSION IF NOT EXISTS vector;');
      const installedRows = await prisma.$queryRawUnsafe(
        "SELECT 1 FROM pg_extension WHERE extname = 'vector';"
      );
      pgVectorStatus = Boolean(installedRows && installedRows.length > 0);
    }
  } catch (err) {
    // pgvector extension binary is not compiled / installed in this postgres instance
    pgVectorStatus = false;
  }

  if (pgVectorStatus) {
    console.log('[pgvector] Extension active in PostgreSQL. Native vector operations enabled.');
    await ensureVectorColumns(prisma);
  } else {
    console.log('[pgvector] Extension not supported in this database environment. Using optimized in-memory vector cosine similarity fallback.');
  }

  return pgVectorStatus;
}

/**
 * Ensures the vector column exists on UserSkill if pgvector is supported.
 * @param {import('@prisma/client').PrismaClient} prisma
 */
export async function ensureVectorColumns(prisma) {
  if (tableVectorColumnEnsured || !pgVectorStatus) return;

  try {
    await prisma.$executeRawUnsafe(
      'ALTER TABLE "UserSkill" ADD COLUMN IF NOT EXISTS "vector_embedding" vector(128);'
    );
    await prisma.$executeRawUnsafe(
      'ALTER TABLE "Skill" ADD COLUMN IF NOT EXISTS "vector_embedding" vector(128);'
    );
    tableVectorColumnEnsured = true;
  } catch (err) {
    console.warn('[pgvector] Failed to add vector columns:', err.message);
  }
}

/**
 * Stores a vector in PostgreSQL using native pgvector if available
 * @param {import('@prisma/client').PrismaClient} prisma
 * @param {string} table
 * @param {string} id
 * @param {number[]} vector
 */
export async function saveVectorNative(prisma, table, id, vector) {
  const available = await isPgVectorAvailable(prisma);
  if (!available || !vector || vector.length !== 128) return false;

  try {
    const vectorStr = `[${vector.join(',')}]`;
    if (table === 'UserSkill') {
      await prisma.$executeRawUnsafe(
        'UPDATE "UserSkill" SET "vector_embedding" = $1::vector WHERE "id" = $2',
        vectorStr,
        id
      );
      return true;
    } else if (table === 'Skill') {
      await prisma.$executeRawUnsafe(
        'UPDATE "Skill" SET "vector_embedding" = $1::vector WHERE "id" = $2',
        vectorStr,
        id
      );
      return true;
    }
  } catch (err) {
    console.warn('[pgvector] Native vector insert error:', err.message);
  }
  return false;
}

/**
 * Query semantically closest user skills using pgvector cosine distance (<=>)
 * @param {import('@prisma/client').PrismaClient} prisma
 * @param {number[]} queryVector
 * @param {string[]} eligibleCandidateIds
 * @param {number} limit
 * @returns {Promise<Array<{ id: string, distance: number }> | null>}
 */
export async function querySimilarUserSkillsNative(prisma, queryVector, eligibleCandidateIds, limit = 20) {
  const available = await isPgVectorAvailable(prisma);
  if (!available || !queryVector || queryVector.length !== 128 || eligibleCandidateIds.length === 0) {
    return null;
  }

  try {
    const vectorStr = `[${queryVector.join(',')}]`;
    // Format candidate IDs for SQL IN clause safely
    const quotedIds = eligibleCandidateIds.map((id) => `'${id.replace(/'/g, "''")}'`).join(',');
    
    const results = await prisma.$queryRawUnsafe(`
      SELECT "id", ("vector_embedding" <=> '${vectorStr}'::vector) as distance
      FROM "UserSkill"
      WHERE "id" IN (${quotedIds})
        AND "vector_embedding" IS NOT NULL
      ORDER BY "vector_embedding" <=> '${vectorStr}'::vector ASC
      LIMIT ${Number(limit)};
    `);

    return results.map((r) => ({
      id: r.id,
      distance: Number(r.distance),
    }));
  } catch (err) {
    console.warn('[pgvector] Native query failed, falling back to in-memory cosine similarity:', err.message);
    return null;
  }
}
