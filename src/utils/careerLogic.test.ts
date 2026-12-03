import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addMemoryFact,
  addSkillChip,
  addTaskToWeeklyPlan,
  applyProposedActionEffects,
  buildInitialMemoryFacts,
  calculatePlanProgress,
  calculateWeeklyProgress,
  createDemoProfile,
  createEmptyProfile,
  deleteMemoryFact,
  deriveNextBestAction,
  filterOpportunitiesByType,
  formatMinutes,
  getDeadlineStatus,
  getInitials,
  getOpportunityDeadlineStatus,
  getReadinessTier,
  haveProfileDiagnosticInputsChanged,
  mergeEmptyWeeklyDays,
  moveTrackedOpportunity,
  moveWeeklyAction,
  normalizeProfile,
  parsePersistedState,
  removeSkillChip,
  removeTrackedOpportunity,
  removeWeeklyAction,
  summarizeTracker,
  togglePlanDay,
  toggleWeeklyAction,
  trackOpportunity,
  updateMemoryFact,
  updateProposedActionStatus,
  updateTrackedNote,
  updateTrackedReminder,
  validateProfile,
} from './careerLogic';
import { getFallbackOpportunities } from '../data/fallbackOpportunities';
import type {
  AgentChatMessage,
  ProposedAction,
  RankedOpportunity,
  SkillGapAnalysis,
  WeeklyPlanDay,
} from '../types/career';

test('demo profile passes validation completely', () => {
  const demo = createDemoProfile();
  const errors = validateProfile(demo);
  assert.deepEqual(errors, {});
  assert.equal(demo.targetCompanyType, 'product');
  assert.ok(demo.currentSkills.length >= 4);
  assert.ok(demo.projects.length >= 2);
});

test('empty profile fails required field validations cleanly', () => {
  const empty = createEmptyProfile();
  const errors = validateProfile(empty);
  assert.ok(errors.name);
  assert.ok(errors.degreeBranch);
  assert.ok(errors.targetRole);
  assert.ok(errors.currentSkills);
  assert.ok(errors.projects);
});

test('addSkillChip prevents duplicates case-insensitively and trims whitespace', () => {
  const base = ['React', 'Node.js'];
  assert.deepEqual(addSkillChip(base, '  react '), ['React', 'Node.js']);
  assert.deepEqual(addSkillChip(base, '  TypeScript  '), ['React', 'Node.js', 'TypeScript']);
  assert.deepEqual(addSkillChip(base, '   '), ['React', 'Node.js']);
  assert.deepEqual(removeSkillChip(['React', 'Node.js'], 'React'), ['Node.js']);
});

test('normalizeProfile removes blank projects and deduplicates skills', () => {
  const profile = createEmptyProfile();
  profile.name = '  Priya Nair ';
  profile.degreeBranch = ' B.Tech IT ';
  profile.targetRole = ' SDE-1 ';
  profile.currentSkills = ['Java', 'java', ' Spring Boot '];
  profile.projects = [
    { id: '1', title: ' FinTrack ', description: ' Expense tracker ' },
    { id: '2', title: '   ', description: 'Incomplete' },
  ];
  profile.hoursPerWeek = 120;

  const normalized = normalizeProfile(profile);
  assert.equal(normalized.name, 'Priya Nair');
  assert.deepEqual(normalized.currentSkills, ['Java', 'Spring Boot']);
  assert.equal(normalized.projects.length, 1);
  assert.equal(normalized.hoursPerWeek, 80);
});

