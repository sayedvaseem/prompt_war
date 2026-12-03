export type CompanyType = 'startup' | 'product' | 'service' | 'any';

export type TabId = 'dashboard' | 'skill-gap' | 'opportunities' | 'career-agent';

export interface StudentProject {
  id: string;
  title: string;
  description: string;
}

export interface StudentProfile {
  name: string;
  degreeBranch: string;
  graduationMonth: string;
  graduationYear: number;
  targetRole: string;
  targetCompanyType: CompanyType;
  currentSkills: string[];
  projects: StudentProject[];
  hoursPerWeek: number;
}

export type GapImportance = 'high' | 'medium' | 'low';
export type ResourceType = 'course' | 'docs' | 'practice' | 'video';

export interface LearningResource {
  title: string;
  type: ResourceType;
}

export interface SkillGapItem {
  skill: string;
  importance: GapImportance;
  why_it_matters_for_this_role: string;
  resources: LearningResource[];
}

export interface PlanDayItem {
  day: number;
  task: string;
  duration_minutes: number;
  related_gap: string;
}

export interface SkillGapAnalysis {
  readiness_score: number;
  readiness_reason: string;
  strengths: string[];
  gaps: SkillGapItem[];
  plan: PlanDayItem[];
}

export interface CareerOSPersistedState {
  profile: StudentProfile | null;
  analysis: SkillGapAnalysis | null;
  completedDays: number[];
  updatedAt: string | null;
}
