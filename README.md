# SkillSwap Campus 🎓✨
*Learn Together. Grow Together.*

SkillSwap Campus is a full-stack, peer-to-peer student skill exchange platform built specifically for colleges and universities (initially configured for **Apex Institute of Technology**). The platform empowers verified campus students to swap knowledge directly—teaching skills they excel at in return for skills they want to learn—with zero fees, no paid listings, and zero subscriptions.

---

## 🚀 Key Features

1. **Campus-Verified Community**:
   - Institutional student email domain verification with college administration approval queue.
   - Disciplinary suspension and honor code moderation workflow.
2. **AI Semantic Peer Recommendations**:
   - AI embedding vector similarity pipeline with subword n-gram semantic hashing and domain knowledge expansion (configurable with OpenAI, Gemini, or local models).
   - Complementary swap matching (recommends peers who want to learn what you teach).
   - Concise, factual explainability for every recommendation.
   - Robust keyword and category search fallback if AI APIs are offline.
3. **Structured Exchange Lifecycle**:
   - Lifecycle: `PENDING → ACCEPTED → COMPLETED` (plus `DECLINED` and `CANCELLED`).
   - Duplicate active request prevention, eligibility checks, and participant status tracking.
4. **Private Real-Time Chat (Socket.IO)**:
   - Chat unlocks strictly **after** an exchange request has been accepted.
   - Role and membership verified on every socket and REST operation.
   - Persistent message history in PostgreSQL with timestamps and read indicators.
   - Real-time typing indicators and live socket broadcasts.
5. **Session Coordination & Reciprocal Feedback**:
   - Practical meeting coordination (In-Person library/room or Online meeting link).
   - Completion confirmation with 5-star ratings and written reviews.
   - Automatic student karma score recalculation and duplicate feedback prevention.
6. **Administrative Governance Console**:
   - Multi-role RBAC: `STUDENT`, `PLATFORM_ADMIN`, `COLLEGE_ADMIN`, `TECHNICAL_ADMIN`.
   - Admin overview dashboard with campus metrics and popular skill rankings.
   - Student management, verification queue, and safety reports moderation.
   - Immutable security and administrative audit log.

---

## 🛠️ Technology Stack

- **Frontend**: React 18, Vite, Tailwind CSS, React Router v6, Lucide React icons, Socket.IO Client.
- **Backend**: Node.js, Express.js (ES Modules), REST APIs, Socket.IO Server, Zod validation, Helmet, CORS, Rate Limiting.
- **Database**: PostgreSQL 16, Prisma ORM, Prisma Migrations.
- **AI Recommendation Engine**: Dense semantic vector embeddings, Cosine similarity, Domain synonym expansion, and rule-based ranking.
- **Testing**: Vitest, React Testing Library, Supertest.

---

## 📁 Repository Structure

```text
skillswap-campus/
├── client/                     # Frontend Vite + React application
│   ├── public/                 # Static assets & favicon
│   ├── src/
│   │   ├── components/         # Common, Layout, & Feature components
│   │   ├── context/            # AuthContext & SocketContext
│   │   ├── pages/
│   │   │   ├── public/         # Landing, Login, Register, Password Reset
│   │   │   ├── student/        # Dashboard, Discover, Profile, Messages, Exchanges
│   │   │   └── admin/          # Admin Overview, Students, Verification, Reports, Audit
│   │   ├── services/           # API fetch client
│   │   └── test/               # Vitest & React Testing Library tests
│   ├── tailwind.config.js      # Custom theme tokens & design system
│   └── vite.config.js          # Vite configuration with proxy to backend
│
├── server/                     # Backend Express.js API & Socket.IO server
│   ├── prisma/
│   │   └── schema.prisma       # PostgreSQL Prisma schema (13 models, 9 enums)
│   ├── scripts/
│   │   └── seed.js             # Realistic campus seed script with test accounts
│   ├── src/
│   │   ├── config/             # Prisma client singleton
│   │   ├── controllers/        # Auth, Profile, Skills, Requests, Chat, Sessions, Admin
│   │   ├── middlewares/        # JWT Auth, Verification, RBAC, Validator, ErrorHandler
│   │   ├── routes/             # Express route declarations
│   │   ├── services/           # AI embeddings, Peer recommendations, Audit logging
│   │   ├── socket/             # Socket.IO authenticated chat & typing handlers
│   │   ├── app.js              # Express app setup
│   │   └── server.js           # HTTP server, Socket.IO, & Prisma startup
│   ├── tests/                  # Vitest + Supertest backend integration test suite
│   ├── .env.example            # Documented environment template
│   └── .env                    # Runtime configuration
│
└── package.json                # Project workspace orchestration scripts
```

