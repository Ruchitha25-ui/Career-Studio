import { CAREERS, getCareerById } from '../data/careers';
import type {
  CareerId,
  CareerMatchResult,
  CareerStat,
  SchoolSubject,
  SimulationAttempt,
  SkillPillar,
} from '../types/career';

export const ALL_SKILL_PILLARS: SkillPillar[] = [
  'analytical',
  'spatial',
  'systems',
  'lifescience',
  'optimization',
];

export const ALL_SUBJECTS: SchoolSubject[] = [
  'Physics',
  'Mathematics',
  'Chemistry',
  'Biology',
  'Computer Science',
];

export function computeSkillProficiency(
  attempts: SimulationAttempt[]
): Record<SkillPillar, number> {
  const weightedSum: Record<SkillPillar, number> = {
    analytical: 0,
    spatial: 0,
    systems: 0,
    lifescience: 0,
    optimization: 0,
  };
  const weightTotal: Record<SkillPillar, number> = {
    analytical: 0,
    spatial: 0,
    systems: 0,
    lifescience: 0,
    optimization: 0,
  };

  for (const att of attempts) {
    const career = getCareerById(att.careerId);
    if (!career) continue;
    for (const pillar of ALL_SKILL_PILLARS) {
      const w = career.skillWeights[pillar];
      if (w > 0) {
        weightedSum[pillar] += att.proficiencyScore * w;
        weightTotal[pillar] += w;
      }
    }
  }

  const result = {} as Record<SkillPillar, number>;
  for (const pillar of ALL_SKILL_PILLARS) {
    result[pillar] =
      weightTotal[pillar] > 0 ? Math.round(weightedSum[pillar] / weightTotal[pillar]) : 0;
  }
  return result;
}

export function computeSubjectMetrics(
  attempts: SimulationAttempt[],
  favoriteSubjects: SchoolSubject[]
): Record<
  SchoolSubject,
  {
    proficiency: number;
    interest: number;
    sessions: number;
    isPreferred: boolean;
  }
> {
  const map = {} as Record<
    SchoolSubject,
    {
      proficiency: number;
      interest: number;
      sessions: number;
      isPreferred: boolean;
    }
  >;

  for (const subj of ALL_SUBJECTS) {
    const matching = attempts.filter((a) => a.subjectsPracticed.includes(subj));
    const sessions = matching.length;
    const proficiency =
      sessions > 0
        ? Math.round(matching.reduce((s, a) => s + a.proficiencyScore, 0) / sessions)
        : 0;
    const interest =
      sessions > 0
        ? Number((matching.reduce((s, a) => s + a.interestRating, 0) / sessions).toFixed(1))
        : 0;
    map[subj] = {
      proficiency,
      interest,
      sessions,
      isPreferred: favoriteSubjects.includes(subj),
    };
  }
  return map;
}

export function computeCareerStatsFromAttempts(
  attempts: SimulationAttempt[]
): Record<string, CareerStat> {
  const grouped: Record<string, SimulationAttempt[]> = {};
  for (const att of attempts) {
    if (!grouped[att.careerId]) grouped[att.careerId] = [];
    grouped[att.careerId].push(att);
  }
  const stats: Record<string, CareerStat> = {};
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
    stats[careerId] = {
      careerId: careerId as CareerId,
      attemptsCount: count,
      bestScore,
      latestScore: latest.proficiencyScore,
      averageScore,
      averageInterest,
      unlockedLevel: Math.min(3, Math.max(1, highestPassedLevel + 1)),
      updatedAt: latest.completedAt,
    };
  }
  return stats;
}

export function computeCareerMatches(
  attempts: SimulationAttempt[],
  careerStats: Record<string, CareerStat>,
  favoriteSubjects: SchoolSubject[]
): CareerMatchResult[] {
  const skillProfile = computeSkillProficiency(attempts);
  const hasAttempts = attempts.length > 0;

  const results: CareerMatchResult[] = CAREERS.map((career) => {
    const stat = careerStats[career.id];
    const subjectMatchCount = career.primarySubjects.filter((s) =>
      favoriteSubjects.includes(s)
    ).length;
    const subjectScore = (subjectMatchCount / Math.max(1, career.primarySubjects.length)) * 100;

    let skillTransferScore = 0;
    for (const pillar of ALL_SKILL_PILLARS) {
      skillTransferScore += (skillProfile[pillar] || 0) * career.skillWeights[pillar];
    }

    const directProficiency = stat ? stat.bestScore * 0.6 + stat.averageScore * 0.4 : skillTransferScore;
    const interestPercent = stat ? (stat.averageInterest / 5) * 100 : subjectScore;

    const alignmentScore = hasAttempts
      ? Math.round(
          directProficiency * 0.55 + interestPercent * 0.3 + subjectScore * 0.15
        )
      : Math.round(subjectScore * 0.85 + 15);

    let reason = '';
    if (stat) {
      reason = `Based on ${stat.attemptsCount} simulation${stat.attemptsCount > 1 ? 's' : ''} (best ${stat.bestScore}%, interest ${stat.averageInterest}/5) and ${career.primarySubjects.join(' + ')}.`;
    } else if (subjectMatchCount > 0) {
      const matchedNames = career.primarySubjects.filter((s) => favoriteSubjects.includes(s));
      reason = `Matches your favorite school subject${matchedNames.length > 1 ? 's' : ''}: ${matchedNames.join(' & ')}.`;
    } else if (hasAttempts) {
      reason = `Transferable skills from your completed labs align ${Math.round(skillTransferScore)}% with this role.`;
    } else {
      reason = `Uses ${career.primarySubjects.join(' and ')} — complete a simulation to measure hands-on fit.`;
    }

    return {
      career,
      alignmentScore: Math.max(0, Math.min(100, alignmentScore)),
      proficiencyComponent: Math.round(directProficiency),
      interestComponent: Math.round(interestPercent),
      subjectMatchCount,
      reason,
      attempted: Boolean(stat),
    };
  });

  return results.sort((a, b) => {
    if (b.alignmentScore !== a.alignmentScore) return b.alignmentScore - a.alignmentScore;
    return Number(b.attempted) - Number(a.attempted);
  });
}
