import type {
  AgentChatMessage,
  AgentMemoryFact,
  CareerOSPersistedState,
  CompanyType,
  OpportunityType,
  PlanDayItem,
  ProposedAction,
  RankedOpportunity,
  SkillGapAnalysis,
  StudentProfile,
  StudentProject,
  TrackedOpportunity,
  TrackerColumn,
  WeeklyActionCategory,
  WeeklyPlanDay,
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

export function haveProfileDiagnosticInputsChanged(
  prev: StudentProfile | null,
  next: StudentProfile
): boolean {
  if (!prev) return true;
  const a = normalizeProfile(prev);
  const b = normalizeProfile(next);

  if (
    a.degreeBranch !== b.degreeBranch ||
    a.graduationMonth !== b.graduationMonth ||
    a.graduationYear !== b.graduationYear ||
    a.targetRole !== b.targetRole ||
    a.targetCompanyType !== b.targetCompanyType ||
    a.hoursPerWeek !== b.hoursPerWeek
  ) {
    return true;
  }

  if (a.currentSkills.length !== b.currentSkills.length) {
    return true;
  }
  const prevSkills = a.currentSkills.map((s) => s.toLowerCase()).sort();
  const nextSkills = b.currentSkills.map((s) => s.toLowerCase()).sort();
  for (let i = 0; i < prevSkills.length; i++) {
    if (prevSkills[i] !== nextSkills[i]) return true;
  }

  if (a.projects.length !== b.projects.length) {
    return true;
  }
  for (let i = 0; i < a.projects.length; i++) {
    if (
      a.projects[i].title !== b.projects[i].title ||
      a.projects[i].description !== b.projects[i].description
    ) {
      return true;
    }
  }

  return false;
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

  const cleanTask = nextTask.task.replace(/^day\s*\d+\s*[:.\-–—]\s*/i, '').trim() || nextTask.task;

  return {
    kind: 'plan-task',
    title: `Day ${nextTask.day}: ${cleanTask}`,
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

export const TRACKER_COLUMNS: readonly TrackerColumn[] = [
  'Saved',
  'Applied',
  'Interview',
  'Offer',
  'Rejected',
] as const;

export const OPPORTUNITY_TYPE_LABELS: Record<OpportunityType, string> = {
  internship: 'Internship',
  job: 'Job',
  hackathon: 'Hackathon',
};

export interface DeadlineStatus {
  label: string;
  daysRemaining: number | null;
  isDueSoon: boolean;
  isPast: boolean;
}

export function getDeadlineStatus(
  deadline: string | null | undefined,
  referenceDate: Date = new Date()
): DeadlineStatus {
  if (!deadline || !deadline.trim()) {
    return {
      label: 'Check official page',
      daysRemaining: null,
      isDueSoon: false,
      isPast: false,
    };
  }

  const parsed = Date.parse(deadline.trim());
  if (Number.isNaN(parsed)) {
    return {
      label: 'Check official page',
      daysRemaining: null,
      isDueSoon: false,
      isPast: false,
    };
  }

  const targetDate = new Date(parsed);
  const utcTarget = Date.UTC(
    targetDate.getUTCFullYear(),
    targetDate.getUTCMonth(),
    targetDate.getUTCDate()
  );
  const utcToday = Date.UTC(
    referenceDate.getUTCFullYear(),
    referenceDate.getUTCMonth(),
    referenceDate.getUTCDate()
  );

  const daysRemaining = Math.round((utcTarget - utcToday) / (1000 * 60 * 60 * 24));

  if (daysRemaining < 0) {
    return {
      label: 'Deadline passed',
      daysRemaining,
      isDueSoon: false,
      isPast: true,
    };
  }

  if (daysRemaining === 0) {
    return {
      label: 'Due today',
      daysRemaining: 0,
      isDueSoon: true,
      isPast: false,
    };
  }

  if (daysRemaining === 1) {
    return {
      label: '1 day left',
      daysRemaining: 1,
      isDueSoon: true,
      isPast: false,
    };
  }

  return {
    label: `${daysRemaining} days left`,
    daysRemaining,
    isDueSoon: daysRemaining <= 7,
    isPast: false,
  };
}

export function getVerifiedOpportunityDeadline(
  opportunity: Pick<RankedOpportunity, 'deadline' | 'source'>
): string | null {
  return opportunity.source === 'google-search' ? opportunity.deadline : null;
}

export function getOpportunityDeadlineStatus(
  opportunity: Pick<RankedOpportunity, 'deadline' | 'source'>,
  referenceDate: Date = new Date()
): DeadlineStatus {
  return getDeadlineStatus(getVerifiedOpportunityDeadline(opportunity), referenceDate);
}

export function filterOpportunitiesByType(
  items: RankedOpportunity[],
  filter: 'all' | OpportunityType
): RankedOpportunity[] {
  if (filter === 'all') return items;
  return items.filter((item) => item.type === filter);
}

export function trackOpportunity(
  existing: TrackedOpportunity[],
  opportunity: RankedOpportunity,
  nowIso: string = new Date().toISOString()
): TrackedOpportunity[] {
  if (existing.some((item) => item.id === opportunity.id)) {
    return existing;
  }
  return [
    {
      id: opportunity.id,
      opportunity,
      column: 'Saved',
      note: '',
      reminderDate: '',
      trackedAt: nowIso,
    },
    ...existing,
  ];
}

export function moveTrackedOpportunity(
  existing: TrackedOpportunity[],
  id: string,
  column: TrackerColumn
): TrackedOpportunity[] {
  return existing.map((item) => (item.id === id ? { ...item, column } : item));
}

export function updateTrackedNote(
  existing: TrackedOpportunity[],
  id: string,
  note: string
): TrackedOpportunity[] {
  return existing.map((item) => (item.id === id ? { ...item, note } : item));
}

export function updateTrackedReminder(
  existing: TrackedOpportunity[],
  id: string,
  reminderDate: string
): TrackedOpportunity[] {
  return existing.map((item) => (item.id === id ? { ...item, reminderDate } : item));
}

export function removeTrackedOpportunity(
  existing: TrackedOpportunity[],
  id: string
): TrackedOpportunity[] {
  return existing.filter((item) => item.id !== id);
}

export interface TrackerSummary {
  totalTracked: number;
  activeCount: number;
  countsByColumn: Record<TrackerColumn, number>;
  dueSoonItems: Array<{
    tracked: TrackedOpportunity;
    deadlineStatus: DeadlineStatus;
    reminderStatus: DeadlineStatus;
  }>;
}

export function summarizeTracker(
  tracked: TrackedOpportunity[],
  referenceDate: Date = new Date()
): TrackerSummary {
  const countsByColumn: Record<TrackerColumn, number> = {
    Saved: 0,
    Applied: 0,
    Interview: 0,
    Offer: 0,
    Rejected: 0,
  };

  const dueSoonItems: TrackerSummary['dueSoonItems'] = [];

  for (const item of tracked) {
    if (item.column in countsByColumn) {
      countsByColumn[item.column] += 1;
    }

    if (item.column !== 'Rejected') {
      const deadlineStatus = getOpportunityDeadlineStatus(item.opportunity, referenceDate);
      const reminderStatus = getDeadlineStatus(item.reminderDate || null, referenceDate);
      if (deadlineStatus.isDueSoon || reminderStatus.isDueSoon) {
        dueSoonItems.push({ tracked: item, deadlineStatus, reminderStatus });
      }
    }
  }

  return {
    totalTracked: tracked.length,
    activeCount: tracked.length - countsByColumn.Rejected,
    countsByColumn,
    dueSoonItems,
  };
}

export const WEEKLY_CATEGORY_LABELS: Record<WeeklyActionCategory, string> = {
  learn: 'Learn',
  build: 'Build',
  apply: 'Apply',
  network: 'Network',
};

export function buildInitialMemoryFacts(
  profile: StudentProfile | null,
  analysis: SkillGapAnalysis | null,
  trackedOpportunities: TrackedOpportunity[]
): AgentMemoryFact[] {
  if (!profile) return [];

  const facts: AgentMemoryFact[] = [
    {
      id: 'mem-target-role',
      key: 'target-role',
      label: 'Target role',
      value: `${profile.targetRole} (${COMPANY_TYPE_LABELS[profile.targetCompanyType]})`,
    },
    {
      id: 'mem-hours-per-week',
      key: 'hours-per-week',
      label: 'Hours per week',
      value: `${profile.hoursPerWeek} hrs/week`,
    },
  ];

  const topGaps = (analysis?.gaps ?? [])
    .slice(0, 3)
    .map((g) => g.skill)
    .filter(Boolean);
  facts.push({
    id: 'mem-top-gaps',
    key: 'top-gaps',
    label: 'Top gaps',
    value:
      topGaps.length > 0
        ? topGaps.join(', ')
        : 'Not analyzed yet — run Skill Gap to populate',
  });

  const activeApps = trackedOpportunities.filter((t) => t.column !== 'Rejected');
  const appValue =
    activeApps.length > 0
      ? activeApps
          .slice(0, 4)
          .map((t) => `${t.opportunity.organization} (${t.column})`)
          .join(', ')
      : 'None tracked yet';

  facts.push({
    id: 'mem-applications',
    key: 'applications',
    label: 'Applications in progress',
    value: appValue,
  });

  return facts;
}

export function updateMemoryFact(
  facts: AgentMemoryFact[],
  id: string,
  value: string
): AgentMemoryFact[] {
  const trimmed = value.trim();
  if (!trimmed) return facts;
  return facts.map((fact) => (fact.id === id ? { ...fact, value: trimmed } : fact));
}

export function deleteMemoryFact(facts: AgentMemoryFact[], id: string): AgentMemoryFact[] {
  return facts.filter((fact) => fact.id !== id);
}

export function addMemoryFact(
  facts: AgentMemoryFact[],
  label: string,
  value: string
): AgentMemoryFact[] {
  const cleanLabel = label.trim();
  const cleanValue = value.trim();
  if (!cleanLabel || !cleanValue) return facts;
  return [
    ...facts,
    {
      id: `mem-custom-${Date.now()}-${facts.length + 1}`,
      key: 'custom',
      label: cleanLabel,
      value: cleanValue,
    },
  ];
}

export function toggleWeeklyAction(completedIds: string[], actionId: string): string[] {
  const set = new Set(completedIds);
  if (set.has(actionId)) {
    set.delete(actionId);
  } else {
    set.add(actionId);
  }
  return Array.from(set);
}

export interface WeeklyProgressSummary {
  completedCount: number;
  totalCount: number;
  percentage: number;
  completedMinutes: number;
  totalMinutes: number;
}

export function calculateWeeklyProgress(
  weeklyPlan: WeeklyPlanDay[],
  completedIds: string[]
): WeeklyProgressSummary {
  const completedSet = new Set(completedIds);
  let totalCount = 0;
  let completedCount = 0;
  let totalMinutes = 0;
  let completedMinutes = 0;

  for (const day of weeklyPlan) {
    for (const action of day.actions) {
      const mins = Math.max(0, Number(action.minutes) || 0);
      totalCount += 1;
      totalMinutes += mins;
      if (completedSet.has(action.id)) {
        completedCount += 1;
        completedMinutes += mins;
      }
    }
  }

  return {
    completedCount,
    totalCount,
    percentage: totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0,
    completedMinutes,
    totalMinutes,
  };
}

export function addTaskToWeeklyPlan(
  weeklyPlan: WeeklyPlanDay[],
  title: string,
  category: WeeklyActionCategory = 'learn',
  minutes: number = 45,
  targetDay: number = 1
): WeeklyPlanDay[] {
  const cleanTitle = title.trim();
  if (!cleanTitle) return weeklyPlan;
  const clampedDay = Math.max(1, Math.min(7, Math.round(Number(targetDay) || 1)));
  const clampedMinutes = Math.max(15, Math.min(240, Math.round(Number(minutes) || 45)));

  const baseDays: WeeklyPlanDay[] =
    weeklyPlan.length === 7
      ? weeklyPlan.map((d) => ({ ...d, actions: [...d.actions] }))
      : Array.from({ length: 7 }, (_, idx) => {
          const existing = weeklyPlan.find((d) => d.day === idx + 1);
          return existing
            ? { ...existing, actions: [...existing.actions] }
            : { day: idx + 1, label: `Day ${idx + 1}`, actions: [] };
        });

  const newAction = {
    id: `wk-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: cleanTitle,
    category,
    minutes: clampedMinutes,
  };

  return baseDays.map((d) =>
    d.day === clampedDay ? { ...d, actions: [...d.actions, newAction] } : d
  );
}

export function removeWeeklyAction(
  weeklyPlan: WeeklyPlanDay[],
  completedIds: string[],
  actionId: string
): { weeklyPlan: WeeklyPlanDay[]; completedWeeklyActionIds: string[] } {
  return {
    weeklyPlan: weeklyPlan.map((d) => ({
      ...d,
      actions: d.actions.filter((a) => a.id !== actionId),
    })),
    completedWeeklyActionIds: completedIds.filter((id) => id !== actionId),
  };
}

export function moveWeeklyAction(
  weeklyPlan: WeeklyPlanDay[],
  actionId: string,
  targetDay: number
): WeeklyPlanDay[] {
  const clampedDay = Math.max(1, Math.min(7, Math.round(Number(targetDay) || 1)));
  let movingAction: WeeklyPlanDay['actions'][number] | null = null;

  const stripped = weeklyPlan.map((d) => {
    const found = d.actions.find((a) => a.id === actionId);
    if (found) movingAction = found;
    return {
      ...d,
      actions: d.actions.filter((a) => a.id !== actionId),
    };
  });

  if (!movingAction) return weeklyPlan;
  const actionToInsert = movingAction;

  return stripped.map((d) =>
    d.day === clampedDay ? { ...d, actions: [...d.actions, actionToInsert] } : d
  );
}

export function mergeEmptyWeeklyDays(
  existingPlan: WeeklyPlanDay[],
  generatedPlan: WeeklyPlanDay[]
): WeeklyPlanDay[] {
  if (existingPlan.length === 0) return generatedPlan;
  return Array.from({ length: 7 }, (_, idx) => {
    const dayNum = idx + 1;
    const currentDay = existingPlan.find((d) => d.day === dayNum);
    const genDay = generatedPlan.find((d) => d.day === dayNum);

    if (currentDay && currentDay.actions.length > 0) {
      return currentDay;
    }
    if (genDay && genDay.actions.length > 0) {
      return genDay;
    }
    return currentDay ?? { day: dayNum, label: `Day ${dayNum}`, actions: [] };
  });
}

export function updateProposedActionStatus(
  messages: AgentChatMessage[],
  messageId: string,
  actionId: string,
  status: 'accepted' | 'dismissed'
): AgentChatMessage[] {
  return messages.map((msg) => {
    if (msg.id !== messageId || !msg.proposedActions) return msg;
    return {
      ...msg,
      proposedActions: msg.proposedActions.map((act) =>
        act.id === actionId ? { ...act, status } : act
      ),
    };
  });
}

export function applyProposedActionEffects(params: {
  action: ProposedAction;
  weeklyPlan: WeeklyPlanDay[];
  trackedOpportunities: TrackedOpportunity[];
  opportunities: RankedOpportunity[];
}): {
  weeklyPlan: WeeklyPlanDay[];
  trackedOpportunities: TrackedOpportunity[];
} {
  const { action, weeklyPlan, trackedOpportunities, opportunities } = params;

  if (action.type === 'add_task') {
    const updatedPlan = addTaskToWeeklyPlan(
      weeklyPlan,
      action.taskTitle || action.title,
      action.taskCategory || 'learn',
      action.taskMinutes || 45,
      action.taskDay || 1
    );
    return {
      weeklyPlan: updatedPlan,
      trackedOpportunities,
    };
  }

  if (action.type === 'track_opportunity') {
    const matched =
      (action.opportunityId
        ? opportunities.find((o) => o.id === action.opportunityId)
        : undefined) ??
      (action.opportunityTitle
        ? opportunities.find(
            (o) =>
              o.title.toLowerCase() === action.opportunityTitle!.toLowerCase() ||
              (action.organization &&
                o.organization.toLowerCase() === action.organization.toLowerCase() &&
                o.title.toLowerCase().includes(action.opportunityTitle!.toLowerCase()))
          )
        : undefined);

    const candidate: RankedOpportunity = matched ?? {
      id:
        action.opportunityId ||
        `agent-opp-${(action.organization || 'org').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`,
      title: action.opportunityTitle || action.title,
      organization: action.organization || 'Target Company',
      type: action.opportunityType || 'job',
      link: action.opportunityLink || 'https://unstop.com/',
      deadline: null,
      eligibility: 'Final-year engineering students in India',
      skills: [],
      match_score: 75,
      reason: action.description,
      missing_skills: [],
      source: 'fallback',
    };

    return {
      weeklyPlan,
      trackedOpportunities: trackOpportunity(trackedOpportunities, candidate),
    };
  }

  if (action.type === 'change_status') {
    const targetCol = action.targetColumn;
    if (!targetCol || !TRACKER_COLUMNS.includes(targetCol)) {
      return { weeklyPlan, trackedOpportunities };
    }

    const targetItem =
      (action.opportunityId
        ? trackedOpportunities.find((t) => t.id === action.opportunityId)
        : undefined) ??
      trackedOpportunities.find(
        (t) =>
          (action.opportunityTitle &&
            t.opportunity.title.toLowerCase().includes(action.opportunityTitle.toLowerCase())) ||
          (action.organization &&
            t.opportunity.organization.toLowerCase().includes(action.organization.toLowerCase()))
      );

    if (!targetItem) {
      return { weeklyPlan, trackedOpportunities };
    }

    return {
      weeklyPlan,
      trackedOpportunities: moveTrackedOpportunity(trackedOpportunities, targetItem.id, targetCol),
    };
  }

  return { weeklyPlan, trackedOpportunities };
}

export function parsePersistedState(raw: string | null): CareerOSPersistedState {
  const fallback: CareerOSPersistedState = {
    profile: null,
    analysis: null,
    completedDays: [],
    opportunities: [],
    opportunitiesSource: null,
    trackedOpportunities: [],
    chatMessages: [],
    weeklyPlan: [],
    completedWeeklyActionIds: [],
    memoryFacts: null,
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

    const opportunities = Array.isArray(parsed.opportunities)
      ? parsed.opportunities.filter(
          (o): o is RankedOpportunity =>
            Boolean(o) &&
            typeof o === 'object' &&
            typeof o.id === 'string' &&
            typeof o.title === 'string' &&
            typeof o.match_score === 'number'
        )
      : [];

    const opportunitiesSource =
      parsed.opportunitiesSource === 'google-search' || parsed.opportunitiesSource === 'fallback'
        ? parsed.opportunitiesSource
        : null;

    const trackedOpportunities = Array.isArray(parsed.trackedOpportunities)
      ? parsed.trackedOpportunities.filter(
          (t): t is TrackedOpportunity =>
            Boolean(t) &&
            typeof t === 'object' &&
            typeof t.id === 'string' &&
            Boolean(t.opportunity) &&
            TRACKER_COLUMNS.includes(t.column)
        )
      : [];

    const chatMessages = Array.isArray(parsed.chatMessages)
      ? parsed.chatMessages.filter(
          (m): m is AgentChatMessage =>
            Boolean(m) &&
            typeof m === 'object' &&
            typeof m.id === 'string' &&
            (m.role === 'user' || m.role === 'assistant') &&
            typeof m.content === 'string'
        )
      : [];

    const weeklyPlan = Array.isArray(parsed.weeklyPlan)
      ? parsed.weeklyPlan.filter(
          (d): d is WeeklyPlanDay =>
            Boolean(d) &&
            typeof d === 'object' &&
            typeof d.day === 'number' &&
            Array.isArray(d.actions)
        )
      : [];

    const completedWeeklyActionIds = Array.isArray(parsed.completedWeeklyActionIds)
      ? parsed.completedWeeklyActionIds.filter((id): id is string => typeof id === 'string')
      : [];

    const memoryFacts = Array.isArray(parsed.memoryFacts)
      ? parsed.memoryFacts.filter(
          (f): f is AgentMemoryFact =>
            Boolean(f) &&
            typeof f === 'object' &&
            typeof f.id === 'string' &&
            typeof f.label === 'string' &&
            typeof f.value === 'string'
        )
      : null;

    const updatedAt = typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null;

    return {
      profile,
      analysis,
      completedDays,
      opportunities,
      opportunitiesSource,
      trackedOpportunities,
      chatMessages,
      weeklyPlan,
      completedWeeklyActionIds,
      memoryFacts,
      updatedAt,
    };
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
