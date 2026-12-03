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

  const tierTextClass =
    tier?.tone === 'high'
      ? 'text-[#0D665F]'
      : tier?.tone === 'medium'
        ? 'text-[#B45309]'
        : 'text-[#B91C1C]';

  return (
    <div className="space-y-9">
      {/* Grounded Header directly on white canvas */}
      <section className="flex flex-col gap-2 border-b border-[#E5E7EB] pb-5 sm:flex-row sm:items-baseline sm:justify-between">
        <h1 className="font-display text-3xl font-bold leading-tight text-[#111318] sm:text-[34px] text-balance">
          {profile.name} — {profile.targetRole}
        </h1>
        <p className="text-[13px] text-[#4B5563]">
          {COMPANY_TYPE_LABELS[profile.targetCompanyType]}
          <span aria-hidden="true" className="mx-2 text-[#D1D5DB]">·</span>
          {profile.graduationMonth} {profile.graduationYear}
          <span aria-hidden="true" className="mx-2 text-[#D1D5DB]">·</span>
          <span className="tabular-nums">{profile.hoursPerWeek} hrs/week</span>
        </p>
      </section>

      {/* Error Banner */}
      {errorMessage && !isLoading && (
        <section
          role="alert"
          className="rounded-md border border-[#FECACA] bg-[#FEF2F2] p-4"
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

      {/* Band 1: Asymmetric Hero Split — Open Next Step (7 cols) + Tinted Readiness Block (5 cols) */}
      <section className="grid grid-cols-1 gap-8 border-b border-[#E5E7EB] pb-9 lg:grid-cols-12 lg:items-stretch">
        {/* Next Best Action (open canvas, dominant typographic focus) */}
        <div
          aria-labelledby="next-best-action-heading"
          className="flex flex-col justify-between gap-6 lg:col-span-7 lg:py-2"
        >
          <div className="space-y-2.5">
            <p
              id="next-best-action-heading"
              className="text-[13px] font-semibold text-[#0D665F]"
            >
              Next best action
            </p>
            <h2 className="font-display text-2xl font-bold leading-snug text-[#111318] sm:text-[28px] text-balance">
              {nextAction.title}
            </h2>
            <p className="max-w-xl text-[15px] leading-relaxed text-[#4B5563]">
              {nextAction.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {nextAction.kind === 'plan-task' && nextAction.dayItem && (
              <>
                <button
                  type="button"
                  onClick={() => onToggleDay(nextAction.dayItem!.day)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#111318] px-5 py-2.5 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#272B35] whitespace-nowrap"
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Mark Day {nextAction.dayItem.day} Complete
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('skill-gap')}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[#D1D5DB] bg-white px-4 py-2.5 text-[13.5px] font-medium text-[#111318] transition-colors hover:bg-[#F7F8FA] whitespace-nowrap"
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
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#111318] px-5 py-2.5 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#272B35] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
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
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#111318] px-5 py-2.5 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#272B35] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
              >
                <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
                {isLoading ? 'Regenerating...' : 'Regenerate Roadmap'}
              </button>
            )}
          </div>
        </div>

        {/* Readiness Score (sole subtle surface container in hero for clear figure-ground contrast) */}
        <div className="flex flex-col justify-between rounded-md border border-[#E5E7EB] bg-[#F7F8FA] p-6 lg:col-span-5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-[13px] font-semibold text-[#4B5563]">
              Role readiness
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
            <div className="my-5 space-y-3" aria-busy="true">
              <div className="h-11 w-28 rounded bg-[#E5E7EB] animate-pulse" />
              <div className="h-4 w-full rounded bg-[#ECEEF2] animate-pulse" />
              <div className="h-4 w-4/5 rounded bg-[#ECEEF2] animate-pulse" />
            </div>
          ) : analysis && score !== null ? (
            <div className="my-4 space-y-3">
              <div className="flex items-baseline gap-1.5">
                <span
                  data-testid="dashboard-readiness-score"
                  className="font-display text-5xl font-bold leading-none text-[#111318] tabular-nums"
                >
                  {score}
                </span>
                <span className="text-base font-medium text-[#4B5563] tabular-nums">/ 100</span>
              </div>
              <p className="text-[13.5px] leading-relaxed text-[#4B5563]">
                {analysis.readiness_reason}
              </p>
            </div>
          ) : (
            <div className="my-4 space-y-2.5">
              <div className="flex items-baseline gap-1.5">
                <span className="font-display text-5xl font-bold leading-none text-[#9CA3AF] tabular-nums">
                  --
                </span>
                <span className="text-base text-[#6B7280] tabular-nums">/ 100</span>
              </div>
              <p className="text-[13.5px] leading-relaxed text-[#4B5563]">
                Score populates once your {profile.targetRole} diagnostic completes.
              </p>
            </div>
          )}

          <div className="border-t border-[#E5E7EB] pt-3">
            <button
              type="button"
              onClick={() => onNavigateTab('skill-gap')}
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0D665F] hover:text-[#094D47]"
            >
              {analysis ? `Inspect ${analysis.gaps.length} skill gaps` : 'Open Skill Gap tab'}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Band 2: Operational Flow directly on canvas (7 / 5 split separated by vertical rule on desktop) */}
      <section className="grid grid-cols-1 gap-8 border-b border-[#E5E7EB] pb-9 lg:grid-cols-12 lg:gap-0">
        {/* Application Pipeline */}
        <section
          aria-labelledby="tracker-status-heading"
          className="flex flex-col justify-between lg:col-span-7 lg:border-r lg:border-[#E5E7EB] lg:pr-8"
        >
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <h2
                  id="tracker-status-heading"
                  className="font-display text-lg font-bold text-[#111318]"
                >
                  Application pipeline
                </h2>
                <p className="mt-0.5 text-[13px] text-[#4B5563] tabular-nums">
                  {trackerSummary.totalTracked === 0
                    ? 'No opportunities tracked yet'
                    : `${trackerSummary.activeCount} active across ${trackerSummary.totalTracked} tracked`}
                </p>
              </div>

              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigateTab('opportunities')}
                  className="text-[13px] font-medium text-[#4B5563] hover:text-[#111318] whitespace-nowrap"
                >
                  Discover
                </button>
                <button
                  type="button"
                  onClick={onOpenTracker}
                  className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#0D665F] hover:text-[#094D47] whitespace-nowrap"
                >
                  Open Tracker
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Clean open-canvas tabular stage strip */}
            <div className="mt-5 grid grid-cols-2 border-y border-[#E5E7EB] sm:grid-cols-5 sm:divide-x sm:divide-[#E5E7EB]">
              {TRACKER_COLUMNS.map((column, idx) => (
                <div
                  key={column}
                  data-testid={`dashboard-tracker-${column.toLowerCase()}`}
                  className={`py-3.5 sm:px-3.5 sm:first:pl-0 ${
                    idx < 4 ? 'border-b border-[#E5E7EB] sm:border-b-0' : 'col-span-2 sm:col-span-1'
                  } ${idx % 2 === 0 && idx < 4 ? 'border-r border-[#E5E7EB] pr-3 sm:border-r-0' : 'pl-3 sm:pl-3.5'} ${
                    idx === 4 ? 'pl-0 sm:pl-3.5' : ''
                  }`}
                >
                  <p className="truncate text-xs font-medium text-[#4B5563]">{column}</p>
                  <p className="mt-1 font-display text-2xl font-bold text-[#111318] tabular-nums">
                    {trackerSummary.countsByColumn[column]}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4">
            {trackerSummary.dueSoonItems.length > 0 ? (
              <div>
                <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#B45309]">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  Due within 7 days ({trackerSummary.dueSoonItems.length})
                </h3>
                <ul className="mt-2 divide-y divide-[#F3F4F6]">
                  {trackerSummary.dueSoonItems
                    .slice(0, 3)
                    .map(({ tracked, deadlineStatus, reminderStatus }) => {
                      const detailLabel = deadlineStatus.isDueSoon
                        ? `Deadline: ${deadlineStatus.label}`
                        : `Reminder: ${reminderStatus.label}`;
                      return (
                        <li
                          key={tracked.id}
                          className="flex flex-wrap items-baseline justify-between gap-2 py-2.5 first:pt-1 last:pb-0 text-[13px]"
                        >
                          <div className="min-w-0">
                            <span className="font-semibold text-[#111318]">
                              {tracked.opportunity.title}
                            </span>
                            <span aria-hidden="true" className="mx-1.5 text-[#D1D5DB]">·</span>
                            <span className="text-[#4B5563]">
                              {tracked.opportunity.organization}
                            </span>
                            <span aria-hidden="true" className="mx-1.5 text-[#D1D5DB]">·</span>
                            <span className="text-xs text-[#4B5563]">{tracked.column}</span>
                          </div>
                          <span className="text-xs font-semibold text-[#B45309] tabular-nums">
                            {detailLabel} · Due soon
                          </span>
                        </li>
                      );
                    })}
                </ul>
              </div>
            ) : trackerSummary.totalTracked === 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[13px] text-[#4B5563]">
                  Track internships, jobs, and hackathons to follow deadlines and interview stages.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigateTab('opportunities')}
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0D665F] hover:text-[#094D47]"
                >
                  Browse opportunities
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <p className="text-[13px] text-[#4B5563]">
                No upcoming deadlines or reminders within the next 7 days.
              </p>
            )}
          </div>
        </section>

        {/* 14-Day Sprint Progress Ledger */}
        <section className="flex flex-col justify-between lg:col-span-5 lg:pl-8">
          <div>
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-[#111318]">
                14-Day sprint
              </h2>
              <span
                data-testid="dashboard-plan-percentage"
                className="font-display text-2xl font-bold text-[#111318] tabular-nums"
              >
                {progress.percentage}%
              </span>
            </div>

            <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-[#ECEEF2]">
              <div
                className="h-full bg-[#0D665F] transition-all duration-300"
                style={{ width: `${progress.percentage}%` }}
              />
            </div>

            {analysis && progress.totalCount > 0 ? (
              <dl className="mt-5 divide-y divide-[#F3F4F6] border-t border-[#E5E7EB] text-[13.5px]">
                <div className="flex items-baseline justify-between py-2.5">
                  <dt className="text-[#4B5563]">Days completed</dt>
                  <dd className="font-semibold text-[#111318] tabular-nums">
                    {progress.completedCount} / {progress.totalCount}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between py-2.5">
                  <dt className="text-[#4B5563]">Time logged</dt>
                  <dd className="font-semibold text-[#111318] tabular-nums">
                    {formatMinutes(progress.completedMinutes)}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between py-2.5">
                  <dt className="text-[#4B5563]">Remaining</dt>
                  <dd className="font-semibold text-[#111318] tabular-nums">
                    {formatMinutes(progress.remainingMinutes)}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="mt-4 text-[13.5px] leading-relaxed text-[#4B5563]">
                Your 14-day preparation checklist will appear here once your diagnostic completes.
              </p>
            )}
          </div>

          {analysis && progress.totalCount > 0 && (
            <div className="mt-4 flex items-center justify-between border-t border-[#E5E7EB] pt-3 text-xs text-[#4B5563]">
              <span className="tabular-nums">
                {analysis.strengths.length} strengths noted
              </span>
              <button
                type="button"
                onClick={() => onNavigateTab('skill-gap')}
                className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#0D665F] hover:text-[#094D47]"
              >
                Open checklist
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </section>
      </section>

      {/* Band 3: Profile Reference Strip directly on canvas */}
      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
            <h2 className="font-display text-lg font-bold text-[#111318]">
              Active profile context
            </h2>
            <span className="text-[13px] text-[#4B5563]">{profile.degreeBranch}</span>
          </div>
          <button
            type="button"
            onClick={onEditProfile}
            className="text-[13px] font-semibold text-[#0D665F] hover:text-[#094D47] whitespace-nowrap"
          >
            Edit profile
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h3 className="text-xs font-semibold text-[#4B5563]">
              Skills ({profile.currentSkills.length})
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#111318]">
              {profile.currentSkills.join(' · ')}
            </p>
          </div>

          <div className="lg:col-span-7">
            <h3 className="text-xs font-semibold text-[#4B5563]">
              Projects ({profile.projects.length})
            </h3>
            <ul className="mt-1.5 divide-y divide-[#F3F4F6]">
              {profile.projects.map((proj) => (
                <li key={proj.id} className="py-2 first:pt-0 last:pb-0 text-sm text-[#4B5563]">
                  <span className="font-semibold text-[#111318]">{proj.title}</span>
                  <span aria-hidden="true" className="mx-1.5 text-[#D1D5DB]">—</span>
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
