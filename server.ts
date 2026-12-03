import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { createServer as createViteServer } from 'vite';

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'career-studio.db.json');

const ALLOWED_CAREER_IDS = new Set([
  'doctor',
  'architect',
  'software-engineer',
  'mechanical-engineer',
  'electrician',
  'chip-designer',
  'aerospace-engineer',
  'biotech-researcher',
]);

const ALLOWED_SUBJECTS = new Set([
  'Physics',
  'Mathematics',
  'Chemistry',
  'Biology',
  'Computer Science',
]);

const ALLOWED_GRADES = new Set(['9', '10', '11', '12']);

interface StoredUser {
  id: string;
  username: string;
  email: string;
  displayName: string;
  gradeLevel: string;
  favoriteSubjects: string[];
  passwordHash: string;
  passwordSalt: string;
  createdAt: string;
  updatedAt: string;
}

interface StoredAttempt {
  id: string;
  userId: string;
  careerId: string;
  level: number;
  proficiencyScore: number;
  interestRating: number;
  durationSeconds: number;
  subjectsPracticed: string[];
  summaryNote: string;
  completedAt: string;
}

interface StoredCareerStat {
  careerId: string;
  attemptsCount: number;
  bestScore: number;
  latestScore: number;
  averageScore: number;
  averageInterest: number;
  unlockedLevel: number;
  updatedAt: string;
}

interface DatabaseSchema {
  users: Record<string, StoredUser>;
  attemptsByUser: Record<string, StoredAttempt[]>;
  careerStatsByUser: Record<string, Record<string, StoredCareerStat>>;
}

interface SessionRecord {
  userId: string;
  expiresAt: number;
}

const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
const activeSessions = new Map<string, SessionRecord>();
const SESSION_SIGNING_KEY = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

let dbState: DatabaseSchema = {
  users: {},
  attemptsByUser: {},
  careerStatsByUser: {},
};

let writeQueue: Promise<void> = Promise.resolve();

async function loadDatabase(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    dbState = {
      users: parsed.users && typeof parsed.users === 'object' ? parsed.users : {},
      attemptsByUser: parsed.attemptsByUser && typeof parsed.attemptsByUser === 'object' ? parsed.attemptsByUser : {},
      careerStatsByUser: parsed.careerStatsByUser && typeof parsed.careerStatsByUser === 'object' ? parsed.careerStatsByUser : {},
    };
  } catch {
    await persistDatabase();
  }
}

function persistDatabase(): Promise<void> {
  const snapshot = JSON.stringify(dbState, null, 2);
  writeQueue = writeQueue.then(async () => {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tempFile = path.join(DATA_DIR, `career-studio.tmp.${crypto.randomBytes(6).toString('hex')}.json`);
    await fs.writeFile(tempFile, snapshot, 'utf8');
    await fs.rename(tempFile, DB_FILE);
  });
  return writeQueue;
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}

function createSessionToken(userId: string): string {
  const rawId = crypto.randomBytes(24).toString('hex');
  const signature = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(`${rawId}.${userId}`)
    .digest('hex');
  const token = `${rawId}.${signature}`;
  activeSessions.set(token, {
    userId,
    expiresAt: Date.now() + SESSION_TTL_MS,
  });
  return token;
}

function sanitizeUser(user: StoredUser) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    displayName: user.displayName,
    gradeLevel: user.gradeLevel,
    favoriteSubjects: user.favoriteSubjects,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function recomputeCareerStats(userId: string): Record<string, StoredCareerStat> {
  const attempts = dbState.attemptsByUser[userId] || [];
  const grouped: Record<string, StoredAttempt[]> = {};
  for (const att of attempts) {
    if (!grouped[att.careerId]) grouped[att.careerId] = [];
    grouped[att.careerId].push(att);
  }
  const statsMap: Record<string, StoredCareerStat> = {};
  for (const [careerId, list] of Object.entries(grouped)) {
    const sorted = [...list].sort((a, b) => a.completedAt.localeCompare(b.completedAt));
    const count = sorted.length;
    const bestScore = Math.max(...sorted.map((item) => item.proficiencyScore));
    const latest = sorted[sorted.length - 1];
    const averageScore = Math.round(sorted.reduce((sum, item) => sum + item.proficiencyScore, 0) / count);
    const averageInterest = Number(
      (sorted.reduce((sum, item) => sum + item.interestRating, 0) / count).toFixed(1)
    );
    const highestPassedLevel = sorted
      .filter((item) => item.proficiencyScore >= 60)
      .reduce((max, item) => Math.max(max, item.level), 0);
    statsMap[careerId] = {
      careerId,
      attemptsCount: count,
      bestScore,
      latestScore: latest.proficiencyScore,
      averageScore,
      averageInterest,
      unlockedLevel: Math.min(3, Math.max(1, highestPassedLevel + 1)),
      updatedAt: latest.completedAt,
    };
  }
  dbState.careerStatsByUser[userId] = statsMap;
  return statsMap;
}

