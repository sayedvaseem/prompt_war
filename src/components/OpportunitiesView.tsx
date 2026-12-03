import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  BookmarkCheck,
  Calendar,
  Clock,
  ExternalLink,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import type {
  OpportunityType,
  RankedOpportunity,
  StudentProfile,
  TrackedOpportunity,
  TrackerColumn,
} from '../types/career';
import {
  filterOpportunitiesByType,
  getDeadlineStatus,
  OPPORTUNITY_TYPE_LABELS,
  TRACKER_COLUMNS,
} from '../utils/careerLogic';

interface OpportunitiesViewProps {
  profile: StudentProfile;
  opportunities: RankedOpportunity[];
  opportunitiesSource: 'google-search' | 'fallback' | null;
  groundingLinks: Array<{ title: string; uri: string }>;
  trackedOpportunities: TrackedOpportunity[];
  isLoading: boolean;
  errorMessage: string | null;
  onRefresh: () => void;
  onTrack: (opportunity: RankedOpportunity) => void;
  onMoveColumn: (id: string, column: TrackerColumn) => void;
  onUpdateNote: (id: string, note: string) => void;
  onUpdateReminder: (id: string, reminderDate: string) => void;
  onRemoveTracked: (id: string) => void;
  initialSubView?: 'discover' | 'tracker';
}

type TypeFilter = 'all' | OpportunityType;

const FILTER_OPTIONS: Array<{ id: TypeFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'internship', label: 'Internship' },
  { id: 'job', label: 'Job' },
  { id: 'hackathon', label: 'Hackathon' },
];

