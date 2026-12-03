import type {
  CareerOSPersistedState,
  CompanyType,
  PlanDayItem,
  SkillGapAnalysis,
  StudentProfile,
  StudentProject,
} from '../types/career';

export const STORAGE_KEY = 'careeros_state_v1';

export const GRADUATION_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export const COMPANY_TYPE_LABELS: Record<CompanyType, string> = {
  product: 'Product Company',
  startup: 'Startup',
  service: 'Service / Consulting',
  any: 'Any Company Type',
};

export function createDemoProfile(): StudentProfile {
  return {
    name: 'Aarav Sharma',
    degreeBranch: 'B.Tech Computer Science & Engineering',
    graduationMonth: 'May',
    graduationYear: 2027,
    targetRole: 'SDE-1',
    targetCompanyType: 'product',
    currentSkills: ['C++', 'JavaScript', 'React', 'Node.js', 'SQL', 'Git'],
    projects: [
      {
        id: 'proj-1',
        title: 'CampusQueue',
        description:
          'Real-time placement interview slot scheduler built with React, Node.js, and PostgreSQL for 400+ students.',
      },
      {
        id: 'proj-2',
        title: 'SnapLink',
        description:
          'URL shortener with custom aliases and basic click analytics using Express and MongoDB.',
      },
    ],
    hoursPerWeek: 18,
  };
}

export function createEmptyProfile(): StudentProfile {
  return {
    name: '',
    degreeBranch: '',
    graduationMonth: 'May',
    graduationYear: 2027,
    targetRole: '',
    targetCompanyType: 'product',
    currentSkills: [],
    projects: [{ id: 'proj-initial', title: '', description: '' }],
    hoursPerWeek: 15,
  };
}

export interface ProfileValidationErrors {
  name?: string;
  degreeBranch?: string;
  targetRole?: string;
  currentSkills?: string;
  projects?: string;
  hoursPerWeek?: string;
}

export function validateProfile(profile: StudentProfile): ProfileValidationErrors {
  const errors: ProfileValidationErrors = {};

  if (!profile.name.trim()) {
    errors.name = 'Enter your full name.';
  }
  if (!profile.degreeBranch.trim()) {
    errors.degreeBranch = 'Enter your degree and branch (e.g., B.Tech CSE).';
  }
  if (!profile.targetRole.trim()) {
    errors.targetRole = 'Enter the target role you are preparing for.';
  }
  if (profile.currentSkills.length === 0) {
    errors.currentSkills = 'Add at least one current skill.';
  }

  const validProjects = profile.projects.filter(
    (p) => p.title.trim().length > 0 && p.description.trim().length > 0
  );
  if (validProjects.length === 0) {
    errors.projects = 'Add at least one project with a title and one-line description.';
  }

  if (!Number.isFinite(profile.hoursPerWeek) || profile.hoursPerWeek < 1 || profile.hoursPerWeek > 80) {
    errors.hoursPerWeek = 'Enter weekly study hours between 1 and 80.';
  }

  return errors;
}

export function normalizeProfile(profile: StudentProfile): StudentProfile {
  const cleanedProjects: StudentProject[] = profile.projects
    .map((p, index) => ({
      id: p.id || `proj-${index + 1}`,
      title: p.title.trim(),
      description: p.description.trim(),
    }))
    .filter((p) => p.title.length > 0 && p.description.length > 0);

  const uniqueSkills: string[] = [];
  const seen = new Set<string>();
  for (const rawSkill of profile.currentSkills) {
    const trimmed = rawSkill.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      uniqueSkills.push(trimmed);
    }
  }

  return {
    name: profile.name.trim(),
    degreeBranch: profile.degreeBranch.trim(),
    graduationMonth: profile.graduationMonth,
    graduationYear: Number(profile.graduationYear) || 2027,
    targetRole: profile.targetRole.trim(),
    targetCompanyType: profile.targetCompanyType,
    currentSkills: uniqueSkills,
    projects: cleanedProjects,
    hoursPerWeek: Math.min(80, Math.max(1, Math.round(Number(profile.hoursPerWeek) || 15))),
  };
}

export function addSkillChip(existing: string[], candidate: string): string[] {
  const trimmed = candidate.trim();
  if (!trimmed) return existing;
  const exists = existing.some((item) => item.toLowerCase() === trimmed.toLowerCase());
  if (exists) return existing;
  return [...existing, trimmed];
}

export function removeSkillChip(existing: string[], target: string): string[] {
  return existing.filter((item) => item !== target);
}