test('calculatePlanProgress computes counts, percentages, and minute totals', () => {
  const plan = [
    { day: 1, task: 'Revise Arrays & Hashing', duration_minutes: 60, related_gap: 'DSA' },
    { day: 2, task: 'Build Redis Cache Demo', duration_minutes: 90, related_gap: 'Caching' },
    { day: 3, task: 'Solve Graph BFS Problems', duration_minutes: 45, related_gap: 'DSA' },
    { day: 4, task: 'Write Unit Tests', duration_minutes: 45, related_gap: 'Testing' },
  ];

  const initial = calculatePlanProgress(plan, []);
  assert.equal(initial.completedCount, 0);
  assert.equal(initial.totalCount, 4);
  assert.equal(initial.percentage, 0);
  assert.equal(initial.totalMinutes, 240);
  assert.equal(initial.remainingMinutes, 240);

  const toggled = togglePlanDay([], 2);
  assert.deepEqual(toggled, [2]);
  const halfway = calculatePlanProgress(plan, [1, 2]);
  assert.equal(halfway.completedCount, 2);
  assert.equal(halfway.percentage, 50);
  assert.equal(halfway.completedMinutes, 150);
  assert.equal(halfway.remainingMinutes, 90);

  const unchecked = togglePlanDay(toggled, 2);
  assert.deepEqual(unchecked, []);
});

test('deriveNextBestAction handles empty, active, and completed states', () => {
  const demo = createDemoProfile();

  const noAnalysis = deriveNextBestAction(demo, null, []);
  assert.equal(noAnalysis.kind, 'generate-analysis');

  const analysis: SkillGapAnalysis = {
    readiness_score: 68,
    readiness_reason: 'Strong full-stack foundation with CampusQueue, needing system design depth.',
    strengths: ['React & Node.js', 'SQL schema design'],
    gaps: [],
    plan: [
      { day: 2, task: 'Design rate limiter', duration_minutes: 60, related_gap: 'System Design' },
      { day: 1, task: 'Solve 4 sliding window problems', duration_minutes: 75, related_gap: 'DSA' },
    ],
  };

  const firstAction = deriveNextBestAction(demo, analysis, []);
  assert.equal(firstAction.kind, 'plan-task');
  assert.equal(firstAction.dayItem?.day, 1);

  const secondAction = deriveNextBestAction(demo, analysis, [1]);
  assert.equal(secondAction.kind, 'plan-task');
  assert.equal(secondAction.dayItem?.day, 2);

  const doneAction = deriveNextBestAction(demo, analysis, [1, 2]);
  assert.equal(doneAction.kind, 'all-complete');
});

test('parsePersistedState gracefully handles corrupt JSON and valid payloads', () => {
  assert.deepEqual(parsePersistedState(null), {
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
  });

  assert.deepEqual(parsePersistedState('{not-valid-json'), {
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
  });

  const demo = createDemoProfile();
  const validPayload = JSON.stringify({
    profile: demo,
    analysis: null,
    completedDays: [1, 'bad', 3],
    updatedAt: '2026-12-02T10:00:00Z',
  });
  const parsed = parsePersistedState(validPayload);
  assert.equal(parsed.profile?.name, demo.name);
  assert.deepEqual(parsed.completedDays, [1, 3]);
  assert.deepEqual(parsed.opportunities, []);
  assert.deepEqual(parsed.trackedOpportunities, []);
  assert.deepEqual(parsed.chatMessages, []);
  assert.deepEqual(parsed.weeklyPlan, []);
  assert.equal(parsed.memoryFacts, null);
});

test('fallback opportunities list has 12-15 entries with valid structure', () => {
  const list = getFallbackOpportunities();
  assert.ok(list.length >= 12 && list.length <= 15);
  for (const item of list) {
    assert.ok(item.id);
    assert.ok(item.title);
    assert.ok(item.organization);
    assert.ok(['internship', 'job', 'hackathon'].includes(item.type));
    assert.ok(item.link.startsWith('https://'));
    assert.ok(Array.isArray(item.skills) && item.skills.length > 0);
  }
});

