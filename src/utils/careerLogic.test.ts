import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addSkillChip,
  calculatePlanProgress,
  createDemoProfile,
  createEmptyProfile,
  deriveNextBestAction,
  formatMinutes,
  getInitials,
  getReadinessTier,
  normalizeProfile,
  parsePersistedState,
  removeSkillChip,
  togglePlanDay,
  validateProfile,
} from './careerLogic';
import type { SkillGapAnalysis } from '../types/career';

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
    updatedAt: null,
  });

  assert.deepEqual(parsePersistedState('{not-valid-json'), {
    profile: null,
    analysis: null,
    completedDays: [],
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