function validateAttemptPayload(raw: unknown): {
  careerId: string;
  level: number;
  proficiencyScore: number;
  interestRating: number;
  durationSeconds: number;
  subjectsPracticed: string[];
  summaryNote: string;
} | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const careerId = typeof obj.careerId === 'string' ? obj.careerId.trim() : '';
  if (!ALLOWED_CAREER_IDS.has(careerId)) return null;

  const level = typeof obj.level === 'number' && Number.isFinite(obj.level) ? Math.round(obj.level) : 1;
  const clampedLevel = Math.max(1, Math.min(3, level));

  const scoreRaw = typeof obj.proficiencyScore === 'number' && Number.isFinite(obj.proficiencyScore)
    ? Math.round(obj.proficiencyScore)
    : -1;
  if (scoreRaw < 0 || scoreRaw > 100) return null;

  const interestRaw = typeof obj.interestRating === 'number' && Number.isFinite(obj.interestRating)
    ? Math.round(obj.interestRating)
    : -1;
  if (interestRaw < 1 || interestRaw > 5) return null;

  const durationRaw = typeof obj.durationSeconds === 'number' && Number.isFinite(obj.durationSeconds)
    ? Math.round(obj.durationSeconds)
    : 30;
  const durationSeconds = Math.max(1, Math.min(36000, durationRaw));

  const subjectsInput = Array.isArray(obj.subjectsPracticed) ? obj.subjectsPracticed : [];
  const subjectsPracticed = subjectsInput
    .filter((s): s is string => typeof s === 'string' && ALLOWED_SUBJECTS.has(s))
    .slice(0, 5);

  const summaryNote = typeof obj.summaryNote === 'string'
    ? obj.summaryNote.trim().slice(0, 180)
    : '';

  return {
    careerId,
    level: clampedLevel,
    proficiencyScore: scoreRaw,
    interestRating: interestRaw,
    durationSeconds,
    subjectsPracticed,
    summaryNote,
  };
}

function authenticateRequest(req: express.Request): StoredUser | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  const session = activeSessions.get(token);
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    activeSessions.delete(token);
    return null;
  }
  const user = dbState.users[session.userId];
  return user || null;
}

