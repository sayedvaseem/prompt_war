import { AlertCircle, ArrowRight, CheckCircle2, Clock, Compass, Loader2, RefreshCw } from 'lucide-react';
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

  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    score !== null ? ringCircumference - (score / 100) * ringCircumference : ringCircumference;

  const tierTextClass =
    tier?.tone === 'high'
      ? 'text-[#15803D]'
      : tier?.tone === 'medium'
        ? 'text-[#B45309]'
        : 'text-[#B91C1C]';

  const ringStrokeClass =
    tier?.tone === 'high'
      ? 'text-[#0D665F]'
      : tier?.tone === 'medium'
        ? 'text-[#D97706]'
        : 'text-[#B91C1C]';

  return (
    <div className="space-y-5">
      {/* Grounded Workspace Header (zero generic greeting) */}
      <section className="flex flex-col gap-1 border-b border-[#E4E6EB] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#6B7280]">
            Placement Overview · {profile.graduationMonth} {profile.graduationYear}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold leading-tight tracking-tight text-[#111318] sm:text-[28px] text-balance">
            {profile.name} — {profile.targetRole}
          </h1>
        </div>
        <p className="text-[13px] text-[#525866] sm:text-right">
          {COMPANY_TYPE_LABELS[profile.targetCompanyType]}
          <span aria-hidden="true" className="mx-2 text-[#D4D8E0]">/</span>
          <span className="font-mono tabular-nums">{profile.hoursPerWeek} hrs/wk</span>
        </p>
      </section>

      {/* Error Banner */}
      {errorMessage && !isLoading && (
        <section
          role="alert"
          className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B91C1C]" aria-hidden="true" />
              <div>
                <h2 className="font-display text-sm font-semibold text-[#7F1D1D]">
                  Couldn&apos;t load readiness score and skill gap
                </h2>
                <p className="mt-0.5 text-[13px] text-[#991B1B]">{errorMessage}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRunAnalysis}
              className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-md bg-[#B91C1C] px-3.5 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#991B1B] whitespace-nowrap shrink-0"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry Analysis
            </button>
          </div>
        </section>
      )}

      {/* Primary Focal Band: Next Best Action (7 cols) + Readiness Score (5 cols) */}
      <section className="grid grid-cols-1 divide-y divide-[#E4E6EB] rounded-lg border border-[#E4E6EB] bg-white lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        {/* Next Best Action */}
        <div
          aria-labelledby="next-best-action-heading"
          className="flex flex-col justify-between gap-5 p-5 sm:p-6 lg:col-span-7"
        >
          <div className="space-y-2">
            <p
              id="next-best-action-heading"
              className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#0D665F]"
            >
              Next Best Action
            </p>
            <h2 className="font-display text-xl font-bold leading-snug text-[#111318] sm:text-[22px] text-balance">
              {nextAction.title}
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-[#525866]">
              {nextAction.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {nextAction.kind === 'plan-task' && nextAction.dayItem && (
              <>
                <button
                  type="button"
                  onClick={() => onToggleDay(nextAction.dayItem!.day)}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-md bg-[#111318] px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#272B35] whitespace-nowrap"
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Mark Day {nextAction.dayItem.day} Complete
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('skill-gap')}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-md border border-[#D4D8E0] bg-white px-3.5 py-2 text-[13px] font-medium text-[#111318] transition-colors hover:bg-[#F6F7F8] whitespace-nowrap"
                >
                  View 14-day plan
                </button>
              </>
            )}

            {nextAction.kind === 'generate-analysis' && (
              <button
                type="button"
                onClick={onRunAnalysis}
                disabled={isLoading}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-md bg-[#111318] px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#272B35] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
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
                className="inline-flex min-h-[42px] items-center gap-2 rounded-md bg-[#111318] px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#272B35] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
              >
                <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
                {isLoading ? 'Regenerating...' : 'Regenerate Roadmap'}
              </button>
            )}
          </div>
        </div>

        {/* Readiness Score */}
        <div className="flex flex-col justify-between p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6B7280]">
              Role Readiness
            </h2>
            {isLoading ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D665F]">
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
            <div className="mt-4 space-y-3" aria-busy="true">
              <div className="h-9 w-24 rounded bg-[#EFF1F3] animate-pulse" />
              <div className="h-4 w-full rounded bg-[#F6F7F8] animate-pulse" />
              <div className="h-4 w-4/5 rounded bg-[#F6F7F8] animate-pulse" />
            </div>
          ) : analysis && score !== null ? (
            <div className="mt-4 flex items-center gap-5">
              <div className="relative h-[88px] w-[88px] shrink-0">
                <svg
                  viewBox="0 0 92 92"
                  className="h-full w-full -rotate-90"
                  aria-hidden="true"
                >
                  <circle
                    cx="46"
                    cy="46"
                    r={ringRadius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="6"
                    className="text-[#EFF1F3]"
                  />
                  <circle
                    cx="46"
                    cy="46"
                    r={ringRadius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="6"
                    strokeLinecap="butt"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    className={`${ringStrokeClass} transition-all duration-500`}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span
                    data-testid="dashboard-readiness-score"
                    className="font-display text-2xl font-bold leading-none text-[#111318] tabular-nums"
                  >
                    {score}
                  </span>
                  <span className="mt-0.5 font-mono text-[10px] text-[#6B7280] tabular-nums">
                    / 100
                  </span>
                </div>
              </div>

              <div className="min-w-0 flex-1 space-y-2.5">
                <p className="text-[13px] leading-relaxed text-[#525866]">
                  {analysis.readiness_reason}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigateTab('skill-gap')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D665F] hover:text-[#094D47]"
                >
                  Inspect {analysis.gaps.length} skill gaps
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-4 space-y-2.5">
              <div className="flex items-baseline gap-1.5">
                <span className="font-display text-3xl font-bold text-[#9CA3AF] tabular-nums">
                  --
                </span>
                <span className="font-mono text-xs text-[#9CA3AF] tabular-nums">/ 100</span>
              </div>
              <p className="text-[13px] leading-relaxed text-[#525866]">
                Score populates once your {profile.targetRole} diagnostic completes.
              </p>
              <button
                type="button"
                onClick={() => onNavigateTab('skill-gap')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D665F] hover:text-[#094D47]"
              >
                Open Skill Gap tab
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Secondary Asymmetric Split: Application Pipeline (7 cols) + 14-Day Plan Ledger (5 cols) */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Application Pipeline */}
        <section
          aria-labelledby="tracker-status-heading"
          className="rounded-lg border border-[#E4E6EB] bg-white lg:col-span-7 flex flex-col"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div>
              <h2
                id="tracker-status-heading"
                className="font-display text-[15px] font-semibold text-[#111318]"
              >
                Application Pipeline
              </h2>
              <p className="mt-0.5 text-xs text-[#6B7280] tabular-nums">
                {trackerSummary.totalTracked === 0
                  ? 'No opportunities tracked yet'
                  : `${trackerSummary.activeCount} active across ${trackerSummary.totalTracked} tracked`}
              </p>
            </div>

            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigateTab('opportunities')}
                className="text-xs font-medium text-[#525866] hover:text-[#111318] whitespace-nowrap"
              >
                Discover
              </button>
              <button
                type="button"
                onClick={onOpenTracker}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D665F] hover:text-[#094D47] whitespace-nowrap"
              >
                Open Tracker
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Flat 5-Stage Hairline Strip (responsive on mobile, 5-col on sm+) */}
          <div className="grid grid-cols-2 border-y border-[#E4E6EB] bg-[#FAFAFB] sm:grid-cols-5 sm:divide-x sm:divide-[#E4E6EB]">
            {TRACKER_COLUMNS.map((column, idx) => (
              <div
                key={column}
                data-testid={`dashboard-tracker-${column.toLowerCase()}`}
                className={`px-4 py-3 ${
                  idx < 4 ? 'border-b border-[#E4E6EB] sm:border-b-0' : 'col-span-2 sm:col-span-1'
                } ${idx % 2 === 0 && idx < 4 ? 'border-r border-[#E4E6EB] sm:border-r-0' : ''}`}
              >
                <p className="truncate text-[11px] font-medium text-[#6B7280]">{column}</p>
                <p className="mt-0.5 font-mono text-lg font-semibold text-[#111318] tabular-nums">
                  {trackerSummary.countsByColumn[column]}
                </p>
              </div>
            ))}
          </div>

          {/* Due Soon Ledger or Empty Action */}
          <div className="flex-1 px-5 py-4">
            {trackerSummary.dueSoonItems.length > 0 ? (
              <div>
                <h3 className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.05em] text-[#B45309]">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  Due within 7 days ({trackerSummary.dueSoonItems.length})
                </h3>
                <ul className="mt-2 divide-y divide-[#EFF1F3]">
                  {trackerSummary.dueSoonItems
                    .slice(0, 3)
                    .map(({ tracked, deadlineStatus, reminderStatus }) => {
                      const detailLabel = deadlineStatus.isDueSoon
                        ? `Deadline: ${deadlineStatus.label}`
                        : `Reminder: ${reminderStatus.label}`;
                      return (
                        <li
                          key={tracked.id}
                          className="flex flex-wrap items-baseline justify-between gap-2 py-2.5 first:pt-1.5 last:pb-0 text-[13px]"
                        >
                          <div className="min-w-0">
                            <span className="font-semibold text-[#111318]">
                              {tracked.opportunity.title}
                            </span>
                            <span aria-hidden="true" className="mx-1.5 text-[#D4D8E0]">·</span>
                            <span className="text-[#525866]">
                              {tracked.opportunity.organization}
                            </span>
                            <span aria-hidden="true" className="mx-1.5 text-[#D4D8E0]">·</span>
                            <span className="text-xs text-[#6B7280]">{tracked.column}</span>
                          </div>
                          <span className="font-mono text-xs font-semibold text-[#B45309] tabular-nums">
                            {detailLabel} · Due soon
                          </span>
                        </li>
                      );
                    })}
                </ul>
              </div>
            ) : trackerSummary.totalTracked === 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#525866]">
                  Track internships, jobs, and hackathons to follow deadlines and interview stages.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigateTab('opportunities')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D665F] hover:text-[#094D47]"
                >
                  Browse opportunities
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <p className="text-xs text-[#6B7280]">
                No upcoming deadlines or reminders within the next 7 days.
              </p>
            )}
          </div>
        </section>

        {/* 14-Day Plan Progress Ledger */}
        <section className="rounded-lg border border-[#E4E6EB] bg-white p-5 lg:col-span-5 flex flex-col justify-between">
          <div>
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-display text-[15px] font-semibold text-[#111318]">
                14-Day Sprint
              </h2>
              <span
                data-testid="dashboard-plan-percentage"
                className="font-mono text-xl font-bold text-[#111318] tabular-nums"
              >
                {progress.percentage}%
              </span>
            </div>

            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#EFF1F3]">
              <div
                className="h-full bg-[#0D665F] transition-all duration-300"
                style={{ width: `${progress.percentage}%` }}
              />
            </div>

            {analysis && progress.totalCount > 0 ? (
              <dl className="mt-4 divide-y divide-[#EFF1F3] border-t border-[#EFF1F3] text-[13px]">
                <div className="flex items-baseline justify-between py-2.5">
                  <dt className="text-[#525866]">Days completed</dt>
                  <dd className="font-mono font-semibold text-[#111318] tabular-nums">
                    {progress.completedCount} / {progress.totalCount}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between py-2.5">
                  <dt className="text-[#525866]">Time logged</dt>
                  <dd className="font-mono font-semibold text-[#111318] tabular-nums">
                    {formatMinutes(progress.completedMinutes)}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between py-2.5">
                  <dt className="text-[#525866]">Remaining</dt>
                  <dd className="font-mono font-semibold text-[#111318] tabular-nums">
                    {formatMinutes(progress.remainingMinutes)}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="mt-4 text-[13px] leading-relaxed text-[#525866]">
                Your 14-day preparation checklist will appear here once your diagnostic completes.
              </p>
            )}
          </div>

          {analysis && progress.totalCount > 0 && (
            <div className="mt-3 flex items-center justify-between border-t border-[#EFF1F3] pt-3 text-xs text-[#6B7280]">
              <span className="tabular-nums">
                {analysis.strengths.length} strengths noted
              </span>
              <button
                type="button"
                onClick={() => onNavigateTab('skill-gap')}
                className="inline-flex items-center gap-1 font-semibold text-[#0D665F] hover:text-[#094D47]"
              >
                Open checklist
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </section>
      </section>

      {/* Active Profile Grounded Ledger */}
      <section className="rounded-lg border border-[#E4E6EB] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E6EB] px-5 py-3.5">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <h2 className="font-display text-[15px] font-semibold text-[#111318]">
              Active Profile Context
            </h2>
            <span className="text-xs text-[#6B7280]">{profile.degreeBranch}</span>
          </div>
          <button
            type="button"
            onClick={onEditProfile}
            className="text-xs font-semibold text-[#0D665F] hover:text-[#094D47] whitespace-nowrap"
          >
            Edit profile
          </button>
        </div>

        <div className="grid grid-cols-1 divide-y divide-[#EFF1F3] md:grid-cols-12 md:divide-x md:divide-y-0">
          <div className="p-5 md:col-span-5">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.05em] text-[#6B7280]">
              Skills ({profile.currentSkills.length})
            </h3>
            <p className="mt-2 text-[13px] leading-relaxed text-[#111318]">
              {profile.currentSkills.join(' · ')}
            </p>
          </div>

          <div className="p-5 md:col-span-7">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.05em] text-[#6B7280]">
              Projects ({profile.projects.length})
            </h3>
            <ul className="mt-2 divide-y divide-[#EFF1F3]">
              {profile.projects.map((proj) => (
                <li key={proj.id} className="py-2 first:pt-0 last:pb-0 text-[13px] text-[#525866]">
                  <span className="font-semibold text-[#111318]">{proj.title}</span>
                  <span aria-hidden="true" className="mx-1.5 text-[#D4D8E0]">—</span>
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