---

## 🔑 Quick-Fill Test Credentials

All pre-seeded test accounts share the password: **`Password123!`**

### Verified Student Accounts:
- **Aarav Sharma**: `aarav.sharma@apex.edu` (Teaches: React.js, Node.js; Learns: Flutter, UI/UX)
- **Priya Patel**: `priya.patel@apex.edu` (Teaches: Flutter, Android; Learns: React.js, AWS Cloud)
- **Rohit Verma**: `rohit.verma@apex.edu` (Teaches: Figma UI/UX; Learns: Frontend Web Dev)
- **Ananya Singh**: `ananya.singh@apex.edu` (Teaches: Python, Machine Learning; Learns: Docker)

### Verification Queue Test Account:
- **Sneha Gupta**: `sneha.gupta@apex.edu` (Status: `PENDING` - ready for admin approval testing)

### Administrator Accounts:
- **Alex Mercer**: `admin.platform@apex.edu` (`PLATFORM_ADMIN`)
- **Dean Sarah Jenkins**: `admin.college@apex.edu` (`COLLEGE_ADMIN`)
- **Devon Patel**: `admin.tech@apex.edu` (`TECHNICAL_ADMIN`)

---

## 🏃 Local Setup & Running Instructions

### 1. Prerequisites
- **Node.js** (v18 or v20+ LTS)
- **PostgreSQL 16** (running on `localhost:5432`)

### 2. Environment Setup
```bash
# In server directory:
cp .env.example .env

# Configure your database connection string in server/.env:
DATABASE_URL="postgresql://postgres@127.0.0.1:5432/skillswap_campus?schema=public"
```

### 3. Database Initialization, Migrations & Seeding
```bash
cd server
# Generate Prisma Client
npx prisma generate

# Apply version-controlled migrations
npx prisma migrate deploy

# Seed realistic campus skills, categories, and test accounts
npm run prisma:seed
```

### 4. Running the Development Servers
```bash
# Terminal 1 - Backend Server (Port 5000):
cd server
npm run dev

# Terminal 2 - Frontend Client (Port 5173):
cd client
npm run dev
```
Open **`http://127.0.0.1:5173`** in your browser.

---

## 🧠 AI Peer Recommendation Engine

The SkillSwap Campus peer recommendation feature enables students to find peers who can teach what they want to learn, while prioritizing candidates looking for skills they can offer in return (reciprocal compatibility).

### 1. Configuration & Embedding Providers
Configure the engine in `server/.env`:
```env
# Available options: 'local', 'gemini', 'openai', or 'none'
AI_EMBEDDING_PROVIDER=local

# Required only if using 'gemini' or 'openai'
AI_API_KEY=""

# Optional model override (defaults: 'text-embedding-004' for Gemini, 'text-embedding-3-small' for OpenAI)
AI_MODEL_NAME=""
```

- **`local` (Recommended for development)**:
  - Built-in 128-dimensional dense semantic vectorizer with subword character rolling hash and campus-domain synonym expansion.
  - Zero external API dependencies, zero cost, instant response, and deterministic behavior.
- **`gemini`**:
  - Connects to Google Generative Language API (`text-embedding-004`).
  - Protected with a 6-second timeout controller, rate-limit (HTTP 429) backoff, and automatic graceful fallback to the local vectorizer.
- **`openai`**:
  - Connects to OpenAI API (`text-embedding-3-small`).
  - Protected with a 6-second timeout controller and automatic graceful fallback.
- **`none`**:
  - Completely disables AI vector calls; activates the deterministic keyword and category matching fallback engine.