export interface PlanProgressSummary {
  completedCount: number;
  totalCount: number;
  percentage: number;
  completedMinutes: number;
  totalMinutes: number;
  remainingMinutes: number;
}

export function calculatePlanProgress(
  plan: PlanDayItem[],
  completedDays: number[]
): PlanProgressSummary {
  const totalCount = plan.length;
  if (totalCount === 0) {
    return {
      completedCount: 0,
      totalCount: 0,
      percentage: 0,
      completedMinutes: 0,
      totalMinutes: 0,
      remainingMinutes: 0,
    };
  }

  const completedSet = new Set(completedDays);
  let completedCount = 0;
  let completedMinutes = 0;
  let totalMinutes = 0;

  for (const item of plan) {
    const mins = Math.max(0, Number(item.duration_minutes) || 0);
    totalMinutes += mins;
    if (completedSet.has(item.day)) {
      completedCount += 1;
      completedMinutes += mins;
    }
  }

  const percentage = Math.round((completedCount / totalCount) * 100);
  return {
    completedCount,
    totalCount,
    percentage,
    completedMinutes,
    totalMinutes,
    remainingMinutes: Math.max(0, totalMinutes - completedMinutes),
  };
}

export function togglePlanDay(completedDays: number[], day: number): number[] {
  const set = new Set(completedDays);
  if (set.has(day)) {
    set.delete(day);
  } else {
    set.add(day);
  }
  return Array.from(set).sort((a, b) => a - b);
}

export interface NextBestAction {
  kind: 'generate-analysis' | 'plan-task' | 'all-complete';
  title: string;
  subtitle: string;
  dayItem?: PlanDayItem;
}

export function deriveNextBestAction(
  profile: StudentProfile | null,
  analysis: SkillGapAnalysis | null,
  completedDays: number[]
): NextBestAction {
  if (!analysis || analysis.plan.length === 0) {
    const roleLabel = profile?.targetRole ? profile.targetRole : 'your target role';
    return {
      kind: 'generate-analysis',
      title: `Run your ${roleLabel} skill gap diagnostic`,
      subtitle:
        'Benchmark your current skills and projects to get a tailored 14-day preparation plan.',
    };
  }

  const completedSet = new Set(completedDays);
  const sortedPlan = [...analysis.plan].sort((a, b) => a.day - b.day);
  const nextTask = sortedPlan.find((item) => !completedSet.has(item.day));

  if (!nextTask) {
    return {
      kind: 'all-complete',
      title: '14-day sprint complete',
      subtitle:
        'You finished every task in your current roadmap. Regenerate your analysis to assess your updated readiness.',
    };
  }

  return {
    kind: 'plan-task',
    title: `Day ${nextTask.day}: ${nextTask.task}`,
    subtitle: `${nextTask.duration_minutes} min · Focuses on ${nextTask.related_gap}`,
    dayItem: nextTask,
  };
}

export function getReadinessTier(score: number): {
  label: string;
  tone: 'high' | 'medium' | 'low';
} {
  if (score >= 75) {
    return { label: 'Interview Ready', tone: 'high' };
  }
  if (score >= 50) {
    return { label: 'Building Momentum', tone: 'medium' };
  }
  return { label: 'Foundation Stage', tone: 'low' };
}

export function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hrs = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem === 0 ? `${hrs}h` : `${hrs}h ${rem}m`;
}

export function parsePersistedState(raw: string | null): CareerOSPersistedState {
  const fallback: CareerOSPersistedState = {
    profile: null,
    analysis: null,
    completedDays: [],
    updatedAt: null,
  };

  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw) as Partial<CareerOSPersistedState>;
    if (!parsed || typeof parsed !== 'object') return fallback;

    const profile =
      parsed.profile && typeof parsed.profile === 'object' && typeof parsed.profile.name === 'string'
        ? parsed.profile
        : null;

    const analysis =
      parsed.analysis &&
      typeof parsed.analysis === 'object' &&
      typeof parsed.analysis.readiness_score === 'number' &&
      Array.isArray(parsed.analysis.gaps) &&
      Array.isArray(parsed.analysis.plan)
        ? parsed.analysis
        : null;

    const completedDays = Array.isArray(parsed.completedDays)
      ? parsed.completedDays.filter((d): d is number => typeof d === 'number' && Number.isInteger(d))
      : [];

    const updatedAt = typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null;

    return { profile, analysis, completedDays, updatedAt };
  } catch {
    return fallback;
  }
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
