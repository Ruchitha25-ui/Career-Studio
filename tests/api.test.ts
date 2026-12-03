import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../server/app';

let server: http.Server;
let baseUrl = '';
let tempDir = '';

function extractCookieValue(res: Response, name: string): string | null {
  const setCookie = res.headers.get('set-cookie');
  if (!setCookie) return null;
  const match = setCookie.match(new RegExp(`${name}=([^;]+)`));
  return match ? `${name}=${match[1]}` : null;
}

describe('Career Studio API Security, Sessions & Persistence', () => {
  beforeAll(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'career-studio-api-'));
    const dbFilePath = path.join(tempDir, 'test.db.json');
    const app = await createApp({
      dbFilePath,
      sessionSecret: 'test-only-signing-secret-1234567890',
      authRateLimitMax: 6,
      authRateLimitWindowMs: 60_000,
    });

    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        if (addr && typeof addr === 'object') {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    if (tempDir) {
      await fs.rm(tempDir, { recursive: true, force: true });
    }
  });

  it('returns health check with baseline security headers', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    expect(res.status).toBe(200);
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
    const body = (await res.json()) as { ok: boolean };
    expect(body.ok).toBe(true);
  });

  it('blocks mutating requests missing the CSRF verification header', async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'csrf_test',
        email: 'csrf@school.edu',
        displayName: 'CSRF Test',
        password: 'password123',
      }),
    });
    expect(res.status).toBe(403);
  });

  it('registers a student with signed HttpOnly cookie, persists /api/me, saves attempts, and revokes on logout', async () => {
    const registerRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'CareerStudio',
      },
      body: JSON.stringify({
        username: 'maya_student',
        email: 'maya@highschool.edu',
        displayName: 'Maya Patel',
        gradeLevel: '11',
        favoriteSubjects: ['Biology', 'Chemistry'],
        password: 'securePassword1!',
      }),
    });

    expect(registerRes.status).toBe(201);
    const setCookieHeader = registerRes.headers.get('set-cookie') || '';
    expect(setCookieHeader).toContain('cs_session=');
    expect(setCookieHeader).toContain('HttpOnly');

    const regData = (await registerRes.json()) as {
      user: Record<string, unknown>;
      attempts: unknown[];
    };
    expect(regData.user.username).toBe('maya_student');
    expect(regData.user.passwordHash).toBeUndefined();
    expect(regData.user.passwordSalt).toBeUndefined();

    const cookie = extractCookieValue(registerRes, 'cs_session');
    expect(cookie).toBeTruthy();

    // Verify session persists on /api/me
    const meRes = await fetch(`${baseUrl}/api/me`, {
      headers: { Cookie: cookie! },
    });
    expect(meRes.status).toBe(200);
    const meData = (await meRes.json()) as { user: { gradeLevel: string } };
    expect(meData.user.gradeLevel).toBe('11');

    // Reject invalid attempt bounds
    const badAttemptRes = await fetch(`${baseUrl}/api/attempts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'CareerStudio',
        Cookie: cookie!,
      },
      body: JSON.stringify({
        careerId: 'doctor',
        level: 1,
        proficiencyScore: 999,
        interestRating: 5,
      }),
    });
    expect(badAttemptRes.status).toBe(400);

    // Save valid simulation attempt
    const attemptRes = await fetch(`${baseUrl}/api/attempts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'CareerStudio',
        Cookie: cookie!,
      },
      body: JSON.stringify({
        careerId: 'doctor',
        level: 1,
        proficiencyScore: 94,
        interestRating: 5,
        durationSeconds: 65,
        subjectsPracticed: ['Biology', 'Chemistry'],
        summaryNote: 'Case 01 — Accurate diagnosis',
      }),
    });
    expect(attemptRes.status).toBe(201);
    const attemptBody = (await attemptRes.json()) as {
      attempts: unknown[];
      careerStats: Record<string, { bestScore: number; unlockedLevel: number }>;
    };
    expect(attemptBody.attempts).toHaveLength(1);
    expect(attemptBody.careerStats.doctor.bestScore).toBe(94);
    expect(attemptBody.careerStats.doctor.unlockedLevel).toBe(2);

    // Sync guest attempts
    const syncRes = await fetch(`${baseUrl}/api/attempts/sync-guest`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'CareerStudio',
        Cookie: cookie!,
      },
      body: JSON.stringify({
        attempts: [
          {
            careerId: 'architect',
            level: 1,
            proficiencyScore: 82,
            interestRating: 4,
            durationSeconds: 90,
            subjectsPracticed: ['Mathematics', 'Physics'],
            summaryNote: 'Brief 01 — Sunlit clinic',
          },
        ],
      }),
    });
    expect(syncRes.status).toBe(200);
    const syncBody = (await syncRes.json()) as { importedCount: number; attempts: unknown[] };
    expect(syncBody.importedCount).toBe(1);
    expect(syncBody.attempts).toHaveLength(2);

    // Update profile
    const patchRes = await fetch(`${baseUrl}/api/me/profile`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'CareerStudio',
        Cookie: cookie!,
      },
      body: JSON.stringify({
        gradeLevel: '12',
        favoriteSubjects: ['Biology', 'Physics'],
      }),
    });
    expect(patchRes.status).toBe(200);
    const patchBody = (await patchRes.json()) as { user: { gradeLevel: string; favoriteSubjects: string[] } };
    expect(patchBody.user.gradeLevel).toBe('12');
    expect(patchBody.user.favoriteSubjects).toEqual(['Biology', 'Physics']);

    // Logout revokes token
    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: {
        'X-Requested-With': 'CareerStudio',
        Cookie: cookie!,
      },
    });
    expect(logoutRes.status).toBe(200);

    // Old cookie is now rejected by /api/me
    const afterLogoutMe = await fetch(`${baseUrl}/api/me`, {
      headers: { Cookie: cookie! },
    });
    expect(afterLogoutMe.status).toBe(401);
  });

  it('rejects wrong password with 401 and enforces auth rate limiting with 429', async () => {
    // 1st login attempt -> 401
    const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'CareerStudio',
      },
      body: JSON.stringify({
        identifier: 'maya_student',
        password: 'wrong-password',
      }),
    });
    expect(badLogin.status).toBe(401);

    // Exhaust remaining rate limit (max is 6; register used 1, badLogin used 1 -> 4 more succeed, 7th hits 429)
    let hit429 = false;
    for (let i = 0; i < 6; i++) {
      const res = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'CareerStudio',
        },
        body: JSON.stringify({
          identifier: 'maya_student',
          password: 'securePassword1!',
        }),
      });
      if (res.status === 429) {
        hit429 = true;
        break;
      }
      expect(res.status).toBe(200);
    }
    expect(hit429).toBe(true);
  });
});