### 2. Database Environment & pgvector Support
- The server dynamically probes PostgreSQL on startup (`SELECT 1 FROM pg_available_extensions WHERE name = 'vector'`).
- **If pgvector is installed in PostgreSQL**: The system enables native `vector(128)` columns and native cosine distance operator (`<=>`).
- **If pgvector is not available**: The system automatically utilizes JSON-persisted vector arrays and high-performance in-memory cosine similarity calculation. No database crashes, schema errors, or manual intervention needed.

### 3. Privacy & Security Safeguards
- **PII Stripping**: All queries and skill descriptions pass through `sanitizeEmbeddingText()`, which strips email addresses, passwords, tokens, API keys, phone numbers, and truncates text before processing or transmission.
- **Key Isolation**: API keys remain exclusively on the Express backend and are never sent to the client.
- **Advisory Only**: AI suggestions are strictly advisory (`GET /api/skills/recommendations`). AI cannot create, accept, or approve exchange requests; every exchange requires explicit student authorization.

### 4. Ranking Formula & Hard Eligibility Filters
- **Hard Eligibility Filters**:
  - Candidate must have `role: STUDENT` (faculty and administrators are excluded).
  - Candidate must be verified (`isVerified: true` and `verificationStatus: APPROVED`).
  - Suspended accounts (`isSuspended: true`) are excluded.
  - Requesting student is never recommended to themselves.
  - Blocked users (blocker or blocked-by) are strictly filtered out.
- **Multi-Factor Ranking Formula**:
  $$\text{Score} = \Big(\text{Relevance} \times 0.50 + \text{TwoWayCompatibility} \times 0.25 + \text{KarmaRating} \times 0.12 + \text{Activity} \times 0.05 + \text{DepartmentBonus} \times 0.05\Big) \times \text{ProficiencyMultiplier}$$
  - **Two-Way Compatibility (+0.25)**: Peer wants to learn (`LEARN`) a skill that the requesting student teaches (`TEACH`).
  - **Proficiency Multiplier**: `ADVANCED` (1.25x), `INTERMEDIATE` (1.12x), `BEGINNER` (1.0x).
  - **Explainability**: Explanations are factual, grounded entirely in real database profile records (skills, karma, department, exchange count).

### 5. Embedding Regeneration Rules
Embeddings are stored in the database and regenerated **only** when the relevant skill description content actually changes. Updating proficiency or saving identical text reuses existing cached embeddings.

### 6. Testing the AI Recommendation Feature
Run the dedicated test suite:
```bash
cd server
npm test
```
*The test suite (`tests/ai-recommendations.test.js`) validates:*
1. 128-dimensional L2 normalized vector generation & domain expansion.
2. Privacy sanitizer stripping emails, tokens, and passwords.
3. Embedding caching & conditional regeneration only on description changes.
4. Hard eligibility filters (excluding suspended, unverified, self, admin, and blocked users).
5. Semantic ranking and reciprocal two-way swap matching.
6. Factual explainability based on real records.
7. Fallback keyword/category matching when `AI_EMBEDDING_PROVIDER=none`.
8. Normal skill discovery (`/api/skills/discover`) functionality during provider downtime.

---

## 💬 Real-Time Private Messaging & Socket.IO Architecture

SkillSwap Campus enforces zero-trust participant authorization, strict exchange lifecycle checks, and end-to-end auditability across both WebSocket events and REST endpoints.

### 1. Connection & Room Lifecycle
- **Authentication**: Socket connections require a valid JWT token (`auth.token` or `Authorization: Bearer <token>`). Tokens are validated against `JWT_SECRET`, user existence is verified in PostgreSQL, and suspended users are rejected immediately with `Account is suspended. Access denied.`
- **Room Isolation**: Private chat rooms are keyed as `conversation:${conversationId}`.
- **Strict Server-Side Derivation**: The backend **never** trusts client-supplied `senderId` or authorization claims. The sender is derived strictly from `socket.user.id` or `req.user.id`.
- **Pre-Acceptance Locking**: When an exchange request is in `PENDING` or `DECLINED` status, the conversation room is strictly locked. Room join (`join_conversation`), socket sending (`send_message`), and REST queries (`/api/chat/conversations/:id/messages`) are rejected with `Chat unavailable: exchange is in PENDING status`.
- **Post-Acceptance Unlocking**: When the recipient accepts (`PATCH /api/requests/:id/accept`), the conversation is unlocked atomically in PostgreSQL, and both participants can join the room.

