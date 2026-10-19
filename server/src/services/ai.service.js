/**
 * AI Embedding & Semantic Similarity Service
 * SkillSwap Campus — Peer Recommendation Engine
 *
 * Configurable Providers:
 * - 'local'  : Built-in 128-dimensional domain-aware semantic vectorizer (Zero external dependencies or cost)
 * - 'gemini' : Google Gemini Embedding API (text-embedding-004)
 * - 'openai' : OpenAI Embedding API (text-embedding-3-small)
 * - 'none'   : Explicitly disables AI embeddings; forces deterministic keyword/category matching fallback
 */

/**
 * Strips any sensitive personal data, credentials, emails, tokens, or contact info
 * before any text is processed or sent to an embedding provider.
 * Keeps API keys and personal information strictly isolated.
 */
export function sanitizeEmbeddingText(text) {
  if (!text || typeof text !== 'string') return '';

  let sanitized = text
    // Remove email addresses
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '')
    // Remove JSON Web Tokens / Bearer tokens
    .replace(/eyJ[a-zA-Z0-9_-]{8,}\.[a-zA-Z0-9_-]{8,}\.[a-zA-Z0-9_-]{8,}/g, '')
    // Remove sensitive key patterns like password=..., api_key=..., secret=...
    .replace(/(?:password|passwd|secret|api[_-]?key|token|bearer|auth)\s*[:=]\s*\S+/gi, '')
    // Remove phone numbers
    .replace(/(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g, '')
    // Collapse multi-whitespace
    .replace(/\s+/g, ' ')
    .trim();

  // Truncate to maximum 1000 characters to prevent excessive tokens
  return sanitized.slice(0, 1000);
}

/**
 * Calculates cosine similarity between two float vectors.
 * Returns a normalized similarity score between 0.0 and 1.0.
 */
export function cosineSimilarity(vecA, vecB) {
  if (!Array.isArray(vecA) || !Array.isArray(vecB) || vecA.length === 0 || vecB.length === 0) {
    return 0;
  }
  if (vecA.length !== vecB.length) {
    return 0;
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    const a = vecA[i];
    const b = vecB[i];
    dotProduct += a * b;
    normA += a * a;
    normB += b * b;
  }

  if (normA <= 0 || normB <= 0) return 0;

  const similarity = dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  // Clamp between 0 and 1 for normalized vectors
  return Math.max(0, Math.min(1, similarity));
}

// Built-in campus domain knowledge map to enrich semantic vectors locally
export const DOMAIN_SYNONYMS = {
  android: ['mobile', 'kotlin', 'java', 'flutter', 'react native', 'app development', 'jetpack', 'compose'],
  ios: ['mobile', 'swift', 'swiftui', 'objective-c', 'flutter', 'react native', 'app development'],
  mobile: ['android', 'ios', 'flutter', 'react native', 'swift', 'kotlin', 'app development', 'dart'],
  flutter: ['mobile', 'dart', 'cross-platform', 'android', 'ios', 'widgets', 'app development', 'riverpod'],
  kotlin: ['android', 'mobile', 'java', 'jetpack', 'coroutines'],
  web: ['frontend', 'backend', 'fullstack', 'html', 'css', 'javascript', 'react', 'node', 'vue', 'nextjs', 'typescript'],
  frontend: ['react', 'vue', 'angular', 'javascript', 'typescript', 'tailwind', 'css', 'html', 'nextjs', 'ui'],
  react: ['frontend', 'web', 'javascript', 'typescript', 'ui', 'components', 'hooks', 'nextjs'],
  backend: ['node', 'express', 'python', 'django', 'fastapi', 'java', 'spring', 'sql', 'database', 'rest api', 'postgresql'],
  ml: ['machine learning', 'ai', 'artificial intelligence', 'python', 'pytorch', 'tensorflow', 'data science', 'deep learning'],
  'machine learning': ['ml', 'ai', 'artificial intelligence', 'python', 'pytorch', 'tensorflow', 'data science', 'deep learning', 'pandas', 'scikit'],
  ai: ['artificial intelligence', 'machine learning', 'ml', 'neural networks', 'nlp', 'llm', 'computer vision', 'deep learning'],
  'data science': ['python', 'pandas', 'numpy', 'sql', 'analytics', 'statistics', 'visualization', 'r', 'tableau', 'machine learning'],
  python: ['data science', 'ml', 'machine learning', 'ai', 'pandas', 'numpy', 'scikit', 'backend', 'django'],
  'ui/ux': ['design', 'figma', 'user interface', 'user experience', 'prototyping', 'wireframing', 'interaction design', 'product design'],
  design: ['figma', 'ui/ux', 'user interface', 'wireframing', 'prototyping', 'photoshop', 'illustrator'],
  figma: ['ui/ux', 'design', 'prototyping', 'wireframing', 'user interface', 'components'],
  cybersecurity: ['security', 'cryptography', 'ethical hacking', 'network security', 'penetration testing', 'infosec'],
  cloud: ['aws', 'azure', 'gcp', 'devops', 'docker', 'kubernetes', 'ci/cd', 'terraform', 'cloud computing'],
  devops: ['docker', 'kubernetes', 'ci/cd', 'aws', 'linux', 'bash', 'git', 'infrastructure'],
  math: ['calculus', 'linear algebra', 'discrete math', 'statistics', 'probability', 'algorithms'],
  algorithms: ['data structures', 'dsa', 'leetcode', 'competitive programming', 'c++', 'java', 'graphs', 'trees'],
};

