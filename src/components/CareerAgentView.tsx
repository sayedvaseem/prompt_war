import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  Check,
  Edit3,
  Loader2,
  Plus,
  RefreshCw,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AgentChatMessage,
  AgentMemoryFact,
  ProposedAction,
  StudentProfile,
  WeeklyActionCategory,
  WeeklyPlanDay,
} from '../types/career';
import {
  calculateWeeklyProgress,
  formatMinutes,
  WEEKLY_CATEGORY_LABELS,
} from '../utils/careerLogic';

interface CareerAgentViewProps {
  profile: StudentProfile;
  chatMessages: AgentChatMessage[];
  weeklyPlan: WeeklyPlanDay[];
  completedWeeklyActionIds: string[];
  memoryFacts: AgentMemoryFact[];
  isChatLoading: boolean;
  chatError: string | null;
  isWeeklyLoading: boolean;
  weeklyError: string | null;
  onSendMessage: (message: string) => void;
  onClearChat: () => void;
  onAcceptAction: (messageId: string, actionId: string) => void;
  onDismissAction: (messageId: string, actionId: string) => void;
  onGenerateWeek: () => void;
  onFillEmptyDays: () => void;
  onToggleWeeklyAction: (actionId: string) => void;
  onAddWeeklyTask: (
    day: number,
    title: string,
    category: WeeklyActionCategory,
    minutes: number
  ) => void;
  onRemoveWeeklyAction: (actionId: string) => void;
  onMoveWeeklyAction: (actionId: string, targetDay: number) => void;
  onUpdateMemoryFact: (id: string, value: string) => void;
  onDeleteMemoryFact: (id: string) => void;
  onAddMemoryFact: (label: string, value: string) => void;
  onSyncMemoryFacts: () => void;
}

const CATEGORY_TEXT_STYLES: Record<WeeklyActionCategory, string> = {
  learn: 'text-[#0D665F]',
  build: 'text-[#15803D]',
  apply: 'text-[#B45309]',
  network: 'text-[#525866]',
};

const ACTION_TYPE_LABELS: Record<ProposedAction['type'], string> = {
  add_task: 'Add Task to Weekly Plan',
  track_opportunity: 'Track Opportunity',
  change_status: 'Update Application Stage',
  generate_weekly_plan: 'Generate 7-Day Execution Plan',
};