### 2. Message Persistence, Ordering & Delivery Feedback
- Messages are persisted to PostgreSQL (`Message` model) with timestamps (`createdAt`) and sender foreign keys before broadcast.
- The server broadcasts `new_message` to the private room `conversation:${conversationId}` and delivers a notification event to `user:${recipientId}`.
- Clients receive immediate acknowledgment callbacks `{ success: true, message }` or `{ success: false, error }` providing delivery error feedback if rate-limited, blocked, or unauthorized.
- Unread message counters are dynamically calculated per conversation and displayed on the conversation list.
- Read receipts (`mark_read` socket event and REST access) update `isRead: true` and `readAt: new Date()` in PostgreSQL and broadcast `messages_read` to the room.

### 3. Spam Protection & Rate Limiting
- Socket connections enforce rate limiting (maximum 5 messages per 3-second window).
- Message payloads are limited to 3,000 characters and trimmed.
- Rapid burst attempts exceeding limits receive instant delivery failure feedback without crashing the connection.

### 4. Cancellation, Blocking, Account Suspension & Moderation Rules
| Scenario | Impact on Messaging & Room Access | Retention & Moderation Behavior |
| :--- | :--- | :--- |
| **Request Pending / Declined** | Chat is locked. Socket room joins and REST message endpoints reject with 403 / error. | No chat history exists; conversation is either uncreated or inaccessible. |
| **Request Accepted** | Full bidirectional real-time messaging unlocked for the 2 verified participants. | Messages are persisted in PostgreSQL with timestamps and read indicators. |
| **Exchange Completed** | Chat remains accessible in completed/archived state for student reference and session feedback. | Full conversation history is retained under campus records for dispute resolution and feedback integrity. |
| **Exchange Cancelled** | Messaging is disabled. Socket `send_message` and REST `sendMessage` reject new messages. | Existing messages remain accessible in read-only format for participant review. |
| **User Blocked** | Direct communication is immediately shut down. Socket room joins and message sends reject with `communication is blocked`. | Existing message history is preserved for reporting and moderation review. |
| **User Suspended** | Suspended student's socket connections and REST endpoints are instantly blocked with 403 Forbidden. | Historical messages remain accessible to the other participant and to campus administrators in the audit console. |
| **Moderation Report Filed** | Any participant can report misconduct via the Flag icon. | Campus administrators inspect exchange messages in the administrative moderation queue to take honor code action. |

---

## 🏛️ Campus Administration & Governance System

The SkillSwap Campus administration architecture is built to support the initial deployment phase administered by the four-member development team, while enabling authorized institutional college management (e.g., Dean of Academic Affairs, Student Welfare) to co-administer or take over operational ownership without rebuilding or redeploying the application.

### 1. Server-Side Role-Based Access Control (RBAC) Matrix

Server-side permissions strictly enforce least-privilege principles. Students are completely barred from all `/api/admin/*` administrative routes with `403 Forbidden`.

