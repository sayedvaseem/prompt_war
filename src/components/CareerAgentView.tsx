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
  learn: 'text-[#0F766E]',
  build: 'text-[#0F172A]',
  apply: 'text-[#334155]',
  network: 'text-[#334155]',
};

const ACTION_TYPE_LABELS: Record<ProposedAction['type'], string> = {
  add_task: 'Add task to weekly plan',
  track_opportunity: 'Track opportunity',
  change_status: 'Update application stage',
  generate_weekly_plan: 'Generate 7-day execution plan',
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
    <div className="space-y-8">
      {/* Page Header */}
      <section className="flex flex-col gap-3 border-b border-[#DCE4E7] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold leading-tight text-[#0F172A] sm:text-[34px] text-balance">
            Career Agent
          </h1>
          <p className="mt-1 text-[13px] font-medium text-[#334155]">
            <span className="text-[#0F766E]">{profile.targetRole}</span>
            <span aria-hidden="true" className="mx-2 text-[#CBD5E1]">·</span>
            <span className="tabular-nums">{profile.hoursPerWeek} hrs/week</span>
          </p>
        </div>

        <button
          type="button"
          onClick={handleGenerateWeekClick}
          disabled={isWeeklyLoading}
          className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-md bg-[#0F766E] px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#0D5D57] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0"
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

      {/* Top Split Workspace: Framed Advisor Chat (7 cols) + Clean White Memory Ledger (5 cols) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* CHAT PANEL */}
        <section
          aria-labelledby="agent-chat-heading"
          className="flex flex-col overflow-hidden rounded-lg border border-[#DCE4E7] bg-white lg:col-span-7"
        >
          <div className="flex items-center justify-between border-b border-[#DCE4E7] bg-[#EAF4F2]/65 px-4 py-3.5 sm:px-5">
            <div>
              <h2
                id="agent-chat-heading"
                className="font-display text-base font-bold text-[#0F172A]"
              >
                Advisor chat
              </h2>
              <p className="text-xs text-[#334155]">
                Uses your profile, skill gaps, 14-day progress, tracked apps, and last 10 messages
              </p>
            </div>
            {chatMessages.length > 0 && (
              <button
                type="button"
                onClick={onClearChat}
                className="min-h-[34px] rounded-[4px] px-2.5 py-1 text-xs font-medium text-[#334155] transition-colors hover:bg-white hover:text-[#0F172A]"
              >
                Clear chat
              </button>
            )}
          </div>

          {/* Message Stream */}
          <div
            data-testid="agent-chat-stream"
            className="min-h-[280px] max-h-[500px] space-y-4 overflow-y-auto px-4 py-4 sm:px-5"
          >
            {chatMessages.length === 0 && !isChatLoading && (
              <div className="space-y-3 py-2">
                <p className="text-sm leading-relaxed text-[#334155]">
                  Ask a specific question about your {profile.targetRole} preparation, project framing, skill gaps, or active applications.
                </p>
                <div className="divide-y divide-[#E2E8F0] border-y border-[#E2E8F0]">
                  {starterPrompts.map((promptText) => (
                    <button
                      key={promptText}
                      type="button"
                      onClick={() => onSendMessage(promptText)}
                      className="flex min-h-[44px] w-full items-center justify-between gap-3 py-2.5 text-left text-[13.5px] font-medium text-[#0F172A] transition-colors hover:bg-[#F4F7F8]"
                    >
                      <span>{promptText}</span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#334155]" aria-hidden="true" />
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
                    className={`max-w-[90%] rounded-md px-3.5 py-2.5 text-[14px] leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? 'bg-[#0F5A54] text-white'
                        : 'border border-[#DCE4E7] bg-[#F4F7F8] text-[#0F172A]'
                    }`}
                  >
                    {msg.content}
                  </div>

                  {/* Proposed Actions */}
                  {!isUser && msg.proposedActions && msg.proposedActions.length > 0 && (
                    <div className="w-full max-w-[95%] divide-y divide-[#DCE4E7] rounded-md border border-[#BDD9D4] bg-[#EAF4F2]/50">
                      {msg.proposedActions.map((action) => (
                        <div
                          key={action.id}
                          data-testid="proposed-action-card"
                          className="p-3.5"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="space-y-0.5">
                              <p className="text-[11px] font-semibold text-[#0F766E]">
                                {ACTION_TYPE_LABELS[action.type]}
                              </p>
                              <h3 className="font-display text-sm font-bold text-[#0F172A]">
                                {action.title}
                              </h3>
                              <p className="text-xs leading-relaxed text-[#334155]">
                                {action.description}
                              </p>
                            </div>

                            {action.status !== 'pending' && (
                              <span
                                data-testid={`action-status-${action.status}`}
                                className={`shrink-0 text-xs font-semibold ${
                                  action.status === 'accepted'
                                    ? 'text-[#0F766E]'
                                    : 'text-[#334155]'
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
                                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md bg-[#0F766E] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#0D5D57]"
                              >
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                Accept
                              </button>
                              <button
                                type="button"
                                onClick={() => onDismissAction(msg.id, action.id)}
                                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#334155] transition-colors hover:bg-[#F4F7F8] hover:text-[#0F172A]"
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
              <div className="flex items-center gap-2 text-xs text-[#334155]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0F766E]" aria-hidden="true" />
                <span>Reviewing profile, gaps, and tracker context...</span>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Chat Error */}
          {chatError && !isChatLoading && (
            <div
              role="alert"
              className="mx-4 mb-3 flex items-center gap-2 rounded-md border border-[#CBD5E1] bg-[#F4F7F8] px-3 py-2 text-xs text-[#0F172A]"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-[#0F172A]" aria-hidden="true" />
              <span>{chatError}</span>
            </div>
          )}

          {/* Chat Input */}
          <form
            onSubmit={handleChatSubmit}
            className="mt-auto flex items-center gap-2 border-t border-[#DCE4E7] bg-[#F4F7F8] p-3.5"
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
              className="min-h-[40px] flex-1 rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-[13.5px] text-[#0F172A] placeholder:text-[#475569] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || isChatLoading}
              aria-label="Send message"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-[#0F766E] px-3.5 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#0D5D57] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </section>

        {/* MEMORY LEDGER */}
        <section
          aria-labelledby="memory-panel-heading"
          className="flex flex-col rounded-lg border border-[#DCE4E7] bg-white p-5 lg:col-span-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#E2E8F0] pb-3.5">
            <div>
              <h2
                id="memory-panel-heading"
                className="font-display text-base font-bold text-[#0F172A]"
              >
                What I know about you
              </h2>
              <p className="mt-0.5 text-xs text-[#334155]">
                Facts included in every agent prompt. Edit or delete any item.
              </p>
            </div>
            <button
              type="button"
              onClick={onSyncMemoryFacts}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-medium text-[#0F172A] transition-colors hover:bg-[#EAF4F2] hover:border-[#BDD9D4]"
            >
              <RefreshCw className="h-3 w-3 text-[#0F766E]" aria-hidden="true" />
              Sync
            </button>
          </div>

          <div className="flex-1 divide-y divide-[#E2E8F0]">
            {memoryFacts.length === 0 ? (
              <p className="py-5 text-center text-xs text-[#334155]">
                No saved memory facts. Add one below or click Sync to load from your profile.
              </p>
            ) : (
              memoryFacts.map((fact) => {
                const isEditing = editingFactId === fact.id;
                return (
                  <div
                    key={fact.id}
                    data-testid="memory-fact-item"
                    className="py-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[#334155]">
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
                              className="min-h-[36px] w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1 text-[13px] text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                            />
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => handleSaveFact(fact.id)}
                                className="min-h-[32px] rounded-md bg-[#0F766E] px-3 py-1 text-xs font-semibold text-white hover:bg-[#0D5D57]"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingFactId(null)}
                                className="min-h-[32px] rounded-md border border-[#CBD5E1] px-3 py-1 text-xs font-medium text-[#334155] hover:bg-[#F4F7F8]"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <p className="mt-0.5 text-sm leading-snug text-[#0F172A] break-words">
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
                            className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-[#334155] transition-colors hover:bg-[#F4F7F8] hover:text-[#0F172A]"
                          >
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteMemoryFact(fact.id)}
                            aria-label={`Delete ${fact.label}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-[#334155] transition-colors hover:bg-[#F4F7F8] hover:text-[#0F172A]"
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
          <div className="border-t border-[#E2E8F0] pt-3">
            {showAddFact ? (
              <form onSubmit={handleAddFactSubmit} className="space-y-2">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    aria-label="Fact label"
                    value={newFactLabel}
                    onChange={(e) => setNewFactLabel(e.target.value)}
                    placeholder="Label (e.g., Location)"
                    className="min-h-[36px] rounded-md border border-[#CBD5E1] px-2.5 py-1 text-xs text-[#0F172A] placeholder:text-[#475569] focus:border-[#0F766E] focus:outline-none"
                  />
                  <input
                    type="text"
                    aria-label="Fact value"
                    value={newFactValue}
                    onChange={(e) => setNewFactValue(e.target.value)}
                    placeholder="Value (e.g., Bengaluru)"
                    className="min-h-[36px] rounded-md border border-[#CBD5E1] px-2.5 py-1 text-xs text-[#0F172A] placeholder:text-[#475569] focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="min-h-[34px] rounded-md bg-[#0F766E] px-3 py-1 text-xs font-semibold text-white hover:bg-[#0D5D57]"
                  >
                    Add memory
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddFact(false)}
                    className="min-h-[34px] rounded-md border border-[#CBD5E1] px-3 py-1 text-xs font-medium text-[#334155] hover:bg-[#F4F7F8]"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setShowAddFact(true)}
                className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[#0F766E] hover:text-[#0D5D57]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add fact to memory
              </button>
            )}
          </div>
        </section>
      </div>

      {/* WEEKLY PLAN SECTION */}
      <section
        ref={weeklySectionRef}
        aria-labelledby="weekly-plan-heading"
        className="space-y-4 scroll-mt-20"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="weekly-plan-heading"
              className="font-display text-xl font-bold text-[#0F172A]"
            >
              7-Day execution week
            </h2>
            <p className="mt-0.5 text-[13px] text-[#334155] tabular-nums">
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
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-[#BDD9D4] bg-[#EAF4F2] px-3 py-1 text-xs font-semibold text-[#0F4C46] transition-colors hover:bg-[#DCEEEB] disabled:opacity-60 whitespace-nowrap"
                >
                  <CalendarDays className="h-3.5 w-3.5 text-[#0F766E]" aria-hidden="true" />
                  Fill empty days with AI
                </button>
              )}
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-bold text-[#0F766E] tabular-nums">
                  {weeklyProgress.percentage}%
                </span>
                <div className="h-2 w-24 overflow-hidden rounded-full bg-[#DCEAE8]">
                  <div
                    className="h-full bg-[#0F766E] transition-all duration-300"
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
            className="flex flex-col gap-3 rounded-md border border-[#CBD5E1] bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-2 text-[13px] text-[#0F172A]">
              <AlertCircle className="h-4 w-4 shrink-0 text-[#0F172A]" aria-hidden="true" />
              <span>{weeklyError}</span>
            </div>
            <button
              type="button"
              onClick={onGenerateWeek}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-[#0F766E] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0D5D57]"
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
            className="grid grid-cols-1 rounded-md border border-[#DCE4E7] bg-white md:grid-cols-2 xl:grid-cols-4"
          >
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="space-y-3 border-b border-[#DCE4E7] p-4 md:odd:border-r xl:border-r xl:last:border-r-0"
              >
                <div className="h-4 w-1/2 rounded bg-[#E2E8F0] animate-pulse" />
                <div className="h-9 w-full rounded bg-[#F4F7F8] animate-pulse" />
                <div className="h-9 w-full rounded bg-[#F4F7F8] animate-pulse" />
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!isWeeklyLoading && !weeklyError && weeklyPlan.length === 0 && (
          <div className="rounded-lg border border-[#DCE4E7] bg-white py-10 px-6 text-center space-y-3.5">
            <p className="mx-auto max-w-md text-sm text-[#334155]">
              Generate a 7-day execution schedule balanced across your {profile.targetRole} skill gaps, projects, and upcoming deadlines.
            </p>
            <button
              type="button"
              onClick={handleGenerateWeekClick}
              disabled={isWeeklyLoading}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-md bg-[#0F766E] px-5 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#0D5D57] disabled:opacity-60"
            >
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
              Generate 7-day tasks
            </button>
          </div>
        )}

        {/* 7-Day Matrix + Weekly Allocation Summary Cell */}
        {!isWeeklyLoading && weeklyPlan.length > 0 && (
          <div className="grid grid-cols-1 overflow-hidden rounded-lg border border-[#DCE4E7] bg-white md:grid-cols-2 xl:grid-cols-4">
            {weeklyPlan.map((day, idx) => {
              const dayMinutes = day.actions.reduce((acc, a) => acc + (a.minutes || 0), 0);
              const isAddingHere = addingDay === day.day;
              const headingId = `weekly-day-heading-${day.day}`;
              return (
                <article
                  key={day.day}
                  data-testid="weekly-day-card"
                  aria-labelledby={headingId}
                  className={`flex flex-col justify-between border-b border-[#DCE4E7] ${
                    idx % 2 === 0 ? 'md:border-r' : ''
                  } ${
                    idx % 4 !== 3 ? 'xl:border-r' : 'xl:border-r-0'
                  } ${idx >= 4 ? 'xl:border-b-0' : ''}`}
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-2 border-b border-[#DCE4E7] bg-[#F4F7F8] px-4 py-2.5">
                      <h3 id={headingId} className="font-display text-[13px] font-bold text-[#0F172A]">
                        {day.label}
                      </h3>
                      <span className="text-xs font-semibold text-[#0F766E] tabular-nums shrink-0">
                        {formatMinutes(dayMinutes)}
                      </span>
                    </div>

                    {day.actions.length === 0 ? (
                      <div className="space-y-2 px-4 py-3.5">
                        <p className="text-xs text-[#334155]">
                          No tasks scheduled for Day {day.day}.
                        </p>
                        <button
                          type="button"
                          onClick={onFillEmptyDays}
                          disabled={isWeeklyLoading}
                          aria-label={`Generate tasks for Day ${day.day} and empty days`}
                          className="inline-flex min-h-[32px] items-center gap-1.5 text-xs font-semibold text-[#0F766E] hover:text-[#0D5D57] disabled:opacity-60"
                        >
                          <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                          Suggest tasks with AI
                        </button>
                      </div>
                    ) : (
                      <div className="divide-y divide-[#F1F5F9]">
                        {day.actions.map((action) => {
                          const checked = completedSet.has(action.id);
                          const checkboxId = `weekly-act-${action.id}`;
                          return (
                            <div
                              key={action.id}
                              className="px-4 py-3 transition-colors hover:bg-[#F4F7F8]/70"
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
                                  className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded-[3px] border-[#CBD5E1] accent-[#0F766E] focus:ring-[#0F766E]"
                                />
                                <span
                                  className={`min-w-0 flex-1 text-[13px] leading-snug ${
                                    checked
                                      ? 'text-[#334155] line-through'
                                      : 'font-medium text-[#0F172A]'
                                  }`}
                                >
                                  {action.title}
                                </span>
                              </label>

                              <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 pl-6">
                                <span className="text-[11.5px] tabular-nums">
                                  <span className={`font-semibold ${CATEGORY_TEXT_STYLES[action.category]}`}>
                                    {WEEKLY_CATEGORY_LABELS[action.category]}
                                  </span>
                                  <span aria-hidden="true" className="mx-1 text-[#CBD5E1]">·</span>
                                  <span className="text-[#334155]">{action.minutes}m</span>
                                </span>

                                <div className="flex items-center gap-1">
                                  <select
                                    aria-label={`Move ${action.title} to day`}
                                    value={day.day}
                                    onChange={(e) =>
                                      onMoveWeeklyAction(action.id, Number(e.target.value))
                                    }
                                    className="rounded-[4px] border border-[#DCE4E7] bg-white px-1.5 py-0.5 text-[11px] text-[#334155] focus:border-[#0F766E] focus:outline-none"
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
                                    className="inline-flex h-6 w-6 items-center justify-center rounded-[4px] text-[#334155] transition-colors hover:bg-[#F4F7F8] hover:text-[#0F172A]"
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
                  <div className="border-t border-[#E2E8F0] bg-[#F4F7F8]/60 px-4 py-2">
                    {isAddingHere ? (
                      <form
                        onSubmit={(e) => handleSubmitNewTask(e, day.day)}
                        className="space-y-2 py-1"
                      >
                        <input
                          type="text"
                          aria-label={`Task title for Day ${day.day}`}
                          value={newTaskTitle}
                          onChange={(e) => setNewTaskTitle(e.target.value)}
                          placeholder={`Add task to Day ${day.day}...`}
                          autoFocus
                          className="min-h-[34px] w-full rounded-[4px] border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs text-[#0F172A] placeholder:text-[#475569] focus:border-[#0F766E] focus:outline-none"
                        />
                        <div className="grid grid-cols-2 gap-1.5">
                          <select
                            aria-label={`Category for Day ${day.day} task`}
                            value={newTaskCategory}
                            onChange={(e) =>
                              setNewTaskCategory(e.target.value as WeeklyActionCategory)
                            }
                            className="min-h-[32px] rounded-[4px] border border-[#CBD5E1] bg-white px-1.5 text-xs text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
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
                            className="min-h-[32px] rounded-[4px] border border-[#CBD5E1] bg-white px-2 text-xs text-[#0F172A] tabular-nums focus:border-[#0F766E] focus:outline-none"
                          />
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            type="submit"
                            className="min-h-[32px] flex-1 rounded-[4px] bg-[#0F766E] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#0D5D57]"
                          >
                            Add
                          </button>
                          <button
                            type="button"
                            onClick={() => setAddingDay(null)}
                            className="min-h-[32px] rounded-[4px] border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-medium text-[#334155] hover:bg-[#F4F7F8]"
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
                        className="inline-flex min-h-[32px] w-full items-center justify-center gap-1 rounded-[4px] text-xs font-medium text-[#334155] transition-colors hover:bg-white hover:text-[#0F172A]"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        Add task
                      </button>
                    )}
                  </div>
                </article>
              );
            })}

            {/* 8th Grid Cell: Weekly Time Allocation Summary */}
            <aside className="flex flex-col justify-between bg-[#EAF4F2] p-4">
              <div>
                <div className="border-b border-[#C6DFDA] pb-2.5">
                  <h3 className="font-display text-[13px] font-bold text-[#0F4C46]">
                    Weekly allocation
                  </h3>
                  <p className="mt-0.5 text-xs text-[#334155] tabular-nums">
                    {formatMinutes(weeklyProgress.totalMinutes)} / {profile.hoursPerWeek}h budget
                  </p>
                </div>

                <dl className="mt-3 divide-y divide-[#CFE4E0] text-xs">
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
                        <dt className={`font-semibold ${CATEGORY_TEXT_STYLES[cat]}`}>
                          {WEEKLY_CATEGORY_LABELS[cat]}
                        </dt>
                        <dd className="font-semibold text-[#0F172A] tabular-nums">
                          {formatMinutes(mins)}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              </div>

              <div className="mt-4 border-t border-[#C6DFDA] pt-2.5 text-xs font-medium text-[#0F4C46] tabular-nums">
                {weeklyProgress.totalCount - weeklyProgress.completedCount} remaining this week
              </div>
            </aside>
          </div>
        )}
      </section>
    </div>
  );
}