/**
 * Local Semantic Hashing & Domain-Aware Vectorizer
 * Generates a normalized 128-dimensional dense semantic embedding vector.
 * Provides deterministic, instant embeddings with campus-domain synonym expansion.
 */
export function generateLocalEmbedding(text) {
  const sanitized = sanitizeEmbeddingText(text);
  if (!sanitized) return new Array(128).fill(0);

  const normalized = sanitized.toLowerCase();
  const tokens = normalized.split(/[\s,./\-_+()]+/).filter(Boolean);
  const vector = new Array(128).fill(0);

  // Expand with domain synonyms
  const expandedTokens = [...tokens];
  for (const token of tokens) {
    if (DOMAIN_SYNONYMS[token]) {
      expandedTokens.push(...DOMAIN_SYNONYMS[token]);
    }
  }

  // Hash tokens into vector dimensions using character polynomial rolling hash
  for (const token of expandedTokens) {
    let hash = 0;
    for (let i = 0; i < token.length; i++) {
      hash = (hash << 5) - hash + token.charCodeAt(i);
      hash |= 0;
    }
    const idx = Math.abs(hash) % 128;
    vector[idx] += 1.0;

    // Subword bigrams
    for (let i = 0; i < token.length - 1; i++) {
      const subHash = (token.charCodeAt(i) * 31 + token.charCodeAt(i + 1)) % 128;
      vector[subHash] += 0.3;
    }
  }

  // L2 normalize
  let sumSq = 0;
  for (let i = 0; i < vector.length; i++) {
    sumSq += vector[i] * vector[i];
  }
  const norm = Math.sqrt(sumSq);
  if (norm > 0) {
    for (let i = 0; i < vector.length; i++) {
      vector[i] = Number((vector[i] / norm).toFixed(6));
    }
  }

  return vector;
}

/**
 * Fetches an embedding from OpenAI API with timeout and rate-limit guard.
 */