| Administrative Capability | `STUDENT` | `TECHNICAL_ADMIN` | `COLLEGE_ADMIN` | `PLATFORM_ADMIN` |
| :--- | :---: | :---: | :---: | :---: |
| **Peer Skill Exchanges & Chat** | ✅ | ❌ | ❌ | ❌ |
| **Admin Overview & Real Database Metrics** | ❌ | ✅ | ✅ | ✅ |
| **Student Management (Search, View, Filter)** | ❌ | ❌ | ✅ | ✅ |
| **Student Suspension & Reactivation** | ❌ | ❌ | ✅ | ✅ |
| **College Verification Queue (Approve/Reject)** | ❌ | ❌ | ✅ | ✅ |
| **Campus Reports & Disciplinary Moderation** | ❌ | ❌ | ✅ | ✅ |
| **Skill Catalog & Student Offering Moderation** | ❌ | ✅ | ✅ | ✅ |
| **Platform Health, pgvector & AI Telemetry** | ❌ | ✅ | ❌ | ✅ |
| **Immutable Security Audit Log Inspection** | ❌ | ✅ | ✅ | ✅ |
| **Appoint / Modify Administrator Roles** | ❌ | ❌ | ❌ | ✅ |
| **Revoke Administrator Access** | ❌ | ❌ | ❌ | ✅ |
| **Transfer Operational Ownership to College** | ❌ | ❌ | ❌ | ✅ |
| **Private Chat Backdoor Access** | ❌ | ❌ *(Guaranteed)* | ❌ *(Guaranteed)* | ❌ *(Guaranteed)* |

> **Privacy Guarantee**: Under least-privilege principles, administrative roles (including `TECHNICAL_ADMIN` and `COLLEGE_ADMIN`) grant **zero** unauthorized access to private student messages. The backend verifies conversation participant derivation on every query; chat messages remain strictly confidential between verified exchange participants.

---

### 2. The 8 Administrative Pages

1. **Admin Overview & Real Statistics** (`/admin`):
   - Computes aggregated live metrics from PostgreSQL tables (Total students, verified accounts, pending verification queue, active exchanges, unresolved reports).
   - Real-time ranking of popular campus skills and recent security audit log records.
2. **Student Account Management** (`/admin/students`):
   - Multi-parameter filtering by search term (name/email/student ID), academic department, verification status, and account suspension status.
   - Profile inspection modal displaying karma rating, total completed exchanges, listed skills, and prior report history.
   - Disciplinary account suspension modal requiring documented reasons, with instant session revocation and student notification.
3. **College Verification Queue** (`/admin/verification`):
   - Review pending student identity claims, student ID cards, and institutional credentials.
   - One-click approval and documented rejection with administrative notes.
4. **Skill Listing Moderation** (`/admin/skills`):
   - Standardized catalog management (create, edit, delete skills with active exchange safety protections).
   - Student skill offerings moderation tab allowing administrators to remove non-compliant or inappropriate peer listings.
   - Skill categories management.
5. **Campus Reports & Moderation** (`/admin/reports`):
   - Review student safety reports, honor code flags, and communication disputes.
   - Workflow statuses: `PENDING → UNDER_REVIEW → RESOLVED / DISMISSED`.
   - Records resolver administrator ID and audit notes.
6. **Administrator Team Management** (`/admin/administrators`):
   - Provision distinct accounts with individual credentials.
   - Adjust permissions between `PLATFORM_ADMIN`, `COLLEGE_ADMIN`, and `TECHNICAL_ADMIN`.
   - Revoke administrator access with self-revocation protection.
   - Operational ownership transfer interface to hand over governance to college leadership.
7. **Security & Governance Audit Log** (`/admin/audit`):
   - Tamper-proof, immutable event log tracking all sensitive administrative actions.
   - Filter by administrative action type and target entity.
   - Detail inspection modal displaying the full JSON event context, actor, and client IP address.
8. **Platform Health & Institutional Settings** (`/admin/settings`):
   - Real-time PostgreSQL ping latency, pgvector extension availability & mode, and AI engine telemetry.
   - Live entity record counts (Users, Skills, Exchanges, Messages, Audit Logs).
   - College governance settings: institutional name, email domains, student ID requirements, and operating mode (`DEV_TEAM_MANAGED`, `SHARED_GOVERNANCE`, `COLLEGE_OPERATED`).

---

### 3. Safe Procedure for Provisioning the First Administrator

To prevent hardcoded credentials in production environments, SkillSwap Campus provides a secure CLI bootstrap script:

```bash
cd server
node scripts/create-admin.js \
  --email "admin.platform@apex.edu" \
  --name "Alex Mercer (Project Lead)" \
  --password "SecurePassword123!" \
  --role PLATFORM_ADMIN \
  --department "Computer Science & Engineering"
```