export function CareerAgentView({
  profile,
  chatMessages,
  weeklyPlan,
  completedWeeklyActionIds,
  memoryFacts,
  isChatLoading,
  chatError,
  isWeeklyLoading,
  weeklyError,
  onSendMessage,
  onClearChat,
  onAcceptAction,
  onDismissAction,
  onGenerateWeek,
  onFillEmptyDays,
  onToggleWeeklyAction,
  onAddWeeklyTask,
  onRemoveWeeklyAction,
  onMoveWeeklyAction,
  onUpdateMemoryFact,
  onDeleteMemoryFact,
  onAddMemoryFact,
  onSyncMemoryFacts,
}: CareerAgentViewProps) {
  const [inputValue, setInputValue] = useState('');
  const [editingFactId, setEditingFactId] = useState<string | null>(null);
  const [editingFactValue, setEditingFactValue] = useState('');
  const [showAddFact, setShowAddFact] = useState(false);
  const [newFactLabel, setNewFactLabel] = useState('');
  const [newFactValue, setNewFactValue] = useState('');
  const [addingDay, setAddingDay] = useState<number | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskCategory, setNewTaskCategory] = useState<WeeklyActionCategory>('learn');
  const [newTaskMinutes, setNewTaskMinutes] = useState<number>(45);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const weeklySectionRef = useRef<HTMLElement | null>(null);

  const completedSet = useMemo(() => new Set(completedWeeklyActionIds), [completedWeeklyActionIds]);
  const weeklyProgress = useMemo(
    () => calculateWeeklyProgress(weeklyPlan, completedWeeklyActionIds),
    [weeklyPlan, completedWeeklyActionIds]
  );
  const hasEmptyDays = useMemo(
    () => weeklyPlan.length > 0 && weeklyPlan.some((d) => d.actions.length === 0),
    [weeklyPlan]
  );

  const handleOpenAddTask = (dayNumber: number) => {
    setAddingDay(dayNumber);
    setNewTaskTitle('');
    setNewTaskCategory('learn');
    setNewTaskMinutes(45);
  };

  const handleSubmitNewTask = (e: React.FormEvent, dayNumber: number) => {
    e.preventDefault();
    const trimmed = newTaskTitle.trim();
    if (!trimmed) return;
    onAddWeeklyTask(dayNumber, trimmed, newTaskCategory, newTaskMinutes);
    setAddingDay(null);
    setNewTaskTitle('');
  };

  const handleGenerateWeekClick = () => {
    onGenerateWeek();
    window.setTimeout(() => {
      weeklySectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const starterPrompts = [
    `What should I focus on first for ${profile.targetRole}?`,
    'Suggest a task I should add to this week and an opportunity to track.',
    `How can I strengthen ${profile.projects[0]?.title || 'my projects'} for interviews?`,
  ];

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (!trimmed || isChatLoading) return;
    setInputValue('');
    onSendMessage(trimmed);
    window.setTimeout(() => {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 80);
  };

  const handleStartEditFact = (fact: AgentMemoryFact) => {
    setEditingFactId(fact.id);
    setEditingFactValue(fact.value);
  };

  const handleSaveFact = (id: string) => {
    if (editingFactValue.trim()) {
      onUpdateMemoryFact(id, editingFactValue.trim());
    }
    setEditingFactId(null);
    setEditingFactValue('');
  };

  const handleAddFactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFactLabel.trim() || !newFactValue.trim()) return;
    onAddMemoryFact(newFactLabel.trim(), newFactValue.trim());
    setNewFactLabel('');
    setNewFactValue('');
    setShowAddFact(false);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <section className="flex flex-col gap-3 border-b border-[#E4E6EB] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#6B7280]">
            Advisor &amp; Weekly Execution
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold leading-tight tracking-tight text-[#111318] sm:text-[28px] text-balance">
            Career Agent
          </h1>
          <p className="mt-1 text-[13px] text-[#525866]">
            Context-aware guidance for {profile.targetRole}
            <span aria-hidden="true" className="mx-2 text-[#D4D8E0]">/</span>
            <span className="font-mono tabular-nums">{profile.hoursPerWeek} hrs/wk</span>
          </p>
        </div>

        <button
          type="button"
          onClick={handleGenerateWeekClick}
          disabled={isWeeklyLoading}
          className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-md bg-[#111318] px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#272B35] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          {isWeeklyLoading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              Generating week...
            </>
          ) : (
            <>
              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
              Generate my week
            </>
          )}
        </button>
      </section>

      {/* Top Split Workspace: Advisor Chat (7 cols) + Memory Ledger (5 cols) */}
      <div className="grid grid-cols-1 divide-y divide-[#E4E6EB] rounded-lg border border-[#E4E6EB] bg-white lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        {/* CHAT PANEL */}
        <section
          aria-labelledby="agent-chat-heading"
          className="flex flex-col lg:col-span-7"
        >
          <div className="flex items-center justify-between border-b border-[#E4E6EB] px-5 py-3.5">
            <div>
              <h2
                id="agent-chat-heading"
                className="font-display text-[15px] font-bold text-[#111318]"
              >
                Advisor Chat
              </h2>
              <p className="text-xs text-[#6B7280]">
                Reads your profile, skill gaps, 14-day progress, tracked apps, and last 10 messages
              </p>
            </div>
            {chatMessages.length > 0 && (
              <button
                type="button"
                onClick={onClearChat}
                className="min-h-[34px] rounded-[4px] px-2.5 py-1 text-xs font-medium text-[#525866] transition-colors hover:bg-[#F6F7F8] hover:text-[#111318]"
              >
                Clear chat
              </button>
            )}
          </div>

          {/* Message Stream */}
          <div
            data-testid="agent-chat-stream"
            className="min-h-[280px] max-h-[500px] space-y-4 overflow-y-auto px-5 py-4"
          >
            {chatMessages.length === 0 && !isChatLoading && (
              <div className="space-y-3 py-2">
                <p className="text-[13.5px] leading-relaxed text-[#525866]">
                  Ask a specific question about your {profile.targetRole} preparation, project framing, skill gaps, or active applications.
                </p>
                <div className="divide-y divide-[#EFF1F3] rounded-md border border-[#E4E6EB]">
                  {starterPrompts.map((promptText) => (
                    <button
                      key={promptText}
                      type="button"
                      onClick={() => onSendMessage(promptText)}
                      className="flex min-h-[44px] w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-[13px] font-medium text-[#111318] transition-colors hover:bg-[#FAFAFB]"
                    >
                      <span>{promptText}</span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#6B7280]" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {chatMessages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  data-testid={`chat-msg-${msg.role}`}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} space-y-2.5`}
                >
                  <div
                    className={`max-w-[90%] rounded-lg px-3.5 py-2.5 text-[13.5px] leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? 'bg-[#111318] text-white'
                        : 'border border-[#E4E6EB] bg-[#FAFAFB] text-[#111318]'
                    }`}
                  >
                    {msg.content}
                  </div>

                  {/* Proposed Actions */}
                  {!isUser && msg.proposedActions && msg.proposedActions.length > 0 && (
                    <div className="w-full max-w-[95%] divide-y divide-[#EFF1F3] rounded-md border border-[#E4E6EB] bg-white">
                      {msg.proposedActions.map((action) => (
                        <div
                          key={action.id}
                          data-testid="proposed-action-card"
                          className="p-3.5"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="space-y-0.5">
                              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.05em] text-[#0D665F]">
                                {ACTION_TYPE_LABELS[action.type]}
                              </p>
                              <h3 className="font-display text-sm font-bold text-[#111318]">
                                {action.title}
                              </h3>
                              <p className="text-xs leading-relaxed text-[#525866]">
                                {action.description}
                              </p>
                            </div>

                            {action.status !== 'pending' && (
                              <span
                                data-testid={`action-status-${action.status}`}
                                className={`shrink-0 font-mono text-[11px] font-semibold ${
                                  action.status === 'accepted'
                                    ? 'text-[#15803D]'
                                    : 'text-[#6B7280]'
                                }`}
                              >
                                {action.status === 'accepted' ? 'Accepted' : 'Dismissed'}
                              </span>
                            )}
                          </div>

                          {action.status === 'pending' && (
                            <div className="mt-2.5 flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => onAcceptAction(msg.id, action.id)}
                                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md bg-[#111318] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#272B35]"
                              >
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                Accept
                              </button>
                              <button
                                type="button"
                                onClick={() => onDismissAction(msg.id, action.id)}
                                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-[#D4D8E0] bg-white px-3 py-1.5 text-xs font-medium text-[#525866] transition-colors hover:bg-[#F6F7F8] hover:text-[#111318]"
                              >
                                <X className="h-3.5 w-3.5" aria-hidden="true" />
                                Dismiss
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {isChatLoading && (
              <div className="flex items-center gap-2 text-xs text-[#525866]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0D665F]" aria-hidden="true" />
                <span>Reviewing profile, gaps, and tracker context...</span>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Chat Error */}
          {chatError && !isChatLoading && (
            <div
              role="alert"
              className="mx-5 mb-3 flex items-center gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-[#B91C1C]" aria-hidden="true" />
              <span>{chatError}</span>
            </div>
          )}

          {/* Chat Input */}
          <form
            onSubmit={handleChatSubmit}
            className="mt-auto flex items-center gap-2 border-t border-[#E4E6EB] bg-[#FAFAFB] p-3.5"
          >
            <label htmlFor="career-agent-input" className="sr-only">
              Message Career Agent
            </label>
            <input
              id="career-agent-input"
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={`Ask about ${profile.targetRole}, gaps, or next steps...`}
              disabled={isChatLoading}
              className="min-h-[40px] flex-1 rounded-md border border-[#D4D8E0] bg-white px-3 py-2 text-[13.5px] text-[#111318] placeholder:text-[#9CA3AF] focus:border-[#0D665F] focus:outline-none focus:ring-2 focus:ring-[#0D665F]/15 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || isChatLoading}
              aria-label="Send message"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-[#111318] px-3.5 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#272B35] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </section>

        {/* MEMORY PANEL: "What I know about you" */}
        <section
          aria-labelledby="memory-panel-heading"
          className="flex flex-col p-5 lg:col-span-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#EFF1F3] pb-3.5">
            <div>
              <h2
                id="memory-panel-heading"
                className="font-display text-[15px] font-bold text-[#111318]"
              >
                What I know about you
              </h2>
              <p className="mt-0.5 text-xs text-[#6B7280]">
                Facts included in every agent prompt. Edit or delete any item.
              </p>
            </div>
            <button
              type="button"
              onClick={onSyncMemoryFacts}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[#D4D8E0] bg-white px-2.5 py-1 text-xs font-medium text-[#111318] transition-colors hover:bg-[#F6F7F8]"
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              Sync
            </button>
          </div>

          <div className="mt-2 flex-1 divide-y divide-[#EFF1F3]">
            {memoryFacts.length === 0 ? (
              <p className="py-5 text-center text-xs text-[#6B7280]">
                No saved memory facts. Add one below or click Sync to load from your profile.
              </p>
            ) : (
              memoryFacts.map((fact) => {
                const isEditing = editingFactId === fact.id;
                return (
                  <div
                    key={fact.id}
                    data-testid="memory-fact-item"
                    className="py-3 first:pt-2 last:pb-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.05em] text-[#6B7280]">
                          {fact.label}
                        </p>
                        {isEditing ? (
                          <div className="mt-1.5 space-y-2">
                            <label htmlFor={`edit-fact-${fact.id}`} className="sr-only">
                              Edit {fact.label}
                            </label>
                            <input
                              id={`edit-fact-${fact.id}`}
                              type="text"
                              value={editingFactValue}
                              onChange={(e) => setEditingFactValue(e.target.value)}
                              className="min-h-[36px] w-full rounded-md border border-[#D4D8E0] bg-white px-2.5 py-1 text-[13px] text-[#111318] focus:border-[#0D665F] focus:outline-none"
                            />
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => handleSaveFact(fact.id)}
                                className="min-h-[32px] rounded-md bg-[#111318] px-3 py-1 text-xs font-semibold text-white hover:bg-[#272B35]"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingFactId(null)}
                                className="min-h-[32px] rounded-md border border-[#D4D8E0] px-3 py-1 text-xs font-medium text-[#525866] hover:bg-[#F6F7F8]"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <p className="mt-0.5 text-[13px] leading-snug text-[#111318] break-words">
                            {fact.value}
                          </p>
                        )}
                      </div>

                      {!isEditing && (
                        <div className="flex shrink-0 items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => handleStartEditFact(fact)}
                            aria-label={`Edit ${fact.label}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-[#6B7280] transition-colors hover:bg-[#F6F7F8] hover:text-[#111318]"
                          >
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteMemoryFact(fact.id)}
                            aria-label={`Delete ${fact.label}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-[#6B7280] transition-colors hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Add Custom Fact */}
          <div className="mt-3 border-t border-[#EFF1F3] pt-3">
            {showAddFact ? (
              <form onSubmit={handleAddFactSubmit} className="space-y-2">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    aria-label="Fact label"
                    value={newFactLabel}
                    onChange={(e) => setNewFactLabel(e.target.value)}
                    placeholder="Label (e.g., Location)"
                    className="min-h-[36px] rounded-md border border-[#D4D8E0] px-2.5 py-1 text-xs text-[#111318] focus:border-[#0D665F] focus:outline-none"
                  />
                  <input
                    type="text"
                    aria-label="Fact value"
                    value={newFactValue}
                    onChange={(e) => setNewFactValue(e.target.value)}
                    placeholder="Value (e.g., Bengaluru)"
                    className="min-h-[36px] rounded-md border border-[#D4D8E0] px-2.5 py-1 text-xs text-[#111318] focus:border-[#0D665F] focus:outline-none"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="min-h-[34px] rounded-md bg-[#111318] px-3 py-1 text-xs font-semibold text-white hover:bg-[#272B35]"
                  >
                    Add memory
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddFact(false)}
                    className="min-h-[34px] rounded-md border border-[#D4D8E0] px-3 py-1 text-xs font-medium text-[#525866] hover:bg-[#F6F7F8]"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setShowAddFact(true)}
                className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[#0D665F] hover:text-[#094D47]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add fact to memory
              </button>
            )}
          </div>
        </section>
      </div>

      {/* WEEKLY PLAN SECTION: Flat hairline schedule grid (zero nested card clutter) */}
      <section
        ref={weeklySectionRef}
        aria-labelledby="weekly-plan-heading"
        className="rounded-lg border border-[#E4E6EB] bg-white scroll-mt-20 overflow-hidden"
      >
        <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h2
              id="weekly-plan-heading"
              className="font-display text-base font-bold text-[#111318]"
            >
              7-Day Execution Week
            </h2>
            <p className="mt-0.5 text-xs text-[#525866] tabular-nums">
              {weeklyPlan.length > 0
                ? `${weeklyProgress.completedCount} / ${weeklyProgress.totalCount} actions done · ${formatMinutes(weeklyProgress.totalMinutes)} scheduled (budget: ${profile.hoursPerWeek}h/wk)`
                : `Scaled to ${profile.hoursPerWeek} hrs/week and upcoming tracked deadlines`}
            </p>
          </div>

          {weeklyPlan.length > 0 && (
            <div className="flex flex-wrap items-center gap-3">
              {hasEmptyDays && (
                <button
                  type="button"
                  onClick={onFillEmptyDays}
                  disabled={isWeeklyLoading}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-[#D4D8E0] bg-white px-3 py-1 text-xs font-semibold text-[#0D665F] transition-colors hover:bg-[#F6F7F8] disabled:opacity-60 whitespace-nowrap"
                >
                  <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                  Fill empty days with AI
                </button>
              )}
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-xs font-semibold text-[#111318] tabular-nums">
                  {weeklyProgress.percentage}%
                </span>
                <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[#EFF1F3]">
                  <div
                    className="h-full bg-[#0D665F] transition-all duration-300"
                    style={{ width: `${weeklyProgress.percentage}%` }}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Weekly Error */}
        {weeklyError && !isWeeklyLoading && (
          <div
            role="alert"
            className="mx-5 mb-4 flex flex-col gap-3 rounded-md border border-[#FECACA] bg-[#FEF2F2] p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-2 text-[13px] text-[#991B1B]">
              <AlertCircle className="h-4 w-4 shrink-0 text-[#B91C1C]" aria-hidden="true" />
              <span>{weeklyError}</span>
            </div>
            <button
              type="button"
              onClick={onGenerateWeek}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-[#B91C1C] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#991B1B]"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </button>
          </div>
        )}

        {/* Loading Skeleton */}
        {isWeeklyLoading && (
          <div
            aria-busy="true"
            aria-label="Generating 7-day weekly plan"
            className="grid grid-cols-1 border-t border-[#E4E6EB] md:grid-cols-2 xl:grid-cols-4"
          >
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="space-y-3 border-b border-[#E4E6EB] p-4 md:odd:border-r xl:border-r xl:last:border-r-0"
              >
                <div className="h-4 w-1/2 rounded bg-[#EFF1F3] animate-pulse" />
                <div className="h-9 w-full rounded bg-[#F6F7F8] animate-pulse" />
                <div className="h-9 w-full rounded bg-[#F6F7F8] animate-pulse" />
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!isWeeklyLoading && !weeklyError && weeklyPlan.length === 0 && (
          <div className="border-t border-[#E4E6EB] px-5 py-8 text-center space-y-3.5">
            <p className="mx-auto max-w-md text-sm text-[#525866]">
              Generate a 7-day execution schedule balanced across your {profile.targetRole} skill gaps, projects, and upcoming deadlines.
            </p>
            <button
              type="button"
              onClick={handleGenerateWeekClick}
              disabled={isWeeklyLoading}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-md bg-[#111318] px-5 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#272B35] disabled:opacity-60"
            >
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
              Generate 7-day tasks
            </button>
          </div>
        )}

        {/* 7-Day Flat Hairline Grid + Weekly Allocation Summary Cell */}
        {!isWeeklyLoading && weeklyPlan.length > 0 && (
          <div className="grid grid-cols-1 border-t border-[#E4E6EB] md:grid-cols-2 xl:grid-cols-4">
            {weeklyPlan.map((day, idx) => {
              const dayMinutes = day.actions.reduce((acc, a) => acc + (a.minutes || 0), 0);
              const isAddingHere = addingDay === day.day;
              const headingId = `weekly-day-heading-${day.day}`;
              return (
                <article
                  key={day.day}
                  data-testid="weekly-day-card"
                  aria-labelledby={headingId}
                  className={`flex flex-col justify-between border-b border-[#E4E6EB] ${
                    idx % 2 === 0 ? 'md:border-r' : ''
                  } ${
                    idx % 4 !== 3 ? 'xl:border-r' : 'xl:border-r-0'
                  } ${idx >= 4 ? 'xl:border-b-0' : ''}`}
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-2 border-b border-[#EFF1F3] bg-[#FAFAFB] px-4 py-2.5">
                      <h3 id={headingId} className="font-display text-[13px] font-bold text-[#111318]">
                        {day.label}
                      </h3>
                      <span className="font-mono text-[11px] text-[#6B7280] tabular-nums shrink-0">
                        {formatMinutes(dayMinutes)}
                      </span>
                    </div>

                    {day.actions.length === 0 ? (
                      <div className="space-y-2 px-4 py-3.5">
                        <p className="text-xs text-[#6B7280]">
                          No tasks scheduled for Day {day.day}.
                        </p>
                        <button
                          type="button"
                          onClick={onFillEmptyDays}
                          disabled={isWeeklyLoading}
                          aria-label={`Generate tasks for Day ${day.day} and empty days`}
                          className="inline-flex min-h-[32px] items-center gap-1.5 text-xs font-semibold text-[#0D665F] hover:text-[#094D47] disabled:opacity-60"
                        >
                          <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                          Suggest tasks with AI
                        </button>
                      </div>
                    ) : (
                      <div className="divide-y divide-[#EFF1F3]">
                        {day.actions.map((action) => {
                          const checked = completedSet.has(action.id);
                          const checkboxId = `weekly-act-${action.id}`;
                          return (
                            <div
                              key={action.id}
                              className="px-4 py-3 transition-colors hover:bg-[#FAFAFB]"
                            >
                              <label
                                htmlFor={checkboxId}
                                className="flex min-h-[32px] cursor-pointer items-start gap-2.5"
                              >
                                <input
                                  id={checkboxId}
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => onToggleWeeklyAction(action.id)}
                                  className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded-[3px] border-[#D4D8E0] accent-[#0D665F] focus:ring-[#0D665F]"
                                />
                                <span
                                  className={`min-w-0 flex-1 text-[12.5px] leading-snug ${
                                    checked
                                      ? 'text-[#9CA3AF] line-through'
                                      : 'font-medium text-[#111318]'
                                  }`}
                                >
                                  {action.title}
                                </span>
                              </label>

                              <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 pl-6">
                                <span className="font-mono text-[10.5px] tabular-nums">
                                  <span className={`font-semibold uppercase ${CATEGORY_TEXT_STYLES[action.category]}`}>
                                    {WEEKLY_CATEGORY_LABELS[action.category]}
                                  </span>
                                  <span aria-hidden="true" className="mx-1 text-[#D4D8E0]">·</span>
                                  <span className="text-[#6B7280]">{action.minutes}m</span>
                                </span>

                                <div className="flex items-center gap-1">
                                  <select
                                    aria-label={`Move ${action.title} to day`}
                                    value={day.day}
                                    onChange={(e) =>
                                      onMoveWeeklyAction(action.id, Number(e.target.value))
                                    }
                                    className="rounded-[4px] border border-[#E4E6EB] bg-white px-1.5 py-0.5 text-[11px] text-[#525866] focus:border-[#0D665F] focus:outline-none"
                                  >
                                    {[1, 2, 3, 4, 5, 6, 7].map((dNum) => (
                                      <option key={dNum} value={dNum}>
                                        Day {dNum}
                                      </option>
                                    ))}
                                  </select>
                                  <button
                                    type="button"
                                    onClick={() => onRemoveWeeklyAction(action.id)}
                                    aria-label={`Remove ${action.title} from Day ${day.day}`}
                                    className="inline-flex h-6 w-6 items-center justify-center rounded-[4px] text-[#9CA3AF] transition-colors hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                                  >
                                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Inline Add Task per Day */}
                  <div className="border-t border-[#EFF1F3] bg-[#FAFAFB]/60 px-4 py-2.5">
                    {isAddingHere ? (
                      <form
                        onSubmit={(e) => handleSubmitNewTask(e, day.day)}
                        className="space-y-2"
                      >
                        <input
                          type="text"
                          aria-label={`Task title for Day ${day.day}`}
                          value={newTaskTitle}
                          onChange={(e) => setNewTaskTitle(e.target.value)}
                          placeholder={`Add task to Day ${day.day}...`}
                          autoFocus
                          className="min-h-[34px] w-full rounded-[4px] border border-[#D4D8E0] bg-white px-2.5 py-1 text-xs text-[#111318] focus:border-[#0D665F] focus:outline-none"
                        />
                        <div className="grid grid-cols-2 gap-1.5">
                          <select
                            aria-label={`Category for Day ${day.day} task`}
                            value={newTaskCategory}
                            onChange={(e) =>
                              setNewTaskCategory(e.target.value as WeeklyActionCategory)
                            }
                            className="min-h-[32px] rounded-[4px] border border-[#D4D8E0] bg-white px-1.5 text-xs text-[#111318] focus:border-[#0D665F] focus:outline-none"
                          >
                            <option value="learn">Learn</option>
                            <option value="build">Build</option>
                            <option value="apply">Apply</option>
                            <option value="network">Network</option>
                          </select>
                          <input
                            type="number"
                            aria-label={`Minutes for Day ${day.day} task`}
                            min={15}
                            max={240}
                            step={5}
                            value={newTaskMinutes}
                            onChange={(e) => setNewTaskMinutes(Number(e.target.value) || 45)}
                            className="min-h-[32px] rounded-[4px] border border-[#D4D8E0] bg-white px-2 text-xs text-[#111318] tabular-nums focus:border-[#0D665F] focus:outline-none"
                          />
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            type="submit"
                            className="min-h-[32px] flex-1 rounded-[4px] bg-[#111318] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#272B35]"
                          >
                            Add
                          </button>
                          <button
                            type="button"
                            onClick={() => setAddingDay(null)}
                            className="min-h-[32px] rounded-[4px] border border-[#D4D8E0] bg-white px-2.5 py-1 text-xs font-medium text-[#525866] hover:bg-[#F6F7F8]"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleOpenAddTask(day.day)}
                        aria-label={`Add task to Day ${day.day}`}
                        className="inline-flex min-h-[32px] w-full items-center justify-center gap-1 rounded-[4px] text-xs font-medium text-[#525866] transition-colors hover:bg-white hover:text-[#111318]"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        Add task
                      </button>
                    )}
                  </div>
                </article>
              );
            })}

            {/* 8th Grid Cell: Grounded Weekly Time Allocation Summary */}
            <aside className="flex flex-col justify-between bg-[#FAFAFB] p-4">
              <div>
                <div className="border-b border-[#EFF1F3] pb-2.5">
                  <h3 className="font-display text-[13px] font-bold text-[#111318]">
                    Weekly Allocation
                  </h3>
                  <p className="mt-0.5 font-mono text-[11px] text-[#6B7280] tabular-nums">
                    {formatMinutes(weeklyProgress.totalMinutes)} / {profile.hoursPerWeek}h budget
                  </p>
                </div>

                <dl className="mt-3 divide-y divide-[#EFF1F3] text-xs">
                  {(['learn', 'build', 'apply', 'network'] as const).map((cat) => {
                    const mins = weeklyPlan.reduce(
                      (sum, day) =>
                        sum +
                        day.actions
                          .filter((a) => a.category === cat)
                          .reduce((s, a) => s + (a.minutes || 0), 0),
                      0
                    );
                    return (
                      <div key={cat} className="flex items-baseline justify-between py-2 first:pt-0 last:pb-0">
                        <dt className={`font-mono text-[11px] font-semibold uppercase ${CATEGORY_TEXT_STYLES[cat]}`}>
                          {WEEKLY_CATEGORY_LABELS[cat]}
                        </dt>
                        <dd className="font-mono text-xs font-medium text-[#111318] tabular-nums">
                          {formatMinutes(mins)}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              </div>

              <div className="mt-4 border-t border-[#EFF1F3] pt-2.5 text-[11px] text-[#6B7280] tabular-nums">
                {weeklyProgress.totalCount - weeklyProgress.completedCount} remaining this week
              </div>
            </aside>
          </div>
        )}
      </section>
    </div>
  );
}