test('getDeadlineStatus computes due soon (<=7 days), unknown, and past states accurately', () => {
  const ref = new Date('2026-12-02T12:00:00Z');

  assert.deepEqual(getDeadlineStatus(null, ref), {
    label: 'Check official page',
    daysRemaining: null,
    isDueSoon: false,
    isPast: false,
  });

  const today = getDeadlineStatus('2026-12-02', ref);
  assert.equal(today.label, 'Due today');
  assert.equal(today.isDueSoon, true);

  const inFiveDays = getDeadlineStatus('2026-12-07', ref);
  assert.equal(inFiveDays.label, '5 days left');
  assert.equal(inFiveDays.isDueSoon, true);

  const inTenDays = getDeadlineStatus('2026-12-12', ref);
  assert.equal(inTenDays.label, '10 days left');
  assert.equal(inTenDays.isDueSoon, false);

  const passed = getDeadlineStatus('2026-11-28', ref);
  assert.equal(passed.label, 'Deadline passed');
  assert.equal(passed.isPast, true);
  assert.equal(passed.isDueSoon, false);

  const unverifiedFallback = getOpportunityDeadlineStatus(
    { deadline: '2026-12-07', source: 'fallback' },
    ref
  );
  assert.equal(unverifiedFallback.label, 'Check official page');
  assert.equal(unverifiedFallback.daysRemaining, null);
  assert.equal(unverifiedFallback.isDueSoon, false);

  const verifiedSearch = getOpportunityDeadlineStatus(
    { deadline: '2026-12-07', source: 'google-search' },
    ref
  );
  assert.equal(verifiedSearch.label, '5 days left');
  assert.equal(verifiedSearch.isDueSoon, true);
});

test('opportunity filtering and tracker board operations work end-to-end', () => {
  const sampleOpps: RankedOpportunity[] = [
    {
      id: 'opp-1',
      title: 'Backend Intern',
      organization: 'Razorpay',
      type: 'internship',
      link: 'https://razorpay.com/jobs/',
      deadline: '2026-12-06',
      eligibility: 'Final year B.Tech',
      skills: ['Node.js', 'SQL', 'Redis'],
      match_score: 84,
      reason: 'Matches your Node.js and SQL work on CampusQueue.',
      missing_skills: ['Redis'],
      source: 'fallback',
    },
    {
      id: 'opp-2',
      title: 'SDE-1',
      organization: 'Atlassian',
      type: 'job',
      link: 'https://atlassian.com',
      deadline: null,
      eligibility: '2027 grad',
      skills: ['C++', 'System Design'],
      match_score: 72,
      reason: 'Uses your C++ foundation.',
      missing_skills: ['System Design'],
      source: 'fallback',
    },
  ];

  assert.equal(filterOpportunitiesByType(sampleOpps, 'all').length, 2);
  assert.equal(filterOpportunitiesByType(sampleOpps, 'internship').length, 1);
  assert.equal(filterOpportunitiesByType(sampleOpps, 'hackathon').length, 0);

  let tracked = trackOpportunity([], sampleOpps[0], '2026-12-02T10:00:00Z');
  tracked = trackOpportunity(tracked, sampleOpps[0], '2026-12-02T10:05:00Z'); // idempotent
  assert.equal(tracked.length, 1);
  assert.equal(tracked[0].column, 'Saved');

  tracked = moveTrackedOpportunity(tracked, 'opp-1', 'Interview');
  tracked = updateTrackedNote(tracked, 'opp-1', 'Revised PostgreSQL locks');
  tracked = updateTrackedReminder(tracked, 'opp-1', '2026-12-05');

  const ref = new Date('2026-12-02T12:00:00Z');
  const summary = summarizeTracker(tracked, ref);
  assert.equal(summary.totalTracked, 1);
  assert.equal(summary.countsByColumn.Interview, 1);
  assert.equal(summary.dueSoonItems.length, 1);
  assert.equal(summary.dueSoonItems[0].tracked.note, 'Revised PostgreSQL locks');

  // Moving to Rejected removes it from dueSoonItems and activeCount
  tracked = moveTrackedOpportunity(tracked, 'opp-1', 'Rejected');
  const afterReject = summarizeTracker(tracked, ref);
  assert.equal(afterReject.activeCount, 0);
  assert.equal(afterReject.dueSoonItems.length, 0);

  tracked = removeTrackedOpportunity(tracked, 'opp-1');
  assert.equal(tracked.length, 0);
});