- **Features**:
  - Validates password complexity (minimum 8 characters, mixed case, numeric digits).
  - Hashes passwords using bcrypt (10 salt rounds).
  - Creates or elevates existing accounts to verified status.
  - Generates an immutable `FIRST_ADMIN_BOOTSTRAP` security audit log entry.
  - Can also be run interactively without CLI flags for prompted input.

---

### 4. Provisioning & Revoking Administrator Access

- **Appointing Administrators**:
  Authorized Platform Administrators can appoint new team members via `/admin/administrators` or `POST /api/admin/administrators`. Separate accounts are created with their individual campus email, department, and selected role (`COLLEGE_ADMIN`, `TECHNICAL_ADMIN`, `PLATFORM_ADMIN`).
- **Adjusting Permissions**:
  Platform Administrators can update role assignments via `PATCH /api/admin/administrators/:id/role`. The system prevents reassigning the only Platform Administrator to prevent lockouts.
- **Revoking Access**:
  Access can be revoked via `DELETE /api/admin/administrators/:id`, immediately demoting the account to a standard `STUDENT` role. Self-revocation is strictly blocked by the backend.

---

### 5. Transferring Operational Ownership to the College

When institutional college management accepts the platform, operational ownership can be transferred seamlessly without code rebuilding or service redeployment:

1. Log into the administrative console as `PLATFORM_ADMIN`.
2. Navigate to **Administrator Team** (`/admin/administrators`) and click **Transfer Ownership**.
3. Select the verified college administrator's email (e.g., `admin.college@apex.edu`).
4. Select the governance mode:
   - **`COLLEGE_OPERATED`**: College management takes full operational control of the platform.
   - **`SHARED_GOVERNANCE`**: Shared administration between the development team and college administration.
5. Enter the receiving college department (e.g., *Apex Office of the Dean of Academic Affairs*) and transition notes.
6. Click **Execute Operational Handover**.

The backend atomically:
- Updates platform configuration in `platformSettings.json`.
- Records an immutable `OPERATIONAL_OWNERSHIP_TRANSFERRED` audit event.
- Delivers an in-app governance notification to the designated college administrator.

---

### 6. Audit Record Protection & Immutability

Audit logs are strictly **append-only**:
- The backend contains **zero** `DELETE`, `PUT`, or `PATCH` routes for audit records.
- Any attempt to alter audit data results in an HTTP 404/405 error.
- Every entry records `actorId`, `action`, `targetType`, `targetId`, `details`, `ipAddress`, and `createdAt`.

---

### Backend Integration Tests (Vitest + Supertest):
```bash
cd server
npm test
```
*Tests verify:*
- Healthcheck & PostgreSQL connectivity
- Institutional verification rules & allowed email domain configuration
- Profile retrieval and bio/availability updates
- Category CRUD & administrative permissions
- Skill listing CRUD with pagination & search
- UserSkill teaching/learning offerings & updates
- AI semantic peer recommendations and match explanations
- Self-exchange request rejection
- Full exchange lifecycle: Send Request → Recipient Accept → Session Coordination → Completion Confirmation → Feedback Submission & Karma Recalculation
- Real-time chat security: Non-participants blocked with 403 Forbidden
- Administrative RBAC: Students blocked from `/api/admin/*`, Platform/College Admins granted access to metrics, user management, and security audit logs

### Frontend Unit & Component Tests (Vitest + React Testing Library):
```bash
cd client
npm test
```
*Tests verify:* Landing page rendering, institutional branding, public navigation, and design tokens.

### Production Build Verification:
```bash
cd client
npm run build
```

---

## 🛡️ Production Deployment Guide

1. **Database (PostgreSQL)**: Deploy on AWS RDS PostgreSQL, Supabase, Neon, or Railway with SSL connection pooling.
2. **Backend (Express + Socket.IO)**: Deploy to a persistent Node container environment (Render Web Service, AWS ECS, or DigitalOcean App Platform) that supports WebSocket upgrades and HTTP/1.1 sticky sessions.
3. **Frontend (Vite React)**: Deploy to Vercel, Netlify, or Cloudflare Pages with API proxying or `VITE_API_BASE_URL` pointed to the backend.
