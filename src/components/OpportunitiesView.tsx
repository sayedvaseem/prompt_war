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
  getOpportunityDeadlineStatus,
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
    <div className="space-y-7">
      {/* Page Header */}
      <section className="flex flex-col gap-4 border-b border-[#DCE4E7] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold leading-tight text-[#0F172A] sm:text-[34px] text-balance">
            Opportunities &amp; Tracker
          </h1>
          <p className="mt-1 text-[13px] font-medium text-[#334155]">
            Matched for <span className="text-[#0F766E]">{profile.targetRole}</span>
            {opportunitiesSource && (
              <>
                <span aria-hidden="true" className="mx-2 text-[#CBD5E1]">·</span>
                <span>
                  {opportunitiesSource === 'google-search'
                    ? 'Google Search grounded'
                    : 'Curated fallback list'}
                </span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Sub-view Switcher */}
          <div
            role="tablist"
            aria-label="Opportunities views"
            className="inline-flex rounded-md border border-[#DCE4E7] bg-white p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subView === 'discover'}
              onClick={() => setSubView('discover')}
              className={`min-h-[36px] rounded-[4px] px-3 py-1 text-[13px] transition-colors whitespace-nowrap ${
                subView === 'discover'
                  ? 'bg-[#0F766E] font-semibold text-white'
                  : 'font-medium text-[#334155] hover:text-[#0F172A]'
              }`}
            >
              Discover ({opportunities.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subView === 'tracker'}
              onClick={() => setSubView('tracker')}
              className={`min-h-[36px] rounded-[4px] px-3 py-1 text-[13px] transition-colors whitespace-nowrap ${
                subView === 'tracker'
                  ? 'bg-[#0F766E] font-semibold text-white'
                  : 'font-medium text-[#334155] hover:text-[#0F172A]'
              }`}
            >
              Tracker ({trackedOpportunities.length})
            </button>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-md bg-[#0F766E] px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#0D5D57] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            {isLoading ? 'Matching...' : 'Refresh Matches'}
          </button>
        </div>
      </section>

      {/* DISCOVER VIEW */}
      {subView === 'discover' && (
        <div className="space-y-5">
          {/* Type Filter Strip */}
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
                  className={`min-h-[38px] rounded-md border px-3.5 py-1.5 text-[13px] transition-colors whitespace-nowrap ${
                    active
                      ? 'border-[#0F766E] bg-[#0F766E] font-semibold text-white'
                      : 'border-[#DCE4E7] bg-white font-medium text-[#334155] hover:border-[#0F766E]/40 hover:text-[#0F172A]'
                  }`}
                >
                  {option.label}
                  <span
                    className={`ml-1.5 text-xs tabular-nums ${
                      active ? 'text-white' : 'text-[#334155]'
                    }`}
                  >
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
              className="rounded-md border border-[#CBD5E1] bg-white p-4"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#0F172A]" aria-hidden="true" />
                  <div>
                    <h2 className="font-display text-sm font-semibold text-[#0F172A]">
                      Couldn&apos;t load matched opportunities
                    </h2>
                    <p className="mt-0.5 text-[13px] text-[#334155]">{errorMessage}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onRefresh}
                  className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-md bg-[#0F766E] px-3.5 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#0D5D57] whitespace-nowrap shrink-0"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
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
              className="divide-y divide-[#E5E7EB] border-y border-[#E5E7EB]"
            >
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="py-5 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="h-5 w-1/2 rounded bg-[#ECEEF2] animate-pulse" />
                    <div className="h-4 w-24 rounded bg-[#F7F8FA] animate-pulse" />
                  </div>
                  <div className="h-4 w-5/6 rounded bg-[#F7F8FA] animate-pulse" />
                  <div className="h-4 w-2/3 rounded bg-[#F7F8FA] animate-pulse" />
                </div>
              ))}
            </div>
          )}

          {/* Empty State */}
          {!isLoading && !errorMessage && opportunities.length === 0 && (
            <section className="rounded-lg border border-[#DCE4E7] bg-white py-12 px-6 text-center">
              <div className="mx-auto max-w-md space-y-3">
                <h2 className="font-display text-lg font-bold text-[#0F172A]">
                  Find open roles &amp; hackathons
                </h2>
                <p className="text-sm text-[#334155]">
                  Search current internships, entry-level roles, and hackathons relevant to{' '}
                  {profile.targetRole} and rank them against your skills.
                </p>
                <button
                  type="button"
                  onClick={onRefresh}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-md bg-[#0F766E] px-5 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#0D5D57]"
                >
                  Find Opportunities
                </button>
              </div>
            </section>
          )}

          {/* Open-Canvas Ranked Ledger */}
          {!isLoading && opportunities.length > 0 && (
            <>
              {filteredOpportunities.length === 0 ? (
                <section className="rounded-lg border border-[#DCE4E7] bg-white py-10 text-center">
                  <p className="text-sm text-[#334155]">
                    No {OPPORTUNITY_TYPE_LABELS[typeFilter as OpportunityType].toLowerCase()} opportunities in the current results.
                  </p>
                </section>
              ) : (
                <div className="divide-y divide-[#E2E8F0] overflow-hidden rounded-lg border border-[#DCE4E7] bg-white">
                  {filteredOpportunities.map((item, idx) => {
                    const deadlineStatus = getOpportunityDeadlineStatus(item);
                    const trackedEntry = trackedById.get(item.id);
                    const isTopHighlight = idx === 0 && typeFilter === 'all';
                    const scoreTextClass =
                      item.match_score >= 75
                        ? 'text-[#0F766E]'
                        : item.match_score >= 50
                          ? 'text-[#0F172A]'
                          : 'text-[#334155]';

                    const deadlineTextClass = deadlineStatus.isDueSoon
                      ? 'text-[#B45309]'
                      : 'text-[#334155]';

                    return (
                      <article
                        key={item.id}
                        data-testid="opportunity-card"
                        className={`grid grid-cols-1 gap-5 px-5 py-6 sm:px-6 md:grid-cols-[1fr_205px] md:gap-8 ${
                          isTopHighlight ? 'bg-[#EAF4F2]/60' : 'bg-white'
                        }`}
                      >
                        {/* Left Primary Details */}
                        <div className="min-w-0 space-y-2.5">
                          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[13px]">
                            <span className="font-semibold text-[#0F766E] tabular-nums">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                            <span className="font-semibold text-[#0F172A]">
                              {item.organization}
                            </span>
                            <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                            <span className="text-[#334155]">
                              {OPPORTUNITY_TYPE_LABELS[item.type]}
                            </span>
                          </div>

                          <h2 className="font-display text-xl font-bold leading-snug text-[#0F172A]">
                            {item.title}
                          </h2>

                          <p className="text-sm leading-relaxed text-[#334155]">
                            {item.reason}
                          </p>

                          <div className="space-y-1 pt-1 text-[13px] text-[#334155]">
                            <p>
                              <span className="font-semibold text-[#0F172A]">Eligibility:</span>{' '}
                              {item.eligibility}
                            </p>
                            <p>
                              <span className="font-semibold text-[#0F172A]">Skills:</span>{' '}
                              {item.skills.join(', ')}
                            </p>
                            {item.missing_skills.length > 0 && (
                              <p className="text-[#B45309]">
                                <span className="font-semibold">Missing skills:</span>{' '}
                                {item.missing_skills.join(', ')}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Right Score & Action Column */}
                        <div className="flex flex-col justify-between gap-4 border-t border-[#DCE4E7] pt-3.5 md:border-l md:border-t-0 md:pl-6 md:pt-0">
                          <div className="space-y-1.5">
                            <div
                              data-testid="match-score"
                              className={`font-display text-lg font-bold tabular-nums ${scoreTextClass}`}
                            >
                              {item.match_score}% match
                            </div>

                            <div
                              data-testid="deadline-badge"
                              className={`inline-flex items-center gap-1.5 text-xs font-medium tabular-nums ${deadlineTextClass}`}
                            >
                              <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span>
                                {deadlineStatus.label}
                                {deadlineStatus.isDueSoon && ' · Due soon'}
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 md:flex-col md:items-stretch">
                            {trackedEntry ? (
                              <button
                                type="button"
                                onClick={() => setSubView('tracker')}
                                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-md border border-[#BDD9D4] bg-[#EAF4F2] px-3.5 py-2 text-xs font-semibold text-[#0F4C46] transition-colors hover:border-[#0F766E] whitespace-nowrap"
                              >
                                <BookmarkCheck className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
                                Tracked ({trackedEntry.column})
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onTrack(item)}
                                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#0F766E] hover:bg-[#EAF4F2] whitespace-nowrap"
                              >
                                <Bookmark className="h-3.5 w-3.5 text-[#0F766E]" aria-hidden="true" />
                                Track
                              </button>
                            )}

                            <a
                              href={item.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[36px] items-center justify-center gap-1.5 text-xs font-semibold text-[#0F766E] hover:text-[#0D5D57] md:justify-start"
                            >
                              Official page
                              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            </a>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {/* Search Grounding Citations when present */}
              {groundingLinks.length > 0 && (
                <section className="pt-2">
                  <h2 className="text-xs font-semibold text-[#334155]">
                    Search sources
                  </h2>
                  <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
                    {groundingLinks.map((src) => (
                      <li key={src.uri}>
                        <a
                          href={src.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-[#0F766E] hover:underline"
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
            <div className="rounded-lg border border-[#DCE4E7] bg-white py-8 text-center">
              <p className="text-sm text-[#334155]">
                No tracked opportunities yet. Switch to{' '}
                <button
                  type="button"
                  onClick={() => setSubView('discover')}
                  className="font-semibold text-[#0F766E] hover:underline"
                >
                  Discover
                </button>{' '}
                and click <strong>Track</strong> on any role or hackathon to add it to Saved.
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 divide-y divide-[#DCE4E7] overflow-hidden rounded-lg border border-[#DCE4E7] bg-white md:grid-cols-2 xl:grid-cols-5 xl:divide-x xl:divide-y-0">
            {TRACKER_COLUMNS.map((column) => {
              const items = groupedTracked[column];
              const headerBgClass =
                column === 'Applied' || column === 'Interview' || column === 'Offer'
                  ? 'bg-[#EAF4F2] text-[#0F4C46]'
                  : 'bg-[#F4F7F8] text-[#0F172A]';
              return (
                <div
                  key={column}
                  data-testid={`tracker-col-${column.toLowerCase()}`}
                  className="flex flex-col"
                >
                  <div className={`flex items-center justify-between border-b border-[#DCE4E7] px-3.5 py-2.5 ${headerBgClass}`}>
                    <h2 className="font-display text-[13px] font-bold">
                      {column}
                    </h2>
                    <span className="text-xs font-semibold tabular-nums">
                      {items.length}
                    </span>
                  </div>

                  {items.length === 0 ? (
                    <div className="flex min-h-[112px] items-center justify-center px-3 py-6 text-center text-xs text-[#334155]">
                      No items
                    </div>
                  ) : (
                    <div className="divide-y divide-[#E2E8F0]">
                      {items.map((tracked) => {
                        const deadlineStatus = getOpportunityDeadlineStatus(tracked.opportunity);
                        const reminderStatus = getDeadlineStatus(tracked.reminderDate || null);
                        const isDueSoon =
                          tracked.column !== 'Rejected' &&
                          (deadlineStatus.isDueSoon || reminderStatus.isDueSoon);

                        return (
                          <article
                            key={tracked.id}
                            data-testid="tracked-card"
                            className="space-y-3 p-3.5"
                          >
                            <div className="space-y-1">
                              <div className="flex items-baseline justify-between gap-2">
                                <p className="text-xs font-medium text-[#334155]">
                                  {tracked.opportunity.organization}
                                </p>
                                {isDueSoon && (
                                  <span
                                    data-testid="due-soon-badge"
                                    className="shrink-0 text-[11px] font-semibold text-[#B45309]"
                                  >
                                    Due soon
                                  </span>
                                )}
                              </div>
                              <h3 className="font-display text-[14px] font-bold leading-snug text-[#0F172A]">
                                {tracked.opportunity.title}
                              </h3>
                              <p className="text-xs text-[#334155] tabular-nums">
                                Deadline: {deadlineStatus.label}
                              </p>
                            </div>

                            {/* Move Stage */}
                            <div className="space-y-1">
                              <label
                                htmlFor={`stage-${tracked.id}`}
                                className="block text-[11px] font-medium text-[#334155]"
                              >
                                Stage
                              </label>
                              <select
                                id={`stage-${tracked.id}`}
                                value={tracked.column}
                                onChange={(e) =>
                                  onMoveColumn(tracked.id, e.target.value as TrackerColumn)
                                }
                                className="min-h-[38px] w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-medium text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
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
                                className="flex items-center gap-1 text-[11px] font-medium text-[#334155]"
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
                                className="min-h-[38px] w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                              />
                            </div>

                            {/* Note */}
                            <div className="space-y-1">
                              <label
                                htmlFor={`note-${tracked.id}`}
                                className="block text-[11px] font-medium text-[#334155]"
                              >
                                Note
                              </label>
                              <textarea
                                id={`note-${tracked.id}`}
                                rows={2}
                                value={tracked.note}
                                onChange={(e) => onUpdateNote(tracked.id, e.target.value)}
                                placeholder="Referral, prep focus, round notes..."
                                className="w-full resize-none rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#0F172A] placeholder:text-[#475569] focus:border-[#0F766E] focus:outline-none"
                              />
                            </div>

                            {/* Footer Link + Remove */}
                            <div className="flex items-center justify-between pt-1">
                              <a
                                href={tracked.opportunity.link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] hover:underline"
                              >
                                Link
                                <ExternalLink className="h-3 w-3" aria-hidden="true" />
                              </a>
                              <button
                                type="button"
                                onClick={() => onRemoveTracked(tracked.id)}
                                aria-label={`Remove ${tracked.opportunity.title} from tracker`}
                                className="inline-flex min-h-[34px] items-center gap-1 rounded-[4px] px-2 py-1 text-xs font-medium text-[#334155] transition-colors hover:bg-[#F4F7F8] hover:text-[#0F172A]"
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
