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

  return (
    <div className="space-y-8">
      {/* Grounded Header */}
      <section className="flex flex-col gap-2 border-b border-[#DCE4E7] pb-5 sm:flex-row sm:items-baseline sm:justify-between">
        <h1 className="font-display text-3xl font-bold leading-tight text-[#0F172A] sm:text-[34px] text-balance">
          {profile.name} — {profile.targetRole}
        </h1>
        <p className="text-[13px] font-medium text-[#334155]">
          {COMPANY_TYPE_LABELS[profile.targetCompanyType]}
          <span aria-hidden="true" className="mx-2 text-[#CBD5E1]">·</span>
          {profile.graduationMonth} {profile.graduationYear}
          <span aria-hidden="true" className="mx-2 text-[#CBD5E1]">·</span>
          <span className="text-[#0F766E] tabular-nums">{profile.hoursPerWeek} hrs/week</span>
        </p>
      </section>

      {/* Error Banner */}
      {errorMessage && !isLoading && (
        <section
          role="alert"
          className="rounded-md border border-[#CBD5E1] bg-white p-4"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#0F172A]" aria-hidden="true" />
              <div>
                <h2 className="font-display text-sm font-semibold text-[#0F172A]">
                  Couldn&apos;t load readiness score and skill gap
                </h2>
                <p className="mt-0.5 text-[13px] text-[#334155]">{errorMessage}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRunAnalysis}
              className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-md bg-[#0F766E] px-3.5 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#0D5D57] whitespace-nowrap shrink-0"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry Analysis
            </button>
          </div>
        </section>
      )}

      {/* Band 1: Asymmetric Hero Split — Clean White Next Action (7 cols) + Mineral Teal Readiness Block (5 cols) */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
        {/* Next Best Action */}
        <div
          aria-labelledby="next-best-action-heading"
          className="flex flex-col justify-between gap-6 rounded-lg border border-[#DCE4E7] bg-white p-6 sm:p-7 lg:col-span-7"
        >
          <div className="space-y-2.5">
            <p
              id="next-best-action-heading"
              className="text-[13px] font-semibold text-[#0F766E]"
            >
              Next best action
            </p>
            <h2 className="font-display text-2xl font-bold leading-snug text-[#0F172A] sm:text-[28px] text-balance">
              {nextAction.title}
            </h2>
            <p className="max-w-xl text-[15px] leading-relaxed text-[#334155]">
              {nextAction.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {nextAction.kind === 'plan-task' && nextAction.dayItem && (
              <>
                <button
                  type="button"
                  onClick={() => onToggleDay(nextAction.dayItem!.day)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#0F766E] px-5 py-2.5 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#0D5D57] whitespace-nowrap"
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Mark Day {nextAction.dayItem.day} Complete
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('skill-gap')}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-4 py-2.5 text-[13.5px] font-medium text-[#0F172A] transition-colors hover:bg-[#F4F7F8] whitespace-nowrap"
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
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#0F766E] px-5 py-2.5 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#0D5D57] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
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
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#0F766E] px-5 py-2.5 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#0D5D57] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
              >
                <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
                {isLoading ? 'Regenerating...' : 'Regenerate Roadmap'}
              </button>
            )}
          </div>
        </div>

        {/* Readiness Score */}
        <div className="flex flex-col justify-between rounded-lg border border-[#BDD9D4] bg-[#EAF4F2] p-6 sm:p-7 lg:col-span-5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-[13px] font-semibold text-[#0F4C46]">
              Role readiness
            </h2>
            {isLoading ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Analyzing
              </span>
            ) : (
              tier && (
                <span className="text-xs font-medium text-[#334155]">
                  {tier.label}
                </span>
              )
            )}
          </div>

          {isLoading && !analysis ? (
            <div className="my-5 space-y-3" aria-busy="true">
              <div className="h-11 w-28 rounded bg-[#CFE4E0] animate-pulse" />
              <div className="h-4 w-full rounded bg-[#DCEEEB] animate-pulse" />
              <div className="h-4 w-4/5 rounded bg-[#DCEEEB] animate-pulse" />
            </div>
          ) : analysis && score !== null ? (
            <div className="my-4 space-y-3">
              <div className="flex items-baseline gap-1.5">
                <span
                  data-testid="dashboard-readiness-score"
                  className="font-display text-5xl font-bold leading-none text-[#0F766E] tabular-nums"
                >
                  {score}
                </span>
                <span className="text-base font-medium text-[#334155] tabular-nums">/ 100</span>
              </div>
              <p className="text-[13.5px] leading-relaxed text-[#334155]">
                {analysis.readiness_reason}
              </p>
            </div>
          ) : (
            <div className="my-4 space-y-2.5">
              <div className="flex items-baseline gap-1.5">
                <span className="font-display text-5xl font-bold leading-none text-[#334155] tabular-nums">
                  --
                </span>
                <span className="text-base text-[#334155] tabular-nums">/ 100</span>
              </div>
              <p className="text-[13.5px] leading-relaxed text-[#334155]">
                Score populates once your {profile.targetRole} diagnostic completes.
              </p>
            </div>
          )}

          <div className="border-t border-[#C6DFDA] pt-3">
            <button
              type="button"
              onClick={() => onNavigateTab('skill-gap')}
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0F766E] hover:text-[#0D5D57]"
            >
              {analysis ? `Inspect ${analysis.gaps.length} skill gaps` : 'Open Skill Gap tab'}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Band 2: Operational Flow on clean #FFFFFF panels (7 / 5 split) */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Application Pipeline */}
        <section
          aria-labelledby="tracker-status-heading"
          className="space-y-4 rounded-lg border border-[#DCE4E7] bg-white p-6 lg:col-span-7"
        >
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <h2
                  id="tracker-status-heading"
                  className="font-display text-lg font-bold text-[#0F172A]"
                >
                  Application pipeline
                </h2>
                <p className="mt-0.5 text-[13px] text-[#334155] tabular-nums">
                  {trackerSummary.totalTracked === 0
                    ? 'No opportunities tracked yet'
                    : `${trackerSummary.totalTracked} tracked`}
                </p>
              </div>

              <button
                type="button"
                onClick={onOpenTracker}
                className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#0F766E] hover:text-[#0D5D57] whitespace-nowrap"
              >
                Open Tracker
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {/* Clean stage strip with subtle highlight on active counts */}
            <div className="mt-4 grid grid-cols-2 border-y border-[#E2E8F0] sm:grid-cols-5 sm:divide-x sm:divide-[#E2E8F0]">
              {TRACKER_COLUMNS.map((column, idx) => {
                const count = trackerSummary.countsByColumn[column];
                const isPositiveActive =
                  count > 0 && (column === 'Applied' || column === 'Interview' || column === 'Offer');
                return (
                  <div
                    key={column}
                    data-testid={`dashboard-tracker-${column.toLowerCase()}`}
                    className={`py-3.5 sm:px-3.5 sm:first:pl-0 ${
                      idx < 4 ? 'border-b border-[#E2E8F0] sm:border-b-0' : 'col-span-2 sm:col-span-1'
                    } ${idx % 2 === 0 && idx < 4 ? 'border-r border-[#E2E8F0] pr-3 sm:border-r-0' : 'pl-3 sm:pl-3.5'} ${
                      idx === 4 ? 'pl-0 sm:pl-3.5' : ''
                    }`}
                  >
                    <p className="truncate text-xs font-medium text-[#334155]">{column}</p>
                    <p
                      className={`mt-1 font-display text-2xl font-bold tabular-nums ${
                        isPositiveActive ? 'text-[#0F766E]' : 'text-[#0F172A]'
                      }`}
                    >
                      {count}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            {trackerSummary.dueSoonItems.length > 0 ? (
              <div className="rounded-md border border-[#FDE68A] bg-[#FFFBEB] p-3.5">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#B45309]">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  Due within 7 days ({trackerSummary.dueSoonItems.length})
                </h3>
                <ul className="mt-2 divide-y divide-[#FDE68A]/70">
                  {trackerSummary.dueSoonItems
                    .slice(0, 3)
                    .map(({ tracked, deadlineStatus, reminderStatus }) => {
                      const detailLabel = deadlineStatus.isDueSoon
                        ? `Deadline: ${deadlineStatus.label}`
                        : `Reminder: ${reminderStatus.label}`;
                      return (
                        <li
                          key={tracked.id}
                          className="flex flex-wrap items-baseline justify-between gap-2 py-2 first:pt-1 last:pb-0 text-[13px]"
                        >
                          <div className="min-w-0">
                            <span className="font-semibold text-[#0F172A]">
                              {tracked.opportunity.title}
                            </span>
                            <span aria-hidden="true" className="mx-1.5 text-[#CBD5E1]">·</span>
                            <span className="text-[#334155]">
                              {tracked.opportunity.organization}
                            </span>
                            <span aria-hidden="true" className="mx-1.5 text-[#CBD5E1]">·</span>
                            <span className="text-xs text-[#334155]">{tracked.column}</span>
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
                <p className="text-[13px] text-[#334155]">
                  Track internships, jobs, and hackathons to follow deadlines and interview stages.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigateTab('opportunities')}
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0F766E] hover:text-[#0D5D57]"
                >
                  Browse opportunities
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <p className="text-[13px] text-[#334155]">
                No upcoming deadlines or reminders within the next 7 days.
              </p>
            )}
          </div>
        </section>

        {/* 14-Day Sprint Progress Ledger */}
        <section className="rounded-lg border border-[#DCE4E7] bg-white p-6 lg:col-span-5">
          <div>
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                14-Day sprint
              </h2>
              <span
                data-testid="dashboard-plan-percentage"
                className="font-display text-2xl font-bold text-[#0F766E] tabular-nums"
              >
                {progress.percentage}%
              </span>
            </div>

            <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-[#DCEAE8]">
              <div
                className="h-full bg-[#0F766E] transition-all duration-300"
                style={{ width: `${progress.percentage}%` }}
              />
            </div>

            {analysis && progress.totalCount > 0 ? (
              <dl className="mt-5 divide-y divide-[#F1F5F9] border-t border-[#E2E8F0] text-[13.5px]">
                <div className="flex items-baseline justify-between py-2.5">
                  <dt className="text-[#334155]">Days completed</dt>
                  <dd className="font-semibold text-[#0F172A] tabular-nums">
                    {progress.completedCount} / {progress.totalCount}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between py-2.5">
                  <dt className="text-[#334155]">Time logged</dt>
                  <dd className="font-semibold text-[#0F172A] tabular-nums">
                    {formatMinutes(progress.completedMinutes)}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between py-2.5">
                  <dt className="text-[#334155]">Remaining</dt>
                  <dd className="font-semibold text-[#0F172A] tabular-nums">
                    {formatMinutes(progress.remainingMinutes)}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="mt-4 text-[13.5px] leading-relaxed text-[#334155]">
                Your 14-day preparation checklist will appear here once your diagnostic completes.
              </p>
            )}
          </div>

          {analysis && progress.totalCount > 0 && (
            <div className="mt-4 border-t border-[#E2E8F0] pt-3">
              <button
                type="button"
                onClick={() => onNavigateTab('skill-gap')}
                className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#0F766E] hover:text-[#0D5D57]"
              >
                Open checklist
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </section>
      </section>

      {/* Band 3: Profile Reference Strip */}
      <section className="border-t border-[#DCE4E7] pt-7">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              Active profile context
            </h2>
            <span className="text-[13px] text-[#334155]">{profile.degreeBranch}</span>
          </div>
          <button
            type="button"
            onClick={onEditProfile}
            className="text-[13px] font-semibold text-[#0F766E] hover:text-[#0D5D57] whitespace-nowrap"
          >
            Edit profile
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h3 className="text-xs font-semibold text-[#334155]">
              Skills ({profile.currentSkills.length})
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#0F172A]">
              {profile.currentSkills.join(' · ')}
            </p>
          </div>

          <div className="lg:col-span-7">
            <h3 className="text-xs font-semibold text-[#334155]">
              Projects ({profile.projects.length})
            </h3>
            <ul className="mt-1.5 divide-y divide-[#E2E8F0]">
              {profile.projects.map((proj) => (
                <li key={proj.id} className="py-2 first:pt-0 last:pb-0 text-sm text-[#334155]">
                  <span className="font-semibold text-[#0F172A]">{proj.title}</span>
                  <span aria-hidden="true" className="mx-1.5 text-[#CBD5E1]">—</span>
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
