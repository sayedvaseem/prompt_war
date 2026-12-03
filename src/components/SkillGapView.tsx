import React, { useMemo, useState } from 'react';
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
  high: { label: 'High priority', textClass: 'text-[#B91C1C]' },
  medium: { label: 'Medium priority', textClass: 'text-[#B45309]' },
  low: { label: 'Low priority', textClass: 'text-[#4B5563]' },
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
    <div className="space-y-9">
      {/* Header Row */}
      <section className="flex flex-col gap-3 border-b border-[#E5E7EB] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold leading-tight text-[#111318] sm:text-[34px] text-balance">
            Skill Gap &amp; 14-Day Plan
          </h1>
          <p className="mt-1 text-[13px] text-[#4B5563]">
            {profile.targetRole}
            <span aria-hidden="true" className="mx-2 text-[#D1D5DB]">·</span>
            {COMPANY_TYPE_LABELS[profile.targetCompanyType]}
            <span aria-hidden="true" className="mx-2 text-[#D1D5DB]">·</span>
            <span className="tabular-nums">{profile.hoursPerWeek} hrs/week</span>
          </p>
        </div>

        <button
          type="button"
          onClick={onGenerate}
          disabled={isLoading}
          className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-md bg-[#111318] px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#272B35] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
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
          className="rounded-md border border-[#FECACA] bg-[#FEF2F2] p-5"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#B91C1C]" aria-hidden="true" />
              <div>
                <h2 className="font-display text-sm font-semibold text-[#7F1D1D]">
                  Couldn&apos;t complete the skill gap check
                </h2>
                <p className="mt-0.5 text-[13px] text-[#991B1B]">{errorMessage}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onGenerate}
              className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-md bg-[#B91C1C] px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#991B1B] whitespace-nowrap shrink-0"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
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
          <div className="space-y-4 border-b border-[#E5E7EB] pb-6">
            <div className="flex items-center justify-between">
              <div className="h-6 w-44 rounded bg-[#ECEEF2] animate-pulse" />
              <div className="h-9 w-20 rounded bg-[#ECEEF2] animate-pulse" />
            </div>
            <div className="h-4 w-full max-w-2xl rounded bg-[#F7F8FA] animate-pulse" />
          </div>

          <div className="divide-y divide-[#E5E7EB]">
            {[1, 2, 3].map((n) => (
              <div key={n} className="py-5 space-y-2.5">
                <div className="h-5 w-48 rounded bg-[#ECEEF2] animate-pulse" />
                <div className="h-4 w-full rounded bg-[#F7F8FA] animate-pulse" />
                <div className="h-4 w-3/4 rounded bg-[#F7F8FA] animate-pulse" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty Initial State */}
      {!isLoading && !analysis && !errorMessage && (
        <section className="border-b border-[#E5E7EB] py-12 text-center">
          <div className="mx-auto max-w-lg space-y-3.5">
            <Compass className="mx-auto h-8 w-8 text-[#0D665F]" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-[#111318]">
              Diagnose your {profile.targetRole} readiness
            </h2>
            <p className="text-sm leading-relaxed text-[#4B5563]">
              Evaluate your {profile.currentSkills.length} listed skills and{' '}
              {profile.projects.length} project{profile.projects.length === 1 ? '' : 's'} to surface concrete gaps, study resources, and a 14-day execution schedule.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={onGenerate}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#111318] px-5 py-2.5 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#272B35]"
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
          {/* Diagnostic Summary: Score Panel (4 cols) + Verified Strengths directly on canvas (8 cols) */}
          <section className="grid grid-cols-1 gap-8 border-b border-[#E5E7EB] pb-9 lg:grid-cols-12 lg:items-start">
            <div className="rounded-md border border-[#E5E7EB] bg-[#F7F8FA] p-6 lg:col-span-4">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[13px] font-semibold text-[#4B5563]">
                  Role readiness
                </span>
                <span className="text-xs font-semibold text-[#0D665F]">
                  {getReadinessTier(analysis.readiness_score).label}
                </span>
              </div>

              <div className="my-4 flex items-baseline gap-1.5">
                <span
                  data-testid="skillgap-readiness-score"
                  className="font-display text-5xl font-bold leading-none text-[#111318] tabular-nums"
                >
                  {analysis.readiness_score}
                </span>
                <span className="text-base font-medium text-[#4B5563] tabular-nums">/ 100</span>
              </div>

              <p className="text-[13.5px] leading-relaxed text-[#4B5563]">
                {analysis.readiness_reason}
              </p>
            </div>

            <div className="lg:col-span-8 lg:pt-1">
              <h2 className="font-display text-lg font-bold text-[#111318]">
                Verified strengths ({analysis.strengths.length})
              </h2>
              <ul className="mt-4 grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
                {analysis.strengths.map((item, idx) => (
                  <li
                    key={`${idx}-${item.slice(0, 20)}`}
                    className="flex items-start gap-2.5 text-sm leading-relaxed text-[#111318]"
                  >
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#0D665F]"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Prioritized Skill Gaps: Open-canvas Editorial Ledger */}
          <section aria-labelledby="gaps-heading" className="border-b border-[#E5E7EB] pb-9">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4">
              <h2
                id="gaps-heading"
                className="font-display text-xl font-bold text-[#111318]"
              >
                Prioritized skill gaps ({analysis.gaps.length})
              </h2>
              <span className="text-[13px] text-[#4B5563]">
                Ordered by impact for {profile.targetRole}
              </span>
            </div>

            <div className="divide-y divide-[#E5E7EB] border-t border-[#E5E7EB]">
              {analysis.gaps.map((gap, index) => {
                const importance = IMPORTANCE_STYLES[gap.importance] ?? IMPORTANCE_STYLES.medium;
                return (
                  <article
                    key={gap.skill}
                    className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12 lg:gap-8"
                  >
                    <div className="lg:col-span-4 space-y-1.5">
                      <div className="flex items-baseline gap-2.5 text-xs">
                        <span className="font-semibold text-[#4B5563] tabular-nums">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <span aria-hidden="true" className="text-[#D1D5DB]">·</span>
                        <span className={`font-semibold ${importance.textClass}`}>
                          {importance.label}
                        </span>
                      </div>
                      <h3 className="font-display text-lg font-bold text-[#111318]">
                        {gap.skill}
                      </h3>
                    </div>

                    <div className="lg:col-span-8 space-y-3.5">
                      <p className="text-[14.5px] leading-relaxed text-[#4B5563]">
                        {gap.why_it_matters_for_this_role}
                      </p>

                      <ul className="divide-y divide-[#F3F4F6] border-t border-[#F3F4F6] pt-2">
                        {gap.resources.map((res, rIdx) => {
                          const meta = RESOURCE_META[res.type] ?? RESOURCE_META.docs;
                          const ResIcon = meta.icon;
                          return (
                            <li
                              key={`${res.title}-${rIdx}`}
                              className="flex items-baseline justify-between gap-3 py-2 first:pt-1 last:pb-0 text-[13.5px]"
                            >
                              <span className="flex items-start gap-2 text-[#111318]">
                                <ResIcon
                                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4B5563]"
                                  aria-hidden={true}
                                />
                                <span>{res.title}</span>
                              </span>
                              <span className="text-xs font-medium text-[#4B5563] whitespace-nowrap shrink-0">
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

          {/* 14-Day Learning Plan Checklist directly on open canvas */}
          <section aria-labelledby="plan-heading" className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2
                  id="plan-heading"
                  className="font-display text-xl font-bold text-[#111318]"
                >
                  14-Day learning plan
                </h2>
                <p className="mt-0.5 text-[13px] text-[#4B5563] tabular-nums">
                  {progress.completedCount} of {progress.totalCount} days completed
                  <span aria-hidden="true" className="mx-2 text-[#D1D5DB]">·</span>
                  {formatMinutes(progress.completedMinutes)} / {formatMinutes(progress.totalMinutes)}
                </p>
              </div>

              <div
                role="group"
                aria-label="Filter learning plan tasks"
                className="inline-flex self-start rounded-md border border-[#E5E7EB] bg-[#F7F8FA] p-0.5 sm:self-auto"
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
                      className={`min-h-[36px] rounded-[4px] px-3 py-1 text-xs transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#111318] font-semibold text-white'
                          : 'font-medium text-[#4B5563] hover:text-[#111318]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Progress Bar Strip */}
            <div className="rounded-md border border-[#E5E7EB] bg-[#F7F8FA] px-4 py-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#4B5563]">Checklist completion</span>
                <span
                  data-testid="plan-progress-percentage"
                  className="font-semibold text-[#111318] tabular-nums"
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
                className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E5E7EB]"
              >
                <div
                  className="h-full bg-[#0D665F] transition-all duration-300"
                  style={{ width: `${progress.percentage}%` }}
                />
              </div>
            </div>

            {/* Checklist Rows */}
            <div className="divide-y divide-[#E5E7EB] border-y border-[#E5E7EB]">
              {filteredPlan.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#4B5563]">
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
                      className="flex min-h-[52px] cursor-pointer items-start gap-4 py-3.5 transition-colors hover:bg-[#F7F8FA]"
                    >
                      <input
                        id={checkboxId}
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleDay(item.day)}
                        className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded-[3px] border-[#D1D5DB] accent-[#0D665F] focus:ring-[#0D665F]"
                      />
                      <span className="mt-0.5 w-14 shrink-0 text-xs font-semibold text-[#0D665F] tabular-nums">
                        Day {String(item.day).padStart(2, '0')}
                      </span>
                      <div className="min-w-0 flex-1 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                        <span
                          className={`text-sm leading-snug ${
                            checked ? 'text-[#4B5563] line-through' : 'font-medium text-[#111318]'
                          }`}
                        >
                          {item.task}
                        </span>
                        <span className="shrink-0 text-xs text-[#4B5563] tabular-nums">
                          {item.duration_minutes}m · {item.related_gap}
                        </span>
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