async function startServer() {
  await loadDatabase();

  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  app.post('/api/auth/register', async (req, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const usernameRaw = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
      const emailRaw = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const displayName = typeof body.displayName === 'string' ? body.displayName.trim().slice(0, 60) : '';
      const password = typeof body.password === 'string' ? body.password : '';
      const gradeLevel = typeof body.gradeLevel === 'string' && ALLOWED_GRADES.has(body.gradeLevel)
        ? body.gradeLevel
        : '10';
      const favoriteSubjects = Array.isArray(body.favoriteSubjects)
        ? body.favoriteSubjects
            .filter((s): s is string => typeof s === 'string' && ALLOWED_SUBJECTS.has(s))
            .slice(0, 5)
        : ['Physics', 'Mathematics'];

      if (!/^[a-z0-9_.-]{3,32}$/.test(usernameRaw)) {
        res.status(400).json({ error: 'Username must be 3–32 characters (letters, numbers, _, ., -).' });
        return;
      }
      if (!emailRaw || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRaw) || emailRaw.length > 120) {
        res.status(400).json({ error: 'Please enter a valid student email address.' });
        return;
      }
      if (password.length < 6 || password.length > 128) {
        res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
        return;
      }
      if (displayName.length < 2) {
        res.status(400).json({ error: 'Please enter your name (at least 2 characters).' });
        return;
      }

      const duplicate = Object.values(dbState.users).find(
        (u) => u.username === usernameRaw || u.email === emailRaw
      );
      if (duplicate) {
        res.status(409).json({ error: 'An account with this username or email already exists.' });
        return;
      }

      const id = `usr_${crypto.randomUUID()}`;
      const salt = crypto.randomBytes(16).toString('hex');
      const passwordHash = hashPassword(password, salt);
      const now = new Date().toISOString();

      const newUser: StoredUser = {
        id,
        username: usernameRaw,
        email: emailRaw,
        displayName,
        gradeLevel,
        favoriteSubjects,
        passwordHash,
        passwordSalt: salt,
        createdAt: now,
        updatedAt: now,
      };

      dbState.users[id] = newUser;
      dbState.attemptsByUser[id] = [];
      dbState.careerStatsByUser[id] = {};
      await persistDatabase();

      const token = createSessionToken(id);
      res.status(201).json({
        token,
        user: sanitizeUser(newUser),
        attempts: [],
        careerStats: {},
      });
    } catch {
      res.status(500).json({ error: 'Failed to create account. Please try again.' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const identifier = typeof body.identifier === 'string' ? body.identifier.trim().toLowerCase() : '';
      const password = typeof body.password === 'string' ? body.password : '';

      if (!identifier || !password) {
        res.status(400).json({ error: 'Enter your username or email and password.' });
        return;
      }

      const user = Object.values(dbState.users).find(
        (u) => u.username === identifier || u.email === identifier
      );
      if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
        res.status(401).json({ error: 'Incorrect username/email or password.' });
        return;
      }

      const token = createSessionToken(user.id);
      const attempts = dbState.attemptsByUser[user.id] || [];
      const careerStats = dbState.careerStatsByUser[user.id] || recomputeCareerStats(user.id);
      res.json({
        token,
        user: sanitizeUser(user),
        attempts,
        careerStats,
      });
    } catch {
      res.status(500).json({ error: 'Sign in failed. Please try again.' });
    }
  });

  app.post('/api/auth/logout', (req, res) => {
    const header = req.headers.authorization;
    if (header && header.startsWith('Bearer ')) {
      const token = header.slice('Bearer '.length).trim();
      activeSessions.delete(token);
    }
    res.json({ ok: true });
  });

  app.get('/api/me', (req, res) => {
    const user = authenticateRequest(req);
    if (!user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const attempts = dbState.attemptsByUser[user.id] || [];
    const careerStats = dbState.careerStatsByUser[user.id] || recomputeCareerStats(user.id);
    res.json({
      user: sanitizeUser(user),
      attempts,
      careerStats,
    });
  });

  app.patch('/api/me/profile', async (req, res) => {
    const user = authenticateRequest(req);
    if (!user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    if (typeof body.displayName === 'string' && body.displayName.trim().length >= 2) {
      user.displayName = body.displayName.trim().slice(0, 60);
    }
    if (typeof body.gradeLevel === 'string' && ALLOWED_GRADES.has(body.gradeLevel)) {
      user.gradeLevel = body.gradeLevel;
    }
    if (Array.isArray(body.favoriteSubjects)) {
      user.favoriteSubjects = body.favoriteSubjects
        .filter((s): s is string => typeof s === 'string' && ALLOWED_SUBJECTS.has(s))
        .slice(0, 5);
    }
    user.updatedAt = new Date().toISOString();
    dbState.users[user.id] = user;
    await persistDatabase();
    res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/attempts', async (req, res) => {
    const user = authenticateRequest(req);
    if (!user) {
      res.status(401).json({ error: 'Sign in required to save attempts to your account.' });
      return;
    }
    const validated = validateAttemptPayload(req.body);
    if (!validated) {
      res.status(400).json({ error: 'Invalid simulation attempt data.' });
      return;
    }

    const attempt: StoredAttempt = {
      id: `att_${crypto.randomUUID()}`,
      userId: user.id,
      careerId: validated.careerId,
      level: validated.level,
      proficiencyScore: validated.proficiencyScore,
      interestRating: validated.interestRating,
      durationSeconds: validated.durationSeconds,
      subjectsPracticed: validated.subjectsPracticed,
      summaryNote: validated.summaryNote,
      completedAt: new Date().toISOString(),
    };

    if (!dbState.attemptsByUser[user.id]) {
      dbState.attemptsByUser[user.id] = [];
    }
    dbState.attemptsByUser[user.id].push(attempt);
    const careerStats = recomputeCareerStats(user.id);
    await persistDatabase();

    res.status(201).json({
      attempt,
      attempts: dbState.attemptsByUser[user.id],
      careerStats,
    });
  });

  app.post('/api/attempts/sync-guest', async (req, res) => {
    const user = authenticateRequest(req);
    if (!user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const body = req.body as { attempts?: unknown[] };
    const incomingList = Array.isArray(body.attempts) ? body.attempts.slice(0, 50) : [];
    if (!dbState.attemptsByUser[user.id]) {
      dbState.attemptsByUser[user.id] = [];
    }

    let importedCount = 0;
    for (const rawItem of incomingList) {
      const validated = validateAttemptPayload(rawItem);
      if (!validated) continue;
      const completedAt =
        rawItem && typeof rawItem === 'object' && typeof (rawItem as Record<string, unknown>).completedAt === 'string'
          ? String((rawItem as Record<string, unknown>).completedAt).slice(0, 40)
          : new Date().toISOString();
      dbState.attemptsByUser[user.id].push({
        id: `att_${crypto.randomUUID()}`,
        userId: user.id,
        careerId: validated.careerId,
        level: validated.level,
        proficiencyScore: validated.proficiencyScore,
        interestRating: validated.interestRating,
        durationSeconds: validated.durationSeconds,
        subjectsPracticed: validated.subjectsPracticed,
        summaryNote: validated.summaryNote,
        completedAt,
      });
      importedCount += 1;
    }

    const careerStats = recomputeCareerStats(user.id);
    if (importedCount > 0) {
      await persistDatabase();
    }
    res.json({
      importedCount,
      attempts: dbState.attemptsByUser[user.id],
      careerStats,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Career Studio server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
