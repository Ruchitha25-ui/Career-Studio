import { describe, expect, it } from 'vitest';
import { CAREERS, SCHOOL_SUBJECTS, getCareerById } from '../src/data/careers';
import {
  ALL_SKILL_PILLARS,
  ALL_SUBJECTS,
  computeCareerMatches,
  computeCareerStatsFromAttempts,
  computeSkillProficiency,
  computeSubjectMetrics,
} from '../src/utils/alignment';
import type { SimulationAttempt } from '../src/types/career';
import { validateAttemptPayload } from '../server/app';

const SAMPLE_ATTEMPTS: SimulationAttempt[] = [
  {
    id: 'att_1',
    careerId: 'doctor',
    level: 1,
    proficiencyScore: 92,
    interestRating: 5,
    durationSeconds: 75,
    subjectsPracticed: ['Biology', 'Chemistry'],
    summaryNote: 'Case 01 — Accurate diagnosis',
    completedAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'att_2',
    careerId: 'doctor',
    level: 2,
    proficiencyScore: 84,
    interestRating: 4,
    durationSeconds: 90,
    subjectsPracticed: ['Biology', 'Chemistry'],
    summaryNote: 'Case 02 — Accurate diagnosis',
    completedAt: '2026-12-02T10:00:00.000Z',
  },
  {
    id: 'att_3',
    careerId: 'software-engineer',
    level: 1,
    proficiencyScore: 55,
    interestRating: 2,
    durationSeconds: 45,
    subjectsPracticed: ['Computer Science', 'Mathematics'],
    summaryNote: 'Ticket 01 — Edge case miss',
    completedAt: '2026-12-02T12:00:00.000Z',
  },
];

describe('Curriculum & Career Catalog Integrity', () => {
  it('defines all 8 careers with unique IDs, unique studio photos, and 3-step guides', () => {
    expect(CAREERS).toHaveLength(8);
    const ids = new Set(CAREERS.map((c) => c.id));
    const images = new Set(CAREERS.map((c) => c.imageUrl));
    expect(ids.size).toBe(8);
    expect(images.size).toBe(8);

    for (const career of CAREERS) {
      expect(career.quickSteps).toHaveLength(3);
      expect(career.primarySubjects.length).toBeGreaterThanOrEqual(2);
      expect(career.subjectConnections.length).toBeGreaterThanOrEqual(2);
      const weightSum = ALL_SKILL_PILLARS.reduce(
        (sum, pillar) => sum + career.skillWeights[pillar],
        0
      );
      expect(weightSum).toBeCloseTo(1, 2);
    }
  });

  it('defines all 5 Grades 9–12 school subjects with imagery and topics', () => {
    expect(SCHOOL_SUBJECTS).toHaveLength(5);
    for (const subjectName of ALL_SUBJECTS) {
      const subj = SCHOOL_SUBJECTS.find((s) => s.name === subjectName);
      expect(subj).toBeDefined();
      expect(subj?.imageUrl).toMatch(/^\/src\/assets\/images\/.+\.jpg$/);
      expect(subj?.intermediateTopics.length).toBeGreaterThanOrEqual(4);
    }
    expect(getCareerById('doctor')?.title).toBe('Doctor');
    expect(getCareerById('nonexistent')).toBeUndefined();
  });
});

