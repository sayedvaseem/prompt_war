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

export type OpportunityType = 'internship' | 'job' | 'hackathon';

export interface OpportunityBase {
  id: string;
  title: string;
  organization: string;
  type: OpportunityType;
  link: string;
  deadline: string | null;
  eligibility: string;
  skills: string[];
}

export interface RankedOpportunity extends OpportunityBase {
  match_score: number;
  reason: string;
  missing_skills: string[];
  source: 'google-search' | 'fallback';
}

export type TrackerColumn = 'Saved' | 'Applied' | 'Interview' | 'Offer' | 'Rejected';

export interface TrackedOpportunity {
  id: string;
  opportunity: RankedOpportunity;
  column: TrackerColumn;
  note: string;
  reminderDate: string;
  trackedAt: string;
}

export type WeeklyActionCategory = 'learn' | 'build' | 'apply' | 'network';

export interface WeeklyActionItem {
  id: string;
  title: string;
  category: WeeklyActionCategory;
  minutes: number;
}

export interface WeeklyPlanDay {
  day: number;
  label: string;
  actions: WeeklyActionItem[];
}

export type ProposedActionType =
  | 'add_task'
  | 'track_opportunity'
  | 'change_status'
  | 'generate_weekly_plan';

export interface ProposedAction {
  id: string;
  type: ProposedActionType;
  title: string;
  description: string;
  status: 'pending' | 'accepted' | 'dismissed';
  taskTitle?: string;
  taskCategory?: WeeklyActionCategory;
  taskMinutes?: number;
  taskDay?: number;
  opportunityId?: string;
  opportunityTitle?: string;
  organization?: string;
  opportunityType?: OpportunityType;
  opportunityLink?: string;
  targetColumn?: TrackerColumn;
}

export interface AgentChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  proposedActions?: ProposedAction[];
}

export interface AgentMemoryFact {
  id: string;
  label: string;
  value: string;
  key?: 'target-role' | 'top-gaps' | 'hours-per-week' | 'applications' | 'custom';
}

export interface CareerOSPersistedState {
  profile: StudentProfile | null;
  analysis: SkillGapAnalysis | null;
  completedDays: number[];
  opportunities: RankedOpportunity[];
  opportunitiesSource: 'google-search' | 'fallback' | null;
  trackedOpportunities: TrackedOpportunity[];
  chatMessages: AgentChatMessage[];
  weeklyPlan: WeeklyPlanDay[];
  completedWeeklyActionIds: string[];
  memoryFacts: AgentMemoryFact[] | null;
  updatedAt: string | null;
}
