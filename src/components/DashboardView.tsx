import { AlertCircle, ArrowRight, Briefcase, CheckCircle2, Clock, Compass, Loader2, RefreshCw } from 'lucide-react';
import type { SkillGapAnalysis, StudentProfile, TabId, TrackedOpportunity } from '../types/career';
import {
  calculatePlanProgress,
  COMPANY_TYPE_LABELS,
  deriveNextBestAction,
  formatMinutes,
  getReadinessTier,
  summarizeTracker,
  TRACKER_COLUMNS,
} from '../utils/careerLogic';

interface DashboardViewProps {
  profile: StudentProfile;
  analysis: SkillGapAnalysis | null;
  completedDays: number[];
  trackedOpportunities: TrackedOpportunity[];
  isLoading: boolean;
  errorMessage: string | null;
  onToggleDay: (day: number) => void;
  onNavigateTab: (tab: TabId) => void;
  onOpenTracker: () => void;
  onRunAnalysis: () => void;
  onEditProfile: () => void;
}

export function DashboardView({
  profile,
  analysis,
  completedDays,
  trackedOpportunities,
  isLoading,
  errorMessage,
  onToggleDay,
  onNavigateTab,
  onOpenTracker,
  onRunAnalysis,
  onEditProfile,
}: DashboardViewProps) {
  const progress = calculatePlanProgress(analysis?.plan ?? [], completedDays);
  const nextAction = deriveNextBestAction(profile, analysis, completedDays);
  const trackerSummary = summarizeTracker(trackedOpportunities);
  const score = analysis?.readiness_score ?? null;
  const tier = score !== null ? getReadinessTier(score) : null;

  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    score !== null ? ringCircumference - (score / 100) * ringCircumference : ringCircumference;

  const tierTextClass =
    tier?.tone === 'high'
      ? 'text-emerald-700'
      : tier?.tone === 'medium'
        ? 'text-amber-700'
        : 'text-rose-700';

  const ringStrokeClass =
    tier?.tone === 'high'
      ? 'text-emerald-600'
      : tier?.tone === 'medium'
        ? 'text-amber-500'
        : 'text-blue-600';

  return (
    <div className="space-y-6">
      {/* Context Header */}
      <section>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
          Welcome back, {profile.name.split(' ')[0]}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {profile.targetRole}
          <span aria-hidden="true" className="mx-2 text-slate-300">·</span>
          {COMPANY_TYPE_LABELS[profile.targetCompanyType]}
          <span aria-hidden="true" className="mx-2 text-slate-300">·</span>
          Class of {profile.graduationMonth} {profile.graduationYear}
          <span aria-hidden="true" className="mx-2 text-slate-300">·</span>
          <span className="tabular-nums">{profile.hoursPerWeek} hrs/week</span>
        </p>
      </section>

      {/* Error Banner when diagnostic fails */}
      {errorMessage && !isLoading && (
        <section
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50/80 p-5"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
              <div>
                <h2 className="font-display text-sm font-semibold text-rose-950">
                  Couldn&apos;t load readiness score and skill gap
                </h2>
                <p className="mt-0.5 text-sm text-rose-800">{errorMessage}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRunAnalysis}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-rose-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-rose-800 whitespace-nowrap shrink-0"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry Analysis
            </button>
          </div>
        </section>
      )}

      {/* Top Two Metric Cards: Readiness Score + Plan Progress */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Readiness Score Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Readiness Score
            </h2>
            {isLoading ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Analyzing
              </span>
            ) : (
              tier && (
                <span className={`text-xs font-semibold ${tierTextClass}`}>
                  {tier.label}
                </span>
              )
            )}
          </div>

          {isLoading && !analysis ? (
            <div className="mt-5 space-y-3" aria-busy="true">
              <div className="h-9 w-24 rounded-lg bg-slate-200 animate-pulse" />
              <div className="h-4 w-full rounded bg-slate-100 animate-pulse" />
              <div className="h-4 w-4/5 rounded bg-slate-100 animate-pulse" />
            </div>
          ) : analysis && score !== null ? (
            <div className="mt-5 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-5">
              <div className="relative h-24 w-24 shrink-0">
                <svg
                  viewBox="0 0 100 100"
                  className="h-full w-full -rotate-90"
                  aria-hidden="true"
                >
                  <circle
                    cx="50"
                    cy="50"
                    r={ringRadius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="8"
                    className="text-slate-100"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r={ringRadius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    className={`${ringStrokeClass} transition-all duration-500`}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span
                    data-testid="dashboard-readiness-score"
                    className="font-display text-2xl font-bold text-slate-900 tabular-nums"
                  >
                    {score}
                  </span>
                  <span className="text-[11px] text-slate-400 tabular-nums">/ 100</span>
                </div>
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-sm leading-relaxed text-slate-700">
                  {analysis.readiness_reason}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigateTab('skill-gap')}
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                  Inspect {analysis.gaps.length} skill gaps
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              <div className="flex items-baseline gap-2">
                <span className="font-display text-3xl font-bold text-slate-300 tabular-nums">
                  --
                </span>
                <span className="text-sm text-slate-400 tabular-nums">/ 100</span>
              </div>
              <p className="text-sm leading-relaxed text-slate-600">
                Your readiness score will populate once your {profile.targetRole} diagnostic completes.
              </p>
              <button
                type="button"
                onClick={() => onNavigateTab('skill-gap')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
              >
                Open Skill Gap tab
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {/* Plan Progress Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 flex flex-col justify-between">
          <div>
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-display text-base font-semibold text-slate-900">
                14-Day Plan Progress
              </h2>
              <span
                data-testid="dashboard-plan-percentage"
                className="font-mono text-sm font-semibold text-slate-900 tabular-nums"
              >
                {progress.percentage}%
              </span>
            </div>

            <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-blue-600 transition-all duration-300"
                style={{ width: `${progress.percentage}%` }}
              />
            </div>

            {analysis && progress.totalCount > 0 ? (
              <div className="mt-4 grid grid-cols-3 gap-4 border-t border-slate-100 pt-4">
                <div>
                  <p className="text-xs text-slate-500">Completed</p>
                  <p className="mt-0.5 font-display text-lg font-bold text-slate-900 tabular-nums">
                    {progress.completedCount} / {progress.totalCount} days
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Time logged</p>
                  <p className="mt-0.5 font-display text-lg font-bold text-slate-900 tabular-nums">
                    {formatMinutes(progress.completedMinutes)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Remaining</p>
                  <p className="mt-0.5 font-display text-lg font-bold text-slate-900 tabular-nums">
                    {formatMinutes(progress.remainingMinutes)}
                  </p>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-600">
                Your 14-day preparation checklist will appear here once your diagnostic completes.
              </p>
            )}
          </div>

          {analysis && progress.totalCount > 0 && (
            <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
              <span>
                {analysis.strengths.length} core strengths identified
              </span>
              <button
                type="button"
                onClick={() => onNavigateTab('skill-gap')}
                className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:text-blue-700"
              >
                Open full checklist
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Next Best Action Card (Primary Focal Anchor) */}
      <section
        aria-labelledby="next-best-action-heading"
        className="rounded-2xl border border-slate-200 bg-white p-6"
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5 max-w-2xl">
            <p
              id="next-best-action-heading"
              className="text-xs font-semibold tracking-wide text-blue-600"
            >
              Next Best Action
            </p>
            <h2 className="font-display text-xl font-bold text-slate-900 text-balance">
              {nextAction.title}
            </h2>
            <p className="text-sm text-slate-600">
              {nextAction.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {nextAction.kind === 'plan-task' && nextAction.dayItem && (
              <>
                <button
                  type="button"
                  onClick={() => onToggleDay(nextAction.dayItem!.day)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap"
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Mark Day {nextAction.dayItem.day} Complete
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('skill-gap')}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
                >
                  View Plan
                </button>
              </>
            )}

            {nextAction.kind === 'generate-analysis' && (
              <button
                type="button"
                onClick={onRunAnalysis}
                disabled={isLoading}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Generating Plan...
                  </>
                ) : (
                  <>
                    <Compass className="h-4 w-4" aria-hidden="true" />
                    Generate Skill Gap &amp; Plan
                  </>
                )}
              </button>
            )}

            {nextAction.kind === 'all-complete' && (
              <button
                type="button"
                onClick={onRunAnalysis}
                disabled={isLoading}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
              >
                <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
                {isLoading ? 'Regenerating...' : 'Regenerate Roadmap'}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Application Tracker Status */}
      <section
        aria-labelledby="tracker-status-heading"
        className="rounded-2xl border border-slate-200 bg-white p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <Briefcase className="h-4 w-4 text-slate-500" aria-hidden="true" />
            <div>
              <h2
                id="tracker-status-heading"
                className="font-display text-base font-semibold text-slate-900"
              >
                Application Tracker
              </h2>
              <p className="text-xs text-slate-500 tabular-nums">
                {trackerSummary.totalTracked === 0
                  ? 'No opportunities tracked yet'
                  : `${trackerSummary.activeCount} active across ${trackerSummary.totalTracked} tracked`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigateTab('opportunities')}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 whitespace-nowrap"
            >
              Discover
            </button>
            <button
              type="button"
              onClick={onOpenTracker}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap"
            >
              Open Tracker
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {TRACKER_COLUMNS.map((column) => (
            <div
              key={column}
              data-testid={`dashboard-tracker-${column.toLowerCase()}`}
              className="rounded-xl border border-slate-100 bg-slate-50/75 px-3.5 py-2.5"
            >
              <p className="text-xs text-slate-500">{column}</p>
              <p className="mt-0.5 font-display text-xl font-bold text-slate-900 tabular-nums">
                {trackerSummary.countsByColumn[column]}
              </p>
            </div>
          ))}
        </div>

        {trackerSummary.dueSoonItems.length > 0 ? (
          <div className="mt-4 border-t border-slate-100 pt-4">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold text-amber-800">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Due within 7 days ({trackerSummary.dueSoonItems.length})
            </h3>
            <ul className="mt-2.5 divide-y divide-slate-100">
              {trackerSummary.dueSoonItems.slice(0, 3).map(({ tracked, deadlineStatus, reminderStatus }) => {
                const detailLabel = deadlineStatus.isDueSoon
                  ? `Deadline: ${deadlineStatus.label}`
                  : `Reminder: ${reminderStatus.label}`;
                return (
                  <li
                    key={tracked.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-slate-900">
                        {tracked.opportunity.title}
                      </span>
                      <span aria-hidden="true" className="mx-1.5 text-slate-300">·</span>
                      <span className="text-slate-600">{tracked.opportunity.organization}</span>
                      <span aria-hidden="true" className="mx-1.5 text-slate-300">·</span>
                      <span className="text-xs font-medium text-slate-500">{tracked.column}</span>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800 tabular-nums">
                      {detailLabel} · Due soon
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : (
          trackerSummary.totalTracked === 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <p className="text-xs text-slate-600">
                Track internships, jobs, and hackathons to follow deadlines and interview stages here.
              </p>
              <button
                type="button"
                onClick={() => onNavigateTab('opportunities')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
              >
                Browse matched opportunities
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )
        )}
      </section>

      {/* Grounded Profile Context */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Your Active Profile Summary
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {profile.degreeBranch}
            </p>
          </div>
          <button
            type="button"
            onClick={onEditProfile}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap"
          >
            Edit profile
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <h3 className="text-xs font-semibold text-slate-500">
              Current Skills ({profile.currentSkills.length})
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-800">
              {profile.currentSkills.join(' · ')}
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-slate-500">
              Projects ({profile.projects.length})
            </h3>
            <ul className="mt-2 space-y-2">
              {profile.projects.map((proj) => (
                <li key={proj.id} className="text-sm text-slate-700">
                  <span className="font-semibold text-slate-900">{proj.title}</span>
                  <span aria-hidden="true" className="mx-1.5 text-slate-300">—</span>
                  <span>{proj.description}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