export function OpportunitiesView({
  profile,
  opportunities,
  opportunitiesSource,
  groundingLinks,
  trackedOpportunities,
  isLoading,
  errorMessage,
  onRefresh,
  onTrack,
  onMoveColumn,
  onUpdateNote,
  onUpdateReminder,
  onRemoveTracked,
  initialSubView = 'discover',
}: OpportunitiesViewProps) {
  const [subView, setSubView] = useState<'discover' | 'tracker'>(initialSubView);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');

  const trackedById = useMemo(() => {
    const map = new Map<string, TrackedOpportunity>();
    for (const item of trackedOpportunities) {
      map.set(item.id, item);
    }
    return map;
  }, [trackedOpportunities]);

  const countsByType = useMemo(() => {
    const counts: Record<TypeFilter, number> = {
      all: opportunities.length,
      internship: 0,
      job: 0,
      hackathon: 0,
    };
    for (const item of opportunities) {
      counts[item.type] += 1;
    }
    return counts;
  }, [opportunities]);

  const filteredOpportunities = useMemo(
    () => filterOpportunitiesByType(opportunities, typeFilter),
    [opportunities, typeFilter]
  );

  const groupedTracked = useMemo(() => {
    const groups: Record<TrackerColumn, TrackedOpportunity[]> = {
      Saved: [],
      Applied: [],
      Interview: [],
      Offer: [],
      Rejected: [],
    };
    for (const item of trackedOpportunities) {
      groups[item.column].push(item);
    }
    return groups;
  }, [trackedOpportunities]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
            Opportunities &amp; Tracker
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Ranked for {profile.targetRole}
            {opportunitiesSource && (
              <>
                <span aria-hidden="true" className="mx-2 text-slate-300">·</span>
                <span>
                  {opportunitiesSource === 'google-search'
                    ? 'Google Search grounded'
                    : 'Curated fallback list'}
                </span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Sub-view Switcher: Discover vs Tracker */}
          <div
            role="tablist"
            aria-label="Opportunities views"
            className="inline-flex rounded-xl border border-slate-200 bg-white p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subView === 'discover'}
              onClick={() => setSubView('discover')}
              className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
                subView === 'discover'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Discover ({opportunities.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subView === 'tracker'}
              onClick={() => setSubView('tracker')}
              className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
                subView === 'tracker'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tracker ({trackedOpportunities.length})
            </button>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw
              className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            {isLoading ? 'Matching...' : 'Refresh Matches'}
          </button>
        </div>
      </section>

      {/* DISCOVER VIEW */}
      {subView === 'discover' && (
        <div className="space-y-5">
          {/* Filter Chips */}
          <section
            aria-label="Filter opportunities by type"
            className="flex flex-wrap items-center gap-2"
          >
            {FILTER_OPTIONS.map((option) => {
              const active = typeFilter === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTypeFilter(option.id)}
                  className={`min-h-[40px] rounded-xl border px-3.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
                  }`}
                >
                  {option.label}{' '}
                  <span className="ml-1 font-mono text-xs tabular-nums opacity-80">
                    {countsByType[option.id]}
                  </span>
                </button>
              );
            })}
          </section>

          {/* Error Banner */}
          {errorMessage && !isLoading && (
            <section
              role="alert"
              className="rounded-2xl border border-rose-200 bg-rose-50/75 p-5"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
                  <div>
                    <h2 className="font-display text-sm font-semibold text-rose-950">
                      Couldn&apos;t load matched opportunities
                    </h2>
                    <p className="mt-0.5 text-sm text-rose-800">{errorMessage}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onRefresh}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-rose-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-rose-800 whitespace-nowrap shrink-0"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Retry
                </button>
              </div>
            </section>
          )}

          {/* Loading Skeleton */}
          {isLoading && (
            <div
              aria-busy="true"
              aria-label="Searching and ranking opportunities"
              className="grid grid-cols-1 gap-4 md:grid-cols-2"
            >
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="h-5 w-2/3 rounded bg-slate-200 animate-pulse" />
                    <div className="h-6 w-20 rounded-lg bg-slate-100 animate-pulse" />
                  </div>
                  <div className="h-4 w-1/2 rounded bg-slate-100 animate-pulse" />
                  <div className="h-12 w-full rounded bg-slate-50 animate-pulse" />
                  <div className="h-10 w-full rounded bg-slate-100 animate-pulse" />
                </div>
              ))}
            </div>
          )}

          {/* Empty State if no opportunities yet and not loading/errored */}
          {!isLoading && !errorMessage && opportunities.length === 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
              <div className="mx-auto max-w-md space-y-3">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Find open roles &amp; hackathons
                </h2>
                <p className="text-sm text-slate-600">
                  CareerOS will search current internships, jobs, and hackathons relevant to{' '}
                  {profile.targetRole} and rank them against your skills.
                </p>
                <button
                  type="button"
                  onClick={onRefresh}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  Find Opportunities
                </button>
              </div>
            </section>
          )}

          {/* Ranked Opportunity Cards */}
          {!isLoading && opportunities.length > 0 && (
            <>
              {filteredOpportunities.length === 0 ? (
                <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
                  <p className="text-sm text-slate-600">
                    No {OPPORTUNITY_TYPE_LABELS[typeFilter as OpportunityType].toLowerCase()} opportunities in the current results.
                  </p>
                </section>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {filteredOpportunities.map((item) => {
                    const deadlineStatus = getDeadlineStatus(item.deadline);
                    const trackedEntry = trackedById.get(item.id);
                    const scoreClass =
                      item.match_score >= 75
                        ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                        : item.match_score >= 50
                          ? 'text-blue-700 bg-blue-50 border-blue-200'
                          : 'text-slate-700 bg-slate-100 border-slate-200';

                    const deadlineBadgeClass = deadlineStatus.isDueSoon
                      ? 'border-amber-300 bg-amber-50 text-amber-800'
                      : deadlineStatus.isPast
                        ? 'border-rose-200 bg-rose-50 text-rose-700'
                        : 'border-slate-200 bg-slate-50 text-slate-600';

                    return (
                      <article
                        key={item.id}
                        data-testid="opportunity-card"
                        className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
                      >
                        <div className="space-y-3">
                          {/* Top Row: Organization/Type + Deadline Countdown Badge */}
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs font-medium text-slate-600">
                              <span className="font-semibold text-slate-900">
                                {item.organization}
                              </span>
                              <span aria-hidden="true" className="mx-1.5 text-slate-300">·</span>
                              <span>{OPPORTUNITY_TYPE_LABELS[item.type]}</span>
                            </p>

                            <span
                              data-testid="deadline-badge"
                              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-0.5 text-xs font-medium tabular-nums ${deadlineBadgeClass}`}
                            >
                              <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                              {deadlineStatus.label}
                              {deadlineStatus.isDueSoon && ' · Due soon'}
                            </span>
                          </div>

                          {/* Title + Match Score */}
                          <div className="flex items-start justify-between gap-3">
                            <h2 className="font-display text-base font-bold leading-snug text-slate-900">
                              {item.title}
                            </h2>
                            <span
                              data-testid="match-score"
                              className={`shrink-0 rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold tabular-nums ${scoreClass}`}
                            >
                              {item.match_score}% match
                            </span>
                          </div>

                          {/* AI Match Reason citing student skills */}
                          <p className="text-sm leading-relaxed text-slate-700">
                            {item.reason}
                          </p>

                          {/* Eligibility & Skills */}
                          <div className="space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                            <p>
                              <span className="font-semibold text-slate-700">Eligibility:</span>{' '}
                              {item.eligibility}
                            </p>
                            <p>
                              <span className="font-semibold text-slate-700">Skills:</span>{' '}
                              {item.skills.join(', ')}
                            </p>
                            {item.missing_skills.length > 0 && (
                              <p className="text-rose-700">
                                <span className="font-semibold">Missing skills:</span>{' '}
                                {item.missing_skills.join(', ')}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Actions Footer */}
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
                          <a
                            href={item.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
                          >
                            Official page
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>

                          {trackedEntry ? (
                            <button
                              type="button"
                              onClick={() => setSubView('tracker')}
                              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 whitespace-nowrap"
                            >
                              <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                              Tracked ({trackedEntry.column})
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onTrack(item)}
                              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-blue-600 hover:text-blue-700 whitespace-nowrap"
                            >
                              <Bookmark className="h-4 w-4" aria-hidden="true" />
                              Track
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {/* Search Grounding Citations when present */}
              {groundingLinks.length > 0 && (
                <section className="rounded-2xl border border-slate-200 bg-white p-4">
                  <h2 className="text-xs font-semibold text-slate-500">
                    Google Search Sources
                  </h2>
                  <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
                    {groundingLinks.map((src) => (
                      <li key={src.uri}>
                        <a
                          href={src.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-blue-600 hover:underline"
                        >
                          {src.title}
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}
        </div>
      )}

      {/* TRACKER BOARD VIEW */}
      {subView === 'tracker' && (
        <section aria-label="Application Tracker Board" className="space-y-4">
          {trackedOpportunities.length === 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center">
              <p className="text-sm text-slate-600">
                No tracked opportunities yet. Switch to{' '}
                <button
                  type="button"
                  onClick={() => setSubView('discover')}
                  className="font-semibold text-blue-600 hover:underline"
                >
                  Discover
                </button>{' '}
                and click <strong>Track</strong> on any role or hackathon to add it to Saved.
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
            {TRACKER_COLUMNS.map((column) => {
              const items = groupedTracked[column];
              return (
                <div
                  key={column}
                  data-testid={`tracker-col-${column.toLowerCase()}`}
                  className="flex flex-col rounded-2xl border border-slate-200 bg-slate-100/70 p-3"
                >
                  <div className="mb-3 flex items-center justify-between px-1">
                    <h2 className="font-display text-sm font-bold text-slate-900">
                      {column}
                    </h2>
                    <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
                      {items.length}
                    </span>
                  </div>

                  {items.length === 0 ? (
                    <div className="flex min-h-[96px] items-center justify-center rounded-xl border border-dashed border-slate-300/80 bg-white/50 px-3 py-6 text-center text-xs text-slate-400">
                      No items in {column}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {items.map((tracked) => {
                        const deadlineStatus = getDeadlineStatus(tracked.opportunity.deadline);
                        const reminderStatus = getDeadlineStatus(tracked.reminderDate || null);
                        const isDueSoon =
                          tracked.column !== 'Rejected' &&
                          (deadlineStatus.isDueSoon || reminderStatus.isDueSoon);

                        return (
                          <article
                            key={tracked.id}
                            data-testid="tracked-card"
                            className="space-y-3 rounded-xl border border-slate-200 bg-white p-3.5"
                          >
                            <div className="space-y-1">
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-xs font-semibold text-slate-500">
                                  {tracked.opportunity.organization}
                                </p>
                                {isDueSoon && (
                                  <span
                                    data-testid="due-soon-badge"
                                    className="shrink-0 rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800"
                                  >
                                    Due soon
                                  </span>
                                )}
                              </div>
                              <h3 className="font-display text-sm font-bold leading-snug text-slate-900">
                                {tracked.opportunity.title}
                              </h3>
                              <p className="text-xs text-slate-500 tabular-nums">
                                Deadline: {deadlineStatus.label}
                              </p>
                            </div>

                            {/* Move Stage */}
                            <div className="space-y-1">
                              <label
                                htmlFor={`stage-${tracked.id}`}
                                className="block text-[11px] font-semibold text-slate-500"
                              >
                                Stage
                              </label>
                              <select
                                id={`stage-${tracked.id}`}
                                value={tracked.column}
                                onChange={(e) =>
                                  onMoveColumn(tracked.id, e.target.value as TrackerColumn)
                                }
                                className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                              >
                                {TRACKER_COLUMNS.map((col) => (
                                  <option key={col} value={col}>
                                    {col}
                                  </option>
                                ))}
                              </select>
                            </div>

                            {/* Reminder Date */}
                            <div className="space-y-1">
                              <label
                                htmlFor={`reminder-${tracked.id}`}
                                className="flex items-center gap-1 text-[11px] font-semibold text-slate-500"
                              >
                                <Calendar className="h-3 w-3" aria-hidden="true" />
                                Reminder date
                              </label>
                              <input
                                id={`reminder-${tracked.id}`}
                                type="date"
                                value={tracked.reminderDate}
                                onChange={(e) =>
                                  onUpdateReminder(tracked.id, e.target.value)
                                }
                                className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                              />
                            </div>

                            {/* Note */}
                            <div className="space-y-1">
                              <label
                                htmlFor={`note-${tracked.id}`}
                                className="block text-[11px] font-semibold text-slate-500"
                              >
                                Note
                              </label>
                              <textarea
                                id={`note-${tracked.id}`}
                                rows={2}
                                value={tracked.note}
                                onChange={(e) => onUpdateNote(tracked.id, e.target.value)}
                                placeholder="Referral, prep focus, round notes..."
                                className="w-full resize-none rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
                              />
                            </div>

                            {/* Footer Link + Remove */}
                            <div className="flex items-center justify-between border-t border-slate-100 pt-2">
                              <a
                                href={tracked.opportunity.link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
                              >
                                Link
                                <ExternalLink className="h-3 w-3" aria-hidden="true" />
                              </a>
                              <button
                                type="button"
                                onClick={() => onRemoveTracked(tracked.id)}
                                aria-label={`Remove ${tracked.opportunity.title} from tracker`}
                                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-700"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                Remove
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
