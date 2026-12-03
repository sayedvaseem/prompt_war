import { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  Code2,
  Compass,
  FileText,
  PlayCircle,
  RefreshCw,
} from 'lucide-react';
import type {
  GapImportance,
  ResourceType,
  SkillGapAnalysis,
  StudentProfile,
} from '../types/career';
import {
  calculatePlanProgress,
  COMPANY_TYPE_LABELS,
  formatMinutes,
  getReadinessTier,
} from '../utils/careerLogic';

interface SkillGapViewProps {
  profile: StudentProfile;
  analysis: SkillGapAnalysis | null;
  completedDays: number[];
  isLoading: boolean;
  errorMessage: string | null;
  onGenerate: () => void;
  onToggleDay: (day: number) => void;
}

type PlanFilter = 'all' | 'remaining' | 'completed';

const IMPORTANCE_STYLES: Record<GapImportance, { label: string; textClass: string }> = {
  high: { label: 'High importance', textClass: 'text-rose-700' },
  medium: { label: 'Medium importance', textClass: 'text-amber-700' },
  low: { label: 'Low importance', textClass: 'text-slate-600' },
};

const RESOURCE_META: Record<
  ResourceType,
  { label: string; icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }> }
> = {
  course: { label: 'Course', icon: BookOpen },
  docs: { label: 'Docs', icon: FileText },
  practice: { label: 'Practice', icon: Code2 },
  video: { label: 'Video', icon: PlayCircle },
};

