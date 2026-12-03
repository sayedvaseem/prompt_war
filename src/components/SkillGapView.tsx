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
  low: { label: 'Low priority', textClass: 'text-[#525866]' },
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
      <section className="flex flex-col gap-3 border-b border-[#E4E6EB] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#6B7280]">
            Diagnostic &amp; Sprint
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold leading-tight tracking-tight text-[#111318] sm:text-[28px] text-balance">
            Skill Gap &amp; 14-Day Plan
          </h1>
          <p className="mt-1 text-[13px] text-[#525866]">
            {profile.targetRole}
            <span aria-hidden="true" className="mx-2 text-[#D4D8E0]">/</span>
            {COMPANY_TYPE_LABELS[profile.targetCompanyType]}
            <span aria-hidden="true" className="mx-2 text-[#D4D8E0]">/</span>
            <span className="font-mono tabular-nums">{profile.hoursPerWeek} hrs/wk</span>
          </p>
        </div>

        <button
          type="button"
          onClick={onGenerate}
          disabled={isLoading}
          className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-md bg-[#111318] px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#272B35] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0"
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
          className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-5"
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
          className="space-y-5"
        >
          <div className="rounded-lg border border-[#E4E6EB] bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="h-5 w-44 rounded bg-[#EFF1F3] animate-pulse" />
              <div className="h-7 w-20 rounded bg-[#EFF1F3] animate-pulse" />
            </div>
            <div className="h-4 w-full max-w-2xl rounded bg-[#F6F7F8] animate-pulse" />
          </div>

          <div className="divide-y divide-[#E4E6EB] rounded-lg border border-[#E4E6EB] bg-white">
            {[1, 2, 3].map((n) => (
              <div key={n} className="p-5 space-y-2.5">
                <div className="h-5 w-48 rounded bg-[#EFF1F3] animate-pulse" />
                <div className="h-4 w-full rounded bg-[#F6F7F8] animate-pulse" />
                <div className="h-4 w-3/4 rounded bg-[#F6F7F8] animate-pulse" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty Initial State */}
      {!isLoading && !analysis && !errorMessage && (
        <section className="rounded-lg border border-[#E4E6EB] bg-white p-8 text-center">
          <div className="mx-auto max-w-lg space-y-3">
            <Compass className="mx-auto h-8 w-8 text-[#0D665F]" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-[#111318]">
              Diagnose your {profile.targetRole} readiness
            </h2>
            <p className="text-sm leading-relaxed text-[#525866]">
              Evaluate your {profile.currentSkills.length} listed skills and{' '}
              {profile.projects.length} project{profile.projects.length === 1 ? '' : 's'} to surface concrete gaps, study resources, and a 14-day execution schedule.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={onGenerate}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-md bg-[#111318] px-5 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#272B35]"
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
          {/* Asymmetric Diagnostic Summary: Score Rail (4 cols) + Verified Strengths (8 cols) */}
          <section className="grid grid-cols-1 divide-y divide-[#E4E6EB] rounded-lg border border-[#E4E6EB] bg-white lg:grid-cols-12 lg:divide-x lg:divide-y-0">
            <div className="flex flex-col justify-between p-5 sm:p-6 lg:col-span-4">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6B7280]">
                  Role Readiness
                </span>
                <span className="text-xs font-semibold text-[#0D665F]">
                  {getReadinessTier(analysis.readiness_score).label}
                </span>
              </div>

              <div className="my-4 flex items-baseline gap-1.5">
                <span
                  data-testid="skillgap-readiness-score"
                  className="font-display text-4xl font-bold leading-none text-[#111318] tabular-nums"
                >
                  {analysis.readiness_score}
                </span>
                <span className="font-mono text-sm text-[#6B7280] tabular-nums">/ 100</span>
              </div>

              <p className="text-[13px] leading-relaxed text-[#525866]">
                {analysis.readiness_reason}
              </p>
            </div>

            <div className="p-5 sm:p-6 lg:col-span-8">
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6B7280]">
                Verified Strengths ({analysis.strengths.length})
              </h2>
              <ul className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2.5 sm:grid-cols-2">
                {analysis.strengths.map((item, idx) => (
                  <li
                    key={`${idx}-${item.slice(0, 20)}`}
                    className="flex items-start gap-2.5 text-[13px] leading-relaxed text-[#111318]"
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

          {/* Prioritized Skill Gaps: Editorial Diagnostic Ledger */}
          <section aria-labelledby="gaps-heading" className="rounded-lg border border-[#E4E6EB] bg-white">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E4E6EB] px-5 py-4 sm:px-6">
              <h2
                id="gaps-heading"
                className="font-display text-base font-bold text-[#111318]"
              >
                Prioritized Skill Gaps ({analysis.gaps.length})
              </h2>
              <span className="text-xs text-[#6B7280]">
                Ranked by impact for {profile.targetRole}
              </span>
            </div>

            <div className="divide-y divide-[#E4E6EB]">
              {analysis.gaps.map((gap, index) => {
                const importance = IMPORTANCE_STYLES[gap.importance] ?? IMPORTANCE_STYLES.medium;
                return (
                  <article
                    key={gap.skill}
                    className="grid grid-cols-1 gap-4 px-5 py-5 sm:px-6 lg:grid-cols-12 lg:gap-6"
                  >
                    <div className="lg:col-span-4 space-y-1">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-xs text-[#6B7280] tabular-nums">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <span className={`font-mono text-[11px] font-semibold uppercase tracking-[0.04em] ${importance.textClass}`}>
                          {importance.label}
                        </span>
                      </div>
                      <h3 className="font-display text-base font-bold text-[#111318]">
                        {gap.skill}
                      </h3>
                    </div>

                    <div className="lg:col-span-8 space-y-3">
                      <p className="text-sm leading-relaxed text-[#525866]">
                        {gap.why_it_matters_for_this_role}
                      </p>

                      <div className="border-t border-[#EFF1F3] pt-2.5">
                        <h4 className="sr-only">Recommended Resources</h4>
                        <ul className="divide-y divide-[#EFF1F3]">
                          {gap.resources.map((res, rIdx) => {
                            const meta = RESOURCE_META[res.type] ?? RESOURCE_META.docs;
                            const ResIcon = meta.icon;
                            return (
                              <li
                                key={`${res.title}-${rIdx}`}
                                className="flex items-baseline justify-between gap-3 py-1.5 first:pt-0 last:pb-0 text-[13px]"
                              >
                                <span className="flex items-start gap-2 text-[#111318]">
                                  <ResIcon
                                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6B7280]"
                                    aria-hidden={true}
                                  />
                                  <span>{res.title}</span>
                                </span>
                                <span className="font-mono text-[11px] uppercase tracking-[0.04em] text-[#6B7280] whitespace-nowrap shrink-0">
                                  {meta.label}
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* 14-Day Learning Plan Checklist */}
          <section
            aria-labelledby="plan-heading"
            className="rounded-lg border border-[#E4E6EB] bg-white"
          >
            <div className="flex flex-col gap-3 border-b border-[#E4E6EB] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div>
                <h2
                  id="plan-heading"
                  className="font-display text-base font-bold text-[#111318]"
                >
                  14-Day Learning Plan
                </h2>
                <p className="mt-0.5 text-xs text-[#525866] tabular-nums">
                  {progress.completedCount} of {progress.totalCount} days done
                  <span aria-hidden="true" className="mx-2 text-[#D4D8E0]">·</span>
                  {formatMinutes(progress.completedMinutes)} / {formatMinutes(progress.totalMinutes)}
                </p>
              </div>

              <div
                role="group"
                aria-label="Filter learning plan tasks"
                className="inline-flex self-start rounded-md border border-[#E4E6EB] bg-[#F6F7F8] p-0.5 sm:self-auto"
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
                      className={`min-h-[34px] rounded-[4px] px-3 py-1 text-xs transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#111318] font-semibold text-white'
                          : 'font-medium text-[#525866] hover:text-[#111318]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Progress Bar */}
            <div className="border-b border-[#EFF1F3] bg-[#FAFAFB] px-5 py-3 sm:px-6">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#525866]">Checklist completion</span>
                <span
                  data-testid="plan-progress-percentage"
                  className="font-mono font-semibold text-[#111318] tabular-nums"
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
                className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E4E6EB]"
              >
                <div
                  className="h-full bg-[#0D665F] transition-all duration-300"
                  style={{ width: `${progress.percentage}%` }}
                />
              </div>
            </div>

            {/* Checklist Rows */}
            <div className="divide-y divide-[#EFF1F3]">
              {filteredPlan.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#6B7280]">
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
                      className="flex min-h-[52px] cursor-pointer items-start gap-3.5 px-5 py-3.5 transition-colors hover:bg-[#FAFAFB] sm:px-6"
                    >
                      <input
                        id={checkboxId}
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleDay(item.day)}
                        className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded-[3px] border-[#D4D8E0] accent-[#0D665F] focus:ring-[#0D665F]"
                      />
                      <span className="mt-0.5 w-14 shrink-0 font-mono text-xs font-semibold text-[#0D665F] tabular-nums">
                        Day {String(item.day).padStart(2, '0')}
                      </span>
                      <div className="min-w-0 flex-1 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                        <span
                          className={`text-[13.5px] leading-snug ${
                            checked ? 'text-[#9CA3AF] line-through' : 'font-medium text-[#111318]'
                          }`}
                        >
                          {item.task}
                        </span>
                        <span className="shrink-0 font-mono text-xs text-[#6B7280] tabular-nums">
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