test('formatting and tier helpers behave predictably', () => {
  assert.equal(formatMinutes(45), '45 min');
  assert.equal(formatMinutes(120), '2h');
  assert.equal(formatMinutes(95), '1h 35m');
  assert.equal(getReadinessTier(82).tone, 'high');
  assert.equal(getReadinessTier(60).tone, 'medium');
  assert.equal(getReadinessTier(35).tone, 'low');
  assert.equal(getInitials('Aarav Sharma'), 'AS');
  assert.equal(getInitials('Riya'), 'RI');
});

test('haveProfileDiagnosticInputsChanged detects removed skills, role edits, and ignores name-only edits', () => {
  const base = createDemoProfile();
  assert.equal(haveProfileDiagnosticInputsChanged(null, base), true);
  assert.equal(haveProfileDiagnosticInputsChanged(base, { ...base }), false);
  assert.equal(haveProfileDiagnosticInputsChanged(base, { ...base, name: 'Aarav S.' }), false);

  const removedSkill = {
    ...base,
    currentSkills: base.currentSkills.slice(0, 2),
  };
  assert.equal(haveProfileDiagnosticInputsChanged(base, removedSkill), true);

  const changedRole = {
    ...base,
    targetRole: 'Data Engineer',
  };
  assert.equal(haveProfileDiagnosticInputsChanged(base, changedRole), true);
});

test('memory facts derive, edit, add, and delete cleanly', () => {
  const demo = createDemoProfile();
  const analysis: SkillGapAnalysis = {
    readiness_score: 68,
    readiness_reason: 'Solid full-stack projects.',
    strengths: ['React'],
    gaps: [
      {
        skill: 'System Design',
        importance: 'high',
        why_it_matters_for_this_role: 'Needed for SDE-1 interviews.',
        resources: [{ title: 'System Design Primer', type: 'docs' }],
      },
    ],
    plan: [],
  };

  let facts = buildInitialMemoryFacts(demo, analysis, []);
  assert.equal(facts.length, 4);
  assert.ok(facts.some((f) => f.label === 'Top gaps' && f.value.includes('System Design')));

  facts = updateMemoryFact(facts, 'mem-hours-per-week', '22 hrs/week');
  assert.equal(facts.find((f) => f.id === 'mem-hours-per-week')?.value, '22 hrs/week');

  facts = addMemoryFact(facts, 'Preferred City', 'Bengaluru');
  assert.equal(facts.length, 5);

  facts = deleteMemoryFact(facts, 'mem-applications');
  assert.equal(facts.length, 4);
  assert.equal(facts.some((f) => f.id === 'mem-applications'), false);
});

