import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

export const ALLOWED_CAREER_IDS = new Set([
  'doctor',
  'architect',
  'software-engineer',
  'mechanical-engineer',
  'electrician',
  'chip-designer',
  'aerospace-engineer',
  'biotech-researcher',
]);

export const ALLOWED_SUBJECTS = new Set([
  'Physics',
  'Mathematics',
  'Chemistry',
  'Biology',
  'Computer Science',
]);

export const ALLOWED_GRADES = new Set(['9', '10', '11', '12']);

export interface StoredUser {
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

export interface StoredAttempt {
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

export interface StoredCareerStat {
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

export interface AppOptions {
  dbFilePath?: string;
  sessionSecret?: string;
  authRateLimitMax?: number;
  authRateLimitWindowMs?: number;
}

const SESSION_COOKIE_NAME = 'cs_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export function validateAttemptPayload(raw: unknown): {
  careerId: string;
  level: number;
  proficiencyScore: number;
  interestRating: number;
  durationSeconds: number;
  subjectsPracticed: string[];
  summaryNote: string;
} | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const careerId = typeof obj.careerId === 'string' ? obj.careerId.trim() : '';
  if (!ALLOWED_CAREER_IDS.has(careerId)) return null;

  const level = typeof obj.level === 'number' && Number.isFinite(obj.level) ? Math.round(obj.level) : 1;
  const clampedLevel = Math.max(1, Math.min(3, level));

  const scoreRaw =
    typeof obj.proficiencyScore === 'number' && Number.isFinite(obj.proficiencyScore)
      ? Math.round(obj.proficiencyScore)
      : -1;
  if (scoreRaw < 0 || scoreRaw > 100) return null;

  const interestRaw =
    typeof obj.interestRating === 'number' && Number.isFinite(obj.interestRating)
      ? Math.round(obj.interestRating)
      : -1;
  if (interestRaw < 1 || interestRaw > 5) return null;

  const durationRaw =
    typeof obj.durationSeconds === 'number' && Number.isFinite(obj.durationSeconds)
      ? Math.round(obj.durationSeconds)
      : 30;
  const durationSeconds = Math.max(1, Math.min(36000, durationRaw));

  const subjectsInput = Array.isArray(obj.subjectsPracticed) ? obj.subjectsPracticed : [];
  const subjectsPracticed = Array.from(
    new Set(
      subjectsInput.filter(
        (s): s is string => typeof s === 'string' && ALLOWED_SUBJECTS.has(s)
      )
    )
  ).slice(0, 5);

