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
    <div className="space-y-5">
      {/* Page Header */}
      <section className="flex flex-col gap-4 border-b border-[#E4E6EB] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#6B7280]">
            Roles &amp; Applications
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold leading-tight tracking-tight text-[#111318] sm:text-[28px] text-balance">
            Opportunities &amp; Tracker
          </h1>
          <p className="mt-1 text-[13px] text-[#525866]">
            Matched for {profile.targetRole}
            {opportunitiesSource && (
              <>
                <span aria-hidden="true" className="mx-2 text-[#D4D8E0]">/</span>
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
            className="inline-flex rounded-md border border-[#E4E6EB] bg-white p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subView === 'discover'}
              onClick={() => setSubView('discover')}
              className={`min-h-[36px] rounded-[4px] px-3 py-1 text-[13px] transition-colors whitespace-nowrap ${
                subView === 'discover'
                  ? 'bg-[#111318] font-semibold text-white'
                  : 'font-medium text-[#525866] hover:text-[#111318]'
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
                  ? 'bg-[#111318] font-semibold text-white'
                  : 'font-medium text-[#525866] hover:text-[#111318]'
              }`}
            >
              Tracker ({trackedOpportunities.length})
            </button>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-md bg-[#111318] px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#272B35] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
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
        <div className="space-y-4">
          {/* Filter Bar (clean hairline tabs, zero candy pills) */}
          <section
            aria-label="Filter opportunities by type"
            className="flex flex-wrap items-center gap-1.5"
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
                      ? 'border-[#111318] bg-[#111318] font-semibold text-white'
                      : 'border-[#E4E6EB] bg-white font-medium text-[#525866] hover:border-[#C8CDD5] hover:text-[#111318]'
                  }`}
                >
                  {option.label}
                  <span
                    className={`ml-1.5 font-mono text-xs tabular-nums ${
                      active ? 'text-white/80' : 'text-[#6B7280]'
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
              className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B91C1C]" aria-hidden="true" />
                  <div>
                    <h2 className="font-display text-sm font-semibold text-[#7F1D1D]">
                      Couldn&apos;t load matched opportunities
                    </h2>
                    <p className="mt-0.5 text-[13px] text-[#991B1B]">{errorMessage}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onRefresh}
                  className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-md bg-[#B91C1C] px-3.5 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#991B1B] whitespace-nowrap shrink-0"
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
              className="divide-y divide-[#E4E6EB] rounded-lg border border-[#E4E6EB] bg-white"
            >
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="p-5 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="h-5 w-1/2 rounded bg-[#EFF1F3] animate-pulse" />
                    <div className="h-4 w-24 rounded bg-[#F6F7F8] animate-pulse" />
                  </div>
                  <div className="h-4 w-5/6 rounded bg-[#F6F7F8] animate-pulse" />
                  <div className="h-4 w-2/3 rounded bg-[#F6F7F8] animate-pulse" />
                </div>
              ))}
            </div>
          )}

          {/* Empty State */}
          {!isLoading && !errorMessage && opportunities.length === 0 && (
            <section className="rounded-lg border border-[#E4E6EB] bg-white p-8 text-center">
              <div className="mx-auto max-w-md space-y-3">
                <h2 className="font-display text-lg font-bold text-[#111318]">
                  Find open roles &amp; hackathons
                </h2>
                <p className="text-sm text-[#525866]">
                  Search current internships, entry-level roles, and hackathons relevant to{' '}
                  {profile.targetRole} and rank them against your skills.
                </p>
                <button
                  type="button"
                  onClick={onRefresh}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-md bg-[#111318] px-5 py-2 text-[13px] font-semibold text-white hover:bg-[#272B35]"
                >
                  Find Opportunities
                </button>
              </div>
            </section>
          )}

          {/* Ranked Opportunities Editorial Ledger (replaces equal 2-col card grid) */}
          {!isLoading && opportunities.length > 0 && (
            <>
              {filteredOpportunities.length === 0 ? (
                <section className="rounded-lg border border-[#E4E6EB] bg-white p-8 text-center">
                  <p className="text-sm text-[#525866]">
                    No {OPPORTUNITY_TYPE_LABELS[typeFilter as OpportunityType].toLowerCase()} opportunities in the current results.
                  </p>
                </section>
              ) : (
                <div className="divide-y divide-[#E4E6EB] rounded-lg border border-[#E4E6EB] bg-white">
                  {filteredOpportunities.map((item, idx) => {
                    const deadlineStatus = getDeadlineStatus(item.deadline);
                    const trackedEntry = trackedById.get(item.id);
                    const scoreTextClass =
                      item.match_score >= 75
                        ? 'text-[#15803D]'
                        : item.match_score >= 50
                          ? 'text-[#0D665F]'
                          : 'text-[#525866]';

                    const deadlineTextClass = deadlineStatus.isDueSoon
                      ? 'text-[#B45309]'
                      : deadlineStatus.isPast
                        ? 'text-[#B91C1C]'
                        : 'text-[#525866]';

                    return (
                      <article
                        key={item.id}
                        data-testid="opportunity-card"
                        className={`grid grid-cols-1 gap-4 p-5 sm:px-6 md:grid-cols-[1fr_210px] md:gap-6 ${
                          idx === 0 && typeFilter === 'all' ? 'bg-[#FAFAFB]' : 'bg-white'
                        }`}
                      >
                        {/* Left Primary Info */}
                        <div className="min-w-0 space-y-2.5">
                          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs">
                            <span className="font-mono text-[11px] text-[#6B7280] tabular-nums">
                              #{String(idx + 1).padStart(2, '0')}
                            </span>
                            <span className="font-semibold text-[#111318]">
                              {item.organization}
                            </span>
                            <span aria-hidden="true" className="text-[#D4D8E0]">·</span>
                            <span className="text-[#525866]">
                              {OPPORTUNITY_TYPE_LABELS[item.type]}
                            </span>
                          </div>

                          <h2 className="font-display text-[17px] font-bold leading-snug text-[#111318]">
                            {item.title}
                          </h2>

                          <p className="text-[13.5px] leading-relaxed text-[#525866]">
                            {item.reason}
                          </p>

                          <div className="space-y-1 pt-1 text-xs text-[#525866]">
                            <p>
                              <span className="font-semibold text-[#111318]">Eligibility:</span>{' '}
                              {item.eligibility}
                            </p>
                            <p>
                              <span className="font-semibold text-[#111318]">Skills:</span>{' '}
                              {item.skills.join(', ')}
                            </p>
                            {item.missing_skills.length > 0 && (
                              <p className="text-[#B91C1C]">
                                <span className="font-semibold">Missing skills:</span>{' '}
                                {item.missing_skills.join(', ')}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Right Telemetry & Actions Rail */}
                        <div className="flex flex-col justify-between gap-4 border-t border-[#EFF1F3] pt-3 md:border-l md:border-t-0 md:pl-5 md:pt-0">
                          <div className="space-y-1.5">
                            <div
                              data-testid="match-score"
                              className={`font-mono text-base font-bold tabular-nums ${scoreTextClass}`}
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
                                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-md border border-[#BBF7D0] bg-[#F0FDF4] px-3.5 py-2 text-xs font-semibold text-[#15803D] transition-colors hover:bg-[#DCFCE7] whitespace-nowrap"
                              >
                                <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                                Tracked ({trackedEntry.column})
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onTrack(item)}
                                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-md border border-[#D4D8E0] bg-white px-3.5 py-2 text-xs font-semibold text-[#111318] transition-colors hover:border-[#111318] hover:bg-[#F6F7F8] whitespace-nowrap"
                              >
                                <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                                Track
                              </button>
                            )}

                            <a
                              href={item.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[36px] items-center justify-center gap-1.5 text-xs font-semibold text-[#0D665F] hover:text-[#094D47] md:justify-start"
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
                <section className="rounded-lg border border-[#E4E6EB] bg-white px-5 py-4">
                  <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.05em] text-[#6B7280]">
                    Search Sources
                  </h2>
                  <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
                    {groundingLinks.map((src) => (
                      <li key={src.uri}>
                        <a
                          href={src.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-[#0D665F] hover:underline"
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

      {/* TRACKER BOARD VIEW (unified 5-column pipeline with hairline dividers, zero card-within-card nesting) */}
      {subView === 'tracker' && (
        <section aria-label="Application Tracker Board" className="space-y-4">
          {trackedOpportunities.length === 0 && (
            <div className="rounded-lg border border-[#E4E6EB] bg-white p-6 text-center">
              <p className="text-sm text-[#525866]">
                No tracked opportunities yet. Switch to{' '}
                <button
                  type="button"
                  onClick={() => setSubView('discover')}
                  className="font-semibold text-[#0D665F] hover:underline"
                >
                  Discover
                </button>{' '}
                and click <strong>Track</strong> on any role or hackathon to add it to Saved.
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 divide-y divide-[#E4E6EB] rounded-lg border border-[#E4E6EB] bg-white md:grid-cols-2 xl:grid-cols-5 xl:divide-x xl:divide-y-0">
            {TRACKER_COLUMNS.map((column) => {
              const items = groupedTracked[column];
              return (
                <div
                  key={column}
                  data-testid={`tracker-col-${column.toLowerCase()}`}
                  className="flex flex-col"
                >
                  <div className="flex items-center justify-between border-b border-[#E4E6EB] bg-[#FAFAFB] px-3.5 py-2.5">
                    <h2 className="font-display text-[13px] font-bold text-[#111318]">
                      {column}
                    </h2>
                    <span className="font-mono text-xs font-semibold text-[#6B7280] tabular-nums">
                      {items.length}
                    </span>
                  </div>

                  {items.length === 0 ? (
                    <div className="flex min-h-[112px] items-center justify-center px-3 py-6 text-center text-xs text-[#9CA3AF]">
                      No items
                    </div>
                  ) : (
                    <div className="divide-y divide-[#EFF1F3]">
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
                            className="space-y-3 p-3.5"
                          >
                            <div className="space-y-1">
                              <div className="flex items-baseline justify-between gap-2">
                                <p className="text-xs font-medium text-[#525866]">
                                  {tracked.opportunity.organization}
                                </p>
                                {isDueSoon && (
                                  <span
                                    data-testid="due-soon-badge"
                                    className="shrink-0 font-mono text-[11px] font-semibold text-[#B45309]"
                                  >
                                    Due soon
                                  </span>
                                )}
                              </div>
                              <h3 className="font-display text-[13.5px] font-bold leading-snug text-[#111318]">
                                {tracked.opportunity.title}
                              </h3>
                              <p className="font-mono text-[11px] text-[#6B7280] tabular-nums">
                                Deadline: {deadlineStatus.label}
                              </p>
                            </div>

                            {/* Move Stage */}
                            <div className="space-y-1">
                              <label
                                htmlFor={`stage-${tracked.id}`}
                                className="block text-[11px] font-medium text-[#6B7280]"
                              >
                                Stage
                              </label>
                              <select
                                id={`stage-${tracked.id}`}
                                value={tracked.column}
                                onChange={(e) =>
                                  onMoveColumn(tracked.id, e.target.value as TrackerColumn)
                                }
                                className="min-h-[38px] w-full rounded-md border border-[#D4D8E0] bg-white px-2.5 py-1 text-xs font-medium text-[#111318] focus:border-[#0D665F] focus:outline-none"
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
                                className="flex items-center gap-1 text-[11px] font-medium text-[#6B7280]"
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
                                className="min-h-[38px] w-full rounded-md border border-[#D4D8E0] bg-white px-2.5 py-1 text-xs text-[#111318] focus:border-[#0D665F] focus:outline-none"
                              />
                            </div>

                            {/* Note */}
                            <div className="space-y-1">
                              <label
                                htmlFor={`note-${tracked.id}`}
                                className="block text-[11px] font-medium text-[#6B7280]"
                              >
                                Note
                              </label>
                              <textarea
                                id={`note-${tracked.id}`}
                                rows={2}
                                value={tracked.note}
                                onChange={(e) => onUpdateNote(tracked.id, e.target.value)}
                                placeholder="Referral, prep focus, round notes..."
                                className="w-full resize-none rounded-md border border-[#D4D8E0] bg-white px-2.5 py-1.5 text-xs text-[#111318] placeholder:text-[#9CA3AF] focus:border-[#0D665F] focus:outline-none"
                              />
                            </div>

                            {/* Footer Link + Remove */}
                            <div className="flex items-center justify-between pt-1">
                              <a
                                href={tracked.opportunity.link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D665F] hover:underline"
                              >
                                Link
                                <ExternalLink className="h-3 w-3" aria-hidden="true" />
                              </a>
                              <button
                                type="button"
                                onClick={() => onRemoveTracked(tracked.id)}
                                aria-label={`Remove ${tracked.opportunity.title} from tracker`}
                                className="inline-flex min-h-[34px] items-center gap-1 rounded-[4px] px-2 py-1 text-xs font-medium text-[#6B7280] transition-colors hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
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