test('weekly plan progress and proposed actions (accept/dismiss) work deterministically', () => {
  const week: WeeklyPlanDay[] = [
    {
      day: 1,
      label: 'Day 1',
      actions: [
        { id: 'w1-1', title: 'Solve 3 array sliding-window problems', category: 'learn', minutes: 60 },
      ],
    },
  ];

  const toggled = toggleWeeklyAction([], 'w1-1');
  assert.deepEqual(toggled, ['w1-1']);
  const progress = calculateWeeklyProgress(week, toggled);
  assert.equal(progress.percentage, 100);
  assert.equal(progress.completedMinutes, 60);

  const expandedWeek = addTaskToWeeklyPlan(week, 'Apply to Postman Intern', 'apply', 30, 2);
  assert.equal(expandedWeek.length, 7);
  assert.equal(expandedWeek[1].actions.length, 1);

  const addTaskAction: ProposedAction = {
    id: 'act-1',
    type: 'add_task',
    title: 'Add Redis caching task',
    description: 'Practice caching for CampusQueue.',
    status: 'pending',
    taskTitle: 'Add Redis cache to CampusQueue',
    taskCategory: 'build',
    taskMinutes: 90,
    taskDay: 3,
  };
  const trackOppAction: ProposedAction = {
    id: 'act-2',
    type: 'track_opportunity',
    title: 'Track Razorpay Backend Intern',
    description: 'Fits Node.js and SQL.',
    status: 'pending',
    opportunityId: 'opp-rzp',
    opportunityTitle: 'Backend Engineering Intern',
    organization: 'Razorpay',
    opportunityType: 'internship',
    opportunityLink: 'https://razorpay.com/jobs/',
  };
  const statusAction: ProposedAction = {
    id: 'act-3',
    type: 'change_status',
    title: 'Move Razorpay to Applied',
    description: 'Update tracker status after submitting.',
    status: 'pending',
    opportunityId: 'opp-rzp',
    targetColumn: 'Applied',
  };

  let stateSnap = applyProposedActionEffects({
    action: addTaskAction,
    weeklyPlan: expandedWeek,
    trackedOpportunities: [],
    opportunities: [],
  });
  assert.equal(stateSnap.weeklyPlan[2].actions.length, 1);

  stateSnap = applyProposedActionEffects({
    action: trackOppAction,
    weeklyPlan: stateSnap.weeklyPlan,
    trackedOpportunities: stateSnap.trackedOpportunities,
    opportunities: [],
  });
  assert.equal(stateSnap.trackedOpportunities.length, 1);
  assert.equal(stateSnap.trackedOpportunities[0].column, 'Saved');

  stateSnap = applyProposedActionEffects({
    action: statusAction,
    weeklyPlan: stateSnap.weeklyPlan,
    trackedOpportunities: stateSnap.trackedOpportunities,
    opportunities: [],
  });
  assert.equal(stateSnap.trackedOpportunities[0].column, 'Applied');

  const messages: AgentChatMessage[] = [
    {
      id: 'm1',
      role: 'assistant',
      content: 'Try these steps.',
      createdAt: '2026-12-02T10:00:00Z',
      proposedActions: [addTaskAction],
    },
  ];
  const dismissed = updateProposedActionStatus(messages, 'm1', 'act-1', 'dismissed');
  assert.equal(dismissed[0].proposedActions?.[0].status, 'dismissed');

  // Move task from Day 3 to Day 2 and verify Day 2 receives it alongside its existing action
  const movedId = stateSnap.weeklyPlan[2].actions[0].id;
  const movedPlan = moveWeeklyAction(stateSnap.weeklyPlan, movedId, 2);
  assert.equal(movedPlan[2].actions.length, 0);
  assert.equal(movedPlan[1].actions.length, 2);
  assert.equal(movedPlan[1].actions[1].id, movedId);

  // Removing a completed task cleans both the day list and completed IDs
  const removed = removeWeeklyAction(movedPlan, [movedId], movedId);
  assert.equal(removed.weeklyPlan[1].actions.length, 1);
  assert.deepEqual(removed.completedWeeklyActionIds, []);

  // mergeEmptyWeeklyDays fills Day 3-7 while preserving Day 1 & Day 2 existing tasks
  const generatedStub: WeeklyPlanDay[] = Array.from({ length: 7 }, (_, idx) => ({
    day: idx + 1,
    label: `Day ${idx + 1} · AI`,
    actions: [
      {
        id: `gen-${idx + 1}`,
        title: `Generated task ${idx + 1}`,
        category: 'learn',
        minutes: 60,
      },
    ],
  }));
  const merged = mergeEmptyWeeklyDays(removed.weeklyPlan, generatedStub);
  assert.equal(merged.length, 7);
  assert.equal(merged[0].actions[0].id, 'w1-1');
  assert.equal(merged[1].actions[0].title, 'Apply to Postman Intern');
  assert.equal(merged[2].actions[0].id, 'gen-3');
  assert.equal(merged[6].actions[0].id, 'gen-7');
});