  const summaryNote =
    typeof obj.summaryNote === 'string' ? obj.summaryNote.trim().slice(0, 180) : '';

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

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}

function parseCookies(headerValue: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!headerValue) return result;
  for (const part of headerValue.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    const val = part.slice(eqIndex + 1).trim();
    if (key) {
      try {
        result[key] = decodeURIComponent(val);
      } catch {
        result[key] = val;
      }
    }
  }
  return result;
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

export async function createApp(options: AppOptions = {}) {
  const dbFilePath =
    options.dbFilePath || path.resolve(process.cwd(), 'data', 'career-studio.db.json');
  const dataDir = path.dirname(dbFilePath);
  const signingKey =
    options.sessionSecret || process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
  const authRateLimitMax = options.authRateLimitMax ?? 25;
  const authRateLimitWindowMs = options.authRateLimitWindowMs ?? 60_000;

  let dbState: DatabaseSchema = {
    users: {},
    attemptsByUser: {},
    careerStatsByUser: {},
  };

  // O(1) lookup indexes
  const userIdByUsername = new Map<string, string>();
  const userIdByEmail = new Map<string, string>();
  const revokedSessionIds = new Map<string, number>();
  const rateBuckets = new Map<string, number[]>();

  let writeQueue: Promise<void> = Promise.resolve();

  function rebuildIndexes() {
    userIdByUsername.clear();
    userIdByEmail.clear();
    for (const user of Object.values(dbState.users)) {
      userIdByUsername.set(user.username, user.id);
      userIdByEmail.set(user.email, user.id);
    }
  }

  function persistDatabase(): Promise<void> {
    const snapshot = JSON.stringify(dbState, null, 2);
    writeQueue = writeQueue.then(async () => {
      await fs.mkdir(dataDir, { recursive: true });
      const tempFile = path.join(
        dataDir,
        `career-studio.tmp.${crypto.randomBytes(6).toString('hex')}.json`
      );
      await fs.writeFile(tempFile, snapshot, 'utf8');
      await fs.rename(tempFile, dbFilePath);
    });
    return writeQueue;
  }

  async function loadDatabase(): Promise<void> {
    await fs.mkdir(dataDir, { recursive: true });
    try {
      const raw = await fs.readFile(dbFilePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
      dbState = {
        users: parsed.users && typeof parsed.users === 'object' ? parsed.users : {},
        attemptsByUser:
          parsed.attemptsByUser && typeof parsed.attemptsByUser === 'object'
            ? parsed.attemptsByUser
            : {},
        careerStatsByUser:
          parsed.careerStatsByUser && typeof parsed.careerStatsByUser === 'object'
            ? parsed.careerStatsByUser
            : {},
      };
      rebuildIndexes();
    } catch {
      await persistDatabase();
    }
  }

  await loadDatabase();

  function createSignedSessionToken(userId: string): string {
    const jti = crypto.randomBytes(16).toString('hex');
    const exp = Date.now() + SESSION_TTL_MS;
    const payload = Buffer.from(JSON.stringify({ uid: userId, exp, jti }), 'utf8').toString(
      'base64url'
    );
    const sig = crypto.createHmac('sha256', signingKey).update(payload).digest('base64url');
    return `${payload}.${sig}`;
  }

  function verifySignedSessionToken(
    token: string
  ): { uid: string; exp: number; jti: string } | null {
    const dot = token.indexOf('.');
    if (dot <= 0) return null;
    const payload = token.slice(0, dot);
    const providedSig = token.slice(dot + 1);
    if (!payload || !providedSig) return null;

    const expectedSig = crypto
      .createHmac('sha256', signingKey)
      .update(payload)
      .digest('base64url');
    const a = Buffer.from(providedSig, 'utf8');
    const b = Buffer.from(expectedSig, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

    try {
      const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
        uid?: unknown;
        exp?: unknown;
        jti?: unknown;
      };
      if (
        typeof decoded.uid !== 'string' ||
        typeof decoded.exp !== 'number' ||
        typeof decoded.jti !== 'string'
      ) {
        return null;
      }
      if (Date.now() > decoded.exp) return null;
      if (revokedSessionIds.has(decoded.jti)) return null;
      return { uid: decoded.uid, exp: decoded.exp, jti: decoded.jti };
    } catch {
      return null;
    }
  }

  function setSessionCookie(req: express.Request, res: express.Response, token: string) {
    const isHttps =
      req.secure ||
      req.headers['x-forwarded-proto'] === 'https' ||
      process.env.NODE_ENV === 'production';
    const maxAgeSec = Math.floor(SESSION_TTL_MS / 1000);
    const parts = [
      `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
      'Path=/',
      `Max-Age=${maxAgeSec}`,
      'HttpOnly',
    ];
    if (isHttps) {
      parts.push('SameSite=None', 'Secure', 'Partitioned');
    } else {
      parts.push('SameSite=Lax');
    }
    res.setHeader('Set-Cookie', parts.join('; '));
  }

  function clearSessionCookie(req: express.Request, res: express.Response) {
    const isHttps =
      req.secure ||
      req.headers['x-forwarded-proto'] === 'https' ||
      process.env.NODE_ENV === 'production';
    const parts = [
      `${SESSION_COOKIE_NAME}=`,
      'Path=/',
      'Max-Age=0',
      'HttpOnly',
    ];
    if (isHttps) {
      parts.push('SameSite=None', 'Secure', 'Partitioned');
    } else {
      parts.push('SameSite=Lax');
    }
    res.setHeader('Set-Cookie', parts.join('; '));
  }

  function extractTokenFromRequest(req: express.Request): string | null {
    const cookies = parseCookies(req.headers.cookie);
    if (cookies[SESSION_COOKIE_NAME]) return cookies[SESSION_COOKIE_NAME];
    const header = req.headers.authorization;
    if (header && header.startsWith('Bearer ')) {
      return header.slice('Bearer '.length).trim();
    }
    return null;
  }

  function authenticateRequest(req: express.Request): StoredUser | null {
    const token = extractTokenFromRequest(req);
    if (!token) return null;
    const verified = verifySignedSessionToken(token);
    if (!verified) return null;
    return Object.hasOwn(dbState.users, verified.uid) ? dbState.users[verified.uid] : null;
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
      const averageScore = Math.round(
        sorted.reduce((sum, item) => sum + item.proficiencyScore, 0) / count
      );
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

  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '256kb' }));

  // Baseline security headers (iframe-compatible)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  // CSRF protection on all mutating API requests
  app.use('/api', (req, res, next) => {
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
      next();
      return;
    }

    const customHeader = req.headers['x-requested-with'];
    if (customHeader !== 'CareerStudio') {
      res.status(403).json({ error: 'Missing required CSRF verification header.' });
      return;
    }

    const originHeader = req.headers.origin;
    if (originHeader) {
      try {
        const originHost = new URL(originHeader).host;
        const expectedHost = String(req.headers['x-forwarded-host'] || req.headers.host || '');
        if (expectedHost && originHost !== expectedHost) {
          res.status(403).json({ error: 'Origin mismatch.' });
          return;
        }
      } catch {
        res.status(403).json({ error: 'Invalid Origin header.' });
        return;
      }
    }
    next();
  });

  // Sliding-window rate limiter for auth endpoints
  const checkAuthRateLimit = (
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    const key = req.ip || 'unknown';
    const now = Date.now();
    const cutoff = now - authRateLimitWindowMs;
    const recent = (rateBuckets.get(key) || []).filter((ts) => ts > cutoff);
    if (recent.length >= authRateLimitMax) {
      res.status(429).json({ error: 'Too many authentication attempts. Please wait a minute.' });
      return;
    }
    recent.push(now);
    rateBuckets.set(key, recent);
    next();
  };

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  app.post('/api/auth/register', checkAuthRateLimit, async (req, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const usernameRaw =
        typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
      const emailRaw = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const displayName =
        typeof body.displayName === 'string' ? body.displayName.trim().slice(0, 60) : '';
      const password = typeof body.password === 'string' ? body.password : '';
      const gradeLevel =
        typeof body.gradeLevel === 'string' && ALLOWED_GRADES.has(body.gradeLevel)
          ? body.gradeLevel
          : '10';
      const favoriteSubjects = Array.isArray(body.favoriteSubjects)
        ? Array.from(
            new Set(
              body.favoriteSubjects.filter(
                (s): s is string => typeof s === 'string' && ALLOWED_SUBJECTS.has(s)
              )
            )
          ).slice(0, 5)
        : ['Physics', 'Mathematics'];

      if (!/^[a-z0-9_.-]{3,32}$/.test(usernameRaw)) {
        res
          .status(400)
          .json({ error: 'Username must be 3–32 characters (letters, numbers, _, ., -).' });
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

      if (userIdByUsername.has(usernameRaw) || userIdByEmail.has(emailRaw)) {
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
      userIdByUsername.set(usernameRaw, id);
      userIdByEmail.set(emailRaw, id);
      await persistDatabase();

      const token = createSignedSessionToken(id);
      setSessionCookie(req, res, token);

      res.status(201).json({
        user: sanitizeUser(newUser),
        attempts: [],
        careerStats: {},
      });
    } catch {
      res.status(500).json({ error: 'Failed to create account. Please try again.' });
    }
  });

  app.post('/api/auth/login', checkAuthRateLimit, async (req, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const identifier =
        typeof body.identifier === 'string' ? body.identifier.trim().toLowerCase() : '';
      const password = typeof body.password === 'string' ? body.password : '';

      if (!identifier || !password) {
        res.status(400).json({ error: 'Enter your username or email and password.' });
        return;
      }

      const userId = userIdByUsername.get(identifier) || userIdByEmail.get(identifier);
      const user = userId ? dbState.users[userId] : undefined;
      if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
        res.status(401).json({ error: 'Incorrect username/email or password.' });
        return;
      }

      const token = createSignedSessionToken(user.id);
      setSessionCookie(req, res, token);

      const attempts = dbState.attemptsByUser[user.id] || [];
      const careerStats = dbState.careerStatsByUser[user.id] || recomputeCareerStats(user.id);
      res.json({
        user: sanitizeUser(user),
        attempts,
        careerStats,
      });
    } catch {
      res.status(500).json({ error: 'Sign in failed. Please try again.' });
    }
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = extractTokenFromRequest(req);
    if (token) {
      const verified = verifySignedSessionToken(token);
      if (verified) {
        revokedSessionIds.set(verified.jti, verified.exp);
        // Clean up expired revocations
        const now = Date.now();
        for (const [jti, exp] of revokedSessionIds.entries()) {
          if (now > exp) revokedSessionIds.delete(jti);
        }
      }
    }
    clearSessionCookie(req, res);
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
      user.favoriteSubjects = Array.from(
        new Set(
          body.favoriteSubjects.filter(
            (s): s is string => typeof s === 'string' && ALLOWED_SUBJECTS.has(s)
          )
        )
      ).slice(0, 5);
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
      const rawCompleted =
        rawItem &&
        typeof rawItem === 'object' &&
        typeof (rawItem as Record<string, unknown>).completedAt === 'string'
          ? String((rawItem as Record<string, unknown>).completedAt).slice(0, 40)
          : new Date().toISOString();
      const parsedDate = Number.isNaN(Date.parse(rawCompleted))
        ? new Date().toISOString()
        : new Date(rawCompleted).toISOString();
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
        completedAt: parsedDate,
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

  return app;
}