describe('Skill Proficiency, Subject Metrics & Career Alignment', () => {
  it('computes weighted skill proficiencies between 0 and 100', () => {
    const empty = computeSkillProficiency([]);
    for (const pillar of ALL_SKILL_PILLARS) {
      expect(empty[pillar]).toBe(0);
    }

    const profile = computeSkillProficiency(SAMPLE_ATTEMPTS);
    // Lifescience is driven purely by the high Doctor scores (92 and 84 -> avg 88)
    expect(profile.lifescience).toBe(88);
    expect(profile.analytical).toBe(72);
    expect(profile.lifescience).toBeGreaterThan(profile.analytical);
    for (const pillar of ALL_SKILL_PILLARS) {
      expect(profile[pillar]).toBeGreaterThanOrEqual(0);
      expect(profile[pillar]).toBeLessThanOrEqual(100);
    }
  });

  it('aggregates career stats and unlocks level 3 after passing level 2 (>=60%)', () => {
    const stats = computeCareerStatsFromAttempts(SAMPLE_ATTEMPTS);
    expect(stats.doctor).toBeDefined();
    expect(stats.doctor.attemptsCount).toBe(2);
    expect(stats.doctor.bestScore).toBe(92);
    expect(stats.doctor.latestScore).toBe(84);
    expect(stats.doctor.averageScore).toBe(88);
    expect(stats.doctor.averageInterest).toBe(4.5);
    expect(stats.doctor.unlockedLevel).toBe(3);

    // Software engineer scored 55 (<60) on level 1, so unlockedLevel stays 1
    expect(stats['software-engineer'].unlockedLevel).toBe(1);
  });

  it('computes subject metrics and preference flags accurately', () => {
    const metrics = computeSubjectMetrics(SAMPLE_ATTEMPTS, ['Biology', 'Physics']);
    expect(metrics.Biology.sessions).toBe(2);
    expect(metrics.Biology.proficiency).toBe(88);
    expect(metrics.Biology.interest).toBe(4.5);
    expect(metrics.Biology.isPreferred).toBe(true);
    expect(metrics.Physics.sessions).toBe(0);
    expect(metrics.Physics.isPreferred).toBe(true);
    expect(metrics['Computer Science'].isPreferred).toBe(false);
  });

  it('ranks attempted high-score + high-interest careers above low-fit ones', () => {
    const stats = computeCareerStatsFromAttempts(SAMPLE_ATTEMPTS);
    const ranked = computeCareerMatches(SAMPLE_ATTEMPTS, stats, ['Biology', 'Chemistry']);
    expect(ranked[0].career.id).toBe('doctor');
    expect(ranked[0].attempted).toBe(true);
    expect(ranked[0].alignmentScore).toBeGreaterThanOrEqual(85);
    expect(ranked[ranked.length - 1].alignmentScore).toBeLessThan(ranked[0].alignmentScore);
  });

  it('ranks careers by favorite subjects even before any attempts exist', () => {
    const ranked = computeCareerMatches([], {}, ['Computer Science', 'Physics']);
    expect(ranked[0].career.id).toBe('chip-designer');
    expect(ranked[0].subjectMatchCount).toBe(2);
  });
});

describe('Server Attempt Payload Validation', () => {
  it('accepts valid attempt payloads and sanitizes fields', () => {
    const valid = validateAttemptPayload({
      careerId: 'chip-designer',
      level: 2,
      proficiencyScore: 87.6,
      interestRating: 5,
      durationSeconds: 120,
      subjectsPracticed: ['Computer Science', 'InvalidSubject', 'Physics'],
      summaryNote: '  Passed truth table  ',
    });
    expect(valid).toEqual({
      careerId: 'chip-designer',
      level: 2,
      proficiencyScore: 88,
      interestRating: 5,
      durationSeconds: 120,
      subjectsPracticed: ['Computer Science', 'Physics'],
      summaryNote: 'Passed truth table',
    });
  });

  it('rejects invalid careerIds, out-of-range scores, and bad ratings', () => {
    expect(validateAttemptPayload(null)).toBeNull();
    expect(validateAttemptPayload({ careerId: 'astronaut', proficiencyScore: 80, interestRating: 4 })).toBeNull();
    expect(validateAttemptPayload({ careerId: 'doctor', proficiencyScore: 105, interestRating: 4 })).toBeNull();
    expect(validateAttemptPayload({ careerId: 'doctor', proficiencyScore: 80, interestRating: 6 })).toBeNull();
  });
});