export function SkillGapView({
  profile,
  analysis,
  completedDays,
  isLoading,
  errorMessage,
  onGenerate,
  onToggleDay,
}: SkillGapViewProps) {
  const [planFilter, setPlanFilter] = useState<PlanFilter>('all');

  const completedSet = useMemo(() => new Set(completedDays), [completedDays]);
  const progress = calculatePlanProgress(analysis?.plan ?? [], completedDays);

  const filteredPlan = useMemo(() => {
    if (!analysis) return [];
    const sorted = [...analysis.plan].sort((a, b) => a.day - b.day);
    if (planFilter === 'remaining') {
      return sorted.filter((item) => !completedSet.has(item.day));
    }
    if (planFilter === 'completed') {
      return sorted.filter((item) => completedSet.has(item.day));
    }
    return sorted;
  }, [analysis, completedSet, planFilter]);

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
            Skill Gap &amp; 14-Day Plan
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Tailored for {profile.targetRole}
            <span aria-hidden="true" className="mx-2 text-slate-300">·</span>
            {COMPANY_TYPE_LABELS[profile.targetCompanyType]}
            <span aria-hidden="true" className="mx-2 text-slate-300">·</span>
            <span className="tabular-nums">{profile.hoursPerWeek} hrs/week</span>
          </p>
        </div>

        <button
          type="button"
          onClick={onGenerate}
          disabled={isLoading}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          <RefreshCw
            className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          {isLoading
            ? 'Analyzing profile...'
            : analysis
              ? 'Regenerate'
              : 'Analyze Skill Gap'}
        </button>
      </section>

      {/* Error State with Friendly Retry */}
      {errorMessage && !isLoading && (
        <section
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50/70 p-6"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
              <div>
                <h2 className="font-display text-base font-semibold text-rose-950">
                  Couldn&apos;t complete the skill gap check
                </h2>
                <p className="mt-1 text-sm text-rose-800">{errorMessage}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onGenerate}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-rose-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-rose-800 whitespace-nowrap shrink-0"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry Analysis
            </button>
          </div>
        </section>
      )}

      {/* Loading Skeleton State */}
      {isLoading && (
        <div
          aria-busy="true"
          aria-label="Generating personalized skill gap report"
          className="space-y-6"
        >
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="h-5 w-44 rounded bg-slate-200 animate-pulse" />
              <div className="h-7 w-20 rounded bg-slate-200 animate-pulse" />
            </div>
            <div className="h-4 w-full max-w-2xl rounded bg-slate-100 animate-pulse" />
            <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-3">
              <div className="h-10 rounded-lg bg-slate-100 animate-pulse" />
              <div className="h-10 rounded-lg bg-slate-100 animate-pulse" />
              <div className="h-10 rounded-lg bg-slate-100 animate-pulse" />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3"
              >
                <div className="flex justify-between">
                  <div className="h-5 w-40 rounded bg-slate-200 animate-pulse" />
                  <div className="h-4 w-24 rounded bg-slate-100 animate-pulse" />
                </div>
                <div className="h-4 w-full rounded bg-slate-100 animate-pulse" />
                <div className="h-4 w-5/6 rounded bg-slate-100 animate-pulse" />
                <div className="h-12 w-full rounded bg-slate-50 animate-pulse" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty Initial State (when user landed here before running analysis) */}
      {!isLoading && !analysis && !errorMessage && (
        <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <div className="mx-auto max-w-lg space-y-3">
            <Compass className="mx-auto h-9 w-9 text-blue-600" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-slate-900">
              Ready to diagnose your {profile.targetRole} readiness
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              CareerOS will evaluate your {profile.currentSkills.length} listed skills and{' '}
              {profile.projects.length} project{profile.projects.length === 1 ? '' : 's'} to surface concrete gaps, curated resources, and a 14-day study sprint.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={onGenerate}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                Analyze Skill Gap
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Populated Analysis */}
      {!isLoading && analysis && (
        <>
          {/* Readiness & Strengths Summary */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1 max-w-2xl">
                <div className="flex items-center gap-3 text-xs font-semibold">
                  <span className="text-slate-500">Role Readiness</span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span className="text-blue-700">
                    {getReadinessTier(analysis.readiness_score).label}
                  </span>
                </div>
                <p className="text-base font-medium leading-relaxed text-slate-900">
                  {analysis.readiness_reason}
                </p>
              </div>

              <div className="flex items-baseline gap-1.5 shrink-0">
                <span
                  data-testid="skillgap-readiness-score"
                  className="font-display text-4xl font-bold text-slate-900 tabular-nums"
                >
                  {analysis.readiness_score}
                </span>
                <span className="text-sm font-medium text-slate-400 tabular-nums">/ 100</span>
              </div>
            </div>

            <div className="pt-5">
              <h2 className="text-xs font-semibold text-slate-500">
                Verified Strengths
              </h2>
              <ul className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {analysis.strengths.map((item, idx) => (
                  <li
                    key={`${idx}-${item.slice(0, 20)}`}
                    className="flex items-start gap-2.5 text-sm text-slate-800"
                  >
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Skill Gap Cards */}
          <section aria-labelledby="gaps-heading" className="space-y-4">
            <div className="flex items-baseline justify-between">
              <h2
                id="gaps-heading"
                className="font-display text-lg font-bold text-slate-900"
              >
                Prioritized Skill Gaps ({analysis.gaps.length})
              </h2>
              <span className="text-xs text-slate-500">
                Ordered by impact on {profile.targetRole}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {analysis.gaps.map((gap) => {
                const importance = IMPORTANCE_STYLES[gap.importance] ?? IMPORTANCE_STYLES.medium;
                return (
                  <article
                    key={gap.skill}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-baseline justify-between gap-3">
                        <h3 className="font-display text-base font-bold text-slate-900">
                          {gap.skill}
                        </h3>
                        <span className={`text-xs font-semibold whitespace-nowrap ${importance.textClass}`}>
                          {importance.label}
                        </span>
                      </div>
                      <p className="text-sm leading-relaxed text-slate-600">
                        {gap.why_it_matters_for_this_role}
                      </p>
                    </div>

                    <div className="mt-4 border-t border-slate-100 pt-3.5">
                      <h4 className="text-xs font-semibold text-slate-500">
                        Recommended Resources
                      </h4>
                      <ul className="mt-2 space-y-2">
                        {gap.resources.map((res, rIdx) => {
                          const meta = RESOURCE_META[res.type] ?? RESOURCE_META.docs;
                          const ResIcon = meta.icon;
                          return (
                            <li
                              key={`${res.title}-${rIdx}`}
                              className="flex items-start justify-between gap-3 text-sm"
                            >
                              <span className="flex items-start gap-2 text-slate-800">
                                <ResIcon
                                  className="mt-0.5 h-4 w-4 shrink-0 text-slate-400"
                                  aria-hidden={true}
                                />
                                <span>{res.title}</span>
                              </span>
                              <span className="font-mono text-xs text-slate-500 whitespace-nowrap shrink-0">
                                {meta.label}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* 14-Day Learning Plan Checklist */}
          <section
            aria-labelledby="plan-heading"
            className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
          >
            <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <h2
                  id="plan-heading"
                  className="font-display text-lg font-bold text-slate-900"
                >
                  14-Day Learning Plan
                </h2>
                <p className="text-sm text-slate-600 tabular-nums">
                  {progress.completedCount} of {progress.totalCount} days completed
                  <span aria-hidden="true" className="mx-2 text-slate-300">·</span>
                  {formatMinutes(progress.completedMinutes)} / {formatMinutes(progress.totalMinutes)}
                </p>
              </div>

              <div
                role="group"
                aria-label="Filter learning plan tasks"
                className="inline-flex self-start rounded-xl bg-slate-100 p-1 sm:self-auto"
              >
                {(['all', 'remaining', 'completed'] as const).map((filterKey) => {
                  const active = planFilter === filterKey;
                  const label =
                    filterKey === 'all'
                      ? 'All'
                      : filterKey === 'remaining'
                        ? 'Remaining'
                        : 'Completed';
                  return (
                    <button
                      key={filterKey}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setPlanFilter(filterKey)}
                      className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mt-4 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-600">Checklist completion</span>
                <span
                  data-testid="plan-progress-percentage"
                  className="font-mono font-semibold text-slate-900 tabular-nums"
                >
                  {progress.percentage}%
                </span>
              </div>
              <div
                role="progressbar"
                aria-valuenow={progress.percentage}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="14-day plan completion"
                className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
              >
                <div
                  className="h-full rounded-full bg-blue-600 transition-all duration-300"
                  style={{ width: `${progress.percentage}%` }}
                />
              </div>
            </div>

            {/* Checklist Rows */}
            <div className="mt-5 divide-y divide-slate-100">
              {filteredPlan.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  No tasks match this filter.
                </p>
              ) : (
                filteredPlan.map((item) => {
                  const checked = completedSet.has(item.day);
                  const checkboxId = `plan-day-${item.day}`;
                  return (
                    <label
                      key={item.day}
                      htmlFor={checkboxId}
                      className="flex min-h-[56px] cursor-pointer items-start gap-3.5 py-3.5 px-2 rounded-xl transition-colors hover:bg-slate-50"
                    >
                      <input
                        id={checkboxId}
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleDay(item.day)}
                        className="mt-1 h-5 w-5 shrink-0 cursor-pointer rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                          <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                            Day {String(item.day).padStart(2, '0')}
                          </span>
                          <span className="text-xs text-slate-500 tabular-nums">
                            {item.duration_minutes} min
                            <span aria-hidden="true" className="mx-1.5 text-slate-300">·</span>
                            {item.related_gap}
                          </span>
                        </div>
                        <p
                          className={`text-sm leading-relaxed ${
                            checked ? 'text-slate-400 line-through' : 'text-slate-900 font-medium'
                          }`}
                        >
                          {item.task}
                        </p>
                      </div>
                    </label>
                  );
                })
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