async function fetchOpenAIEmbedding(text) {
  const apiKey = process.env.AI_API_KEY;
  if (!apiKey) {
    console.warn('[AI Service] OpenAI provider selected but AI_API_KEY is missing. Falling back to local vectorizer.');
    return generateLocalEmbedding(text);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 6000);

  try {
    const response = await fetch('https://api.openai.com/v1/embeddings', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: process.env.AI_MODEL_NAME || 'text-embedding-3-small',
        input: text,
      }),
    });

    clearTimeout(timeoutId);

    if (response.ok) {
      const json = await response.json();
      if (json.data && json.data[0] && Array.isArray(json.data[0].embedding)) {
        return json.data[0].embedding;
      }
    }

    if (response.status === 429) {
      console.warn('[AI Service] OpenAI rate limit (429) reached. Falling back to local vectorizer.');
    } else {
      console.warn(`[AI Service] OpenAI embedding returned status ${response.status}. Falling back to local vectorizer.`);
    }
  } catch (err) {
    clearTimeout(timeoutId);
    if (err.name === 'AbortError') {
      console.warn('[AI Service] OpenAI embedding request timed out (6s). Falling back to local vectorizer.');
    } else {
      console.warn('[AI Service] OpenAI embedding request failed:', err.message, '- falling back to local vectorizer.');
    }
  }

  return generateLocalEmbedding(text);
}

/**
 * Fetches an embedding from Google Gemini API with timeout and rate-limit guard.
 */
async function fetchGeminiEmbedding(text) {
  const apiKey = process.env.AI_API_KEY;
  if (!apiKey) {
    console.warn('[AI Service] Gemini provider selected but AI_API_KEY is missing. Falling back to local vectorizer.');
    return generateLocalEmbedding(text);
  }

  const model = process.env.AI_MODEL_NAME || 'text-embedding-004';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:embedContent?key=${apiKey}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 6000);

  try {
    const response = await fetch(url, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: { parts: [{ text }] },
      }),
    });

    clearTimeout(timeoutId);

    if (response.ok) {
      const json = await response.json();
      if (json.embedding && Array.isArray(json.embedding.values)) {
        return json.embedding.values;
      }
    }

    if (response.status === 429) {
      console.warn('[AI Service] Google Gemini rate limit (429) reached. Falling back to local vectorizer.');
    } else {
      console.warn(`[AI Service] Gemini embedding returned status ${response.status}. Falling back to local vectorizer.`);
    }
  } catch (err) {
    clearTimeout(timeoutId);
    if (err.name === 'AbortError') {
      console.warn('[AI Service] Gemini embedding request timed out (6s). Falling back to local vectorizer.');
    } else {
      console.warn('[AI Service] Gemini embedding request failed:', err.message, '- falling back to local vectorizer.');
    }
  }

  return generateLocalEmbedding(text);
}

/**
 * Main provider-configurable embedding generator.
 * Sanitizes input text, routes to configured provider, and implements
 * seamless fallback to local embedding or null for keyword matching.
 *
 * @param {string} text - Raw input query, goal, or skill description
 * @returns {Promise<number[] | null>} Normalized embedding vector or null if AI disabled
 */
export async function getEmbedding(text) {
  const sanitized = sanitizeEmbeddingText(text);
  if (!sanitized) return null;

  const provider = (process.env.AI_EMBEDDING_PROVIDER || 'local').toLowerCase().trim();

  // If AI is explicitly disabled by config, return null to trigger keyword fallback
  if (provider === 'none' || provider === 'off' || provider === 'disabled') {
    return null;
  }

  if (provider === 'openai') {
    return fetchOpenAIEmbedding(sanitized);
  }

  if (provider === 'gemini') {
    return fetchGeminiEmbedding(sanitized);
  }

  // Default to built-in local semantic vectorizer (reliable, zero API cost, fast)
  return generateLocalEmbedding(sanitized);
}

/**
 * Returns current provider status and configuration details (without exposing keys)
 */
export function getProviderInfo() {
  const provider = (process.env.AI_EMBEDDING_PROVIDER || 'local').toLowerCase().trim();
  const hasKey = Boolean(process.env.AI_API_KEY && process.env.AI_API_KEY.length > 5);
  return {
    provider,
    isExternal: provider === 'openai' || provider === 'gemini',
    hasApiKeyConfigured: hasKey,
    modelName: process.env.AI_MODEL_NAME || (provider === 'openai' ? 'text-embedding-3-small' : provider === 'gemini' ? 'text-embedding-004' : 'local-128d'),
    fallbackAvailable: true,
  };
}
