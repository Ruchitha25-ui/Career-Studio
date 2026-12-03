export type SchoolSubject =
  | 'Physics'
  | 'Mathematics'
  | 'Chemistry'
  | 'Biology'
  | 'Computer Science';

export type SkillPillar =
  | 'analytical'
  | 'spatial'
  | 'systems'
  | 'lifescience'
  | 'optimization';

export type CareerId =
  | 'doctor'
  | 'architect'
  | 'software-engineer'
  | 'mechanical-engineer'
  | 'electrician'
  | 'chip-designer'
  | 'aerospace-engineer'
  | 'biotech-researcher';

export interface SubjectConnection {
  subject: SchoolSubject;
  gradeTag: string;
  topic: string;
  howUsedOnJob: string;
  formulaOrConcept: string;
}

export interface CareerDefinition {
  id: CareerId;
  title: string;
  roleSubtitle: string;
  category: string;
  summary: string;
  simulationTitle: string;
  simulationGoal: string;
  quickSteps: [string, string, string];
  imageUrl: string;
  skillWeights: Record<SkillPillar, number>;
  primarySubjects: SchoolSubject[];
  subjectConnections: SubjectConnection[];
  outlookNote: string;
  dailyTasks: string[];
}

export interface StudentProfile {
  id: string;
  username: string;
  email: string;
  displayName: string;
  gradeLevel: string;
  favoriteSubjects: SchoolSubject[];
  createdAt: string;
  updatedAt: string;
}

export interface SimulationAttempt {
  id: string;
  userId?: string;
  careerId: CareerId;
  level: number;
  proficiencyScore: number;
  interestRating: number;
  durationSeconds: number;
  subjectsPracticed: SchoolSubject[];
  summaryNote: string;
  completedAt: string;
}

export interface CareerStat {
  careerId: CareerId;
  attemptsCount: number;
  bestScore: number;
  latestScore: number;
  averageScore: number;
  averageInterest: number;
  unlockedLevel: number;
  updatedAt: string;
}

export interface SimulationCompletionPayload {
  careerId: CareerId;
  level: number;
  proficiencyScore: number;
  durationSeconds: number;
  subjectsPracticed: SchoolSubject[];
  summaryNote: string;
}

export interface CareerMatchResult {
  career: CareerDefinition;
  alignmentScore: number;
  proficiencyComponent: number;
  interestComponent: number;
  subjectMatchCount: number;
  reason: string;
  attempted: boolean;
}
