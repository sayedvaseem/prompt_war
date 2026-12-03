import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppShell } from './components/AppShell';
import { CareerAgentView } from './components/CareerAgentView';
import { DashboardView } from './components/DashboardView';
import { OnboardingForm } from './components/OnboardingForm';
import { OpportunitiesView } from './components/OpportunitiesView';
import { SkillGapView } from './components/SkillGapView';
import type {
  AgentChatMessage,
  CareerOSPersistedState,
  RankedOpportunity,
  SkillGapItem,
  StudentProfile,
  TabId,
  TrackerColumn,
  WeeklyActionCategory,
} from './types/career';
import {
  fetchRankedOpportunities,
  fetchSkillGapAnalysis,
  generateAgentWeeklyPlan,
  sendAgentChatMessage,
} from './utils/api';
import {
  addMemoryFact,
  addTaskToWeeklyPlan,
  applyProposedActionEffects,
  buildInitialMemoryFacts,
  createDemoProfile,
  deleteMemoryFact,
  haveProfileDiagnosticInputsChanged,
  mergeEmptyWeeklyDays,
  moveTrackedOpportunity,
  moveWeeklyAction,
  parsePersistedState,
  removeTrackedOpportunity,
  removeWeeklyAction,
  STORAGE_KEY,
  togglePlanDay,
  toggleWeeklyAction,
  trackOpportunity,
  updateMemoryFact,
  updateProposedActionStatus,
  updateTrackedNote,
  updateTrackedReminder,
} from './utils/careerLogic';

function loadInitialState(): CareerOSPersistedState {
  if (typeof window === 'undefined') {
    return {
      profile: null,
      analysis: null,
      completedDays: [],
      opportunities: [],
      opportunitiesSource: null,
      trackedOpportunities: [],
      chatMessages: [],
      weeklyPlan: [],
      completedWeeklyActionIds: [],
      memoryFacts: null,
      updatedAt: null,
    };
  }

  const raw = window.localStorage.getItem(STORAGE_KEY);
  const parsed = parsePersistedState(raw);

  // Support ?autostart=1 for automated inspection when no profile exists yet
  const params = new URLSearchParams(window.location.search);
  if (!parsed.profile && params.get('autostart') === '1') {
    return {
      ...parsed,
      profile: createDemoProfile(),
    };
  }

  return parsed;
}

export default function App() {
  const [state, setState] = useState<CareerOSPersistedState>(loadInitialState);
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [opportunitiesSubView, setOpportunitiesSubView] = useState<'discover' | 'tracker'>('discover');
  const [isEditingProfile, setIsEditingProfile] = useState<boolean>(false);

  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const [isLoadingOpportunities, setIsLoadingOpportunities] = useState<boolean>(false);
  const [opportunitiesError, setOpportunitiesError] = useState<string | null>(null);
  const [groundingLinks, setGroundingLinks] = useState<Array<{ title: string; uri: string }>>([]);

  const [isChatLoading, setIsChatLoading] = useState<boolean>(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [isWeeklyLoading, setIsWeeklyLoading] = useState<boolean>(false);
  const [weeklyError, setWeeklyError] = useState<string | null>(null);

  const hasAutoFetchedOppRef = useRef<boolean>(false);
  const analysisReqIdRef = useRef<number>(0);
  const oppReqIdRef = useRef<number>(0);

  // Persist everything in localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [state]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeTab, isEditingProfile]);

  const activeMemoryFacts = useMemo(
    () =>
      state.memoryFacts !== null
        ? state.memoryFacts
        : buildInitialMemoryFacts(state.profile, state.analysis, state.trackedOpportunities),
    [state.memoryFacts, state.profile, state.analysis, state.trackedOpportunities]
  );

  const runAnalysis = useCallback(async (targetProfile: StudentProfile) => {
    const reqId = ++analysisReqIdRef.current;
    setIsAnalyzing(true);
    setAnalysisError(null);
    try {
      const result = await fetchSkillGapAnalysis(targetProfile);
      if (reqId !== analysisReqIdRef.current) return;
      setState((prev) => ({
        ...prev,
        analysis: result,
        completedDays: [],
        updatedAt: new Date().toISOString(),
      }));
    } catch (err) {
      if (reqId !== analysisReqIdRef.current) return;
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to reach CareerOS analysis service. Please try again.';
      setAnalysisError(message);
    } finally {
      if (reqId === analysisReqIdRef.current) {
        setIsAnalyzing(false);
      }
    }
  }, []);

  const runOpportunitiesFetch = useCallback(
    async (targetProfile: StudentProfile, gaps: SkillGapItem[]) => {
      const reqId = ++oppReqIdRef.current;
      setIsLoadingOpportunities(true);
      setOpportunitiesError(null);
      try {
        const result = await fetchRankedOpportunities(targetProfile, gaps);
        if (reqId !== oppReqIdRef.current) return;
        setGroundingLinks(result.groundingLinks);
        setState((prev) => ({
          ...prev,
          opportunities: result.opportunities,
          opportunitiesSource: result.source,
          updatedAt: new Date().toISOString(),
        }));
      } catch (err) {
        if (reqId !== oppReqIdRef.current) return;
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to fetch and rank opportunities right now. Please try again.';
        setOpportunitiesError(message);
      } finally {
        if (reqId === oppReqIdRef.current) {
          setIsLoadingOpportunities(false);
        }
      }
    },
    []
  );

  // Auto-fetch opportunities once when opening Opportunities tab if none cached yet
  useEffect(() => {
    if (
      activeTab === 'opportunities' &&
      state.profile &&
      state.opportunities.length === 0 &&
      !isLoadingOpportunities &&
      !opportunitiesError &&
      !hasAutoFetchedOppRef.current
    ) {
      hasAutoFetchedOppRef.current = true;
      void runOpportunitiesFetch(state.profile, state.analysis?.gaps ?? []);
    }
  }, [
    activeTab,
    state.profile,
    state.opportunities.length,
    state.analysis,
    isLoadingOpportunities,
    opportunitiesError,
    runOpportunitiesFetch,
  ]);

  const handleSaveProfile = (savedProfile: StudentProfile) => {
    const profileInputsChanged = haveProfileDiagnosticInputsChanged(state.profile, savedProfile);
    const shouldReanalyze =
      state.profile === null || state.analysis === null || profileInputsChanged;

    setState((prev) => ({
      ...prev,
      profile: savedProfile,
      analysis: profileInputsChanged ? null : prev.analysis,
      completedDays: profileInputsChanged ? [] : prev.completedDays,
      opportunities: profileInputsChanged ? [] : prev.opportunities,
      opportunitiesSource: profileInputsChanged ? null : prev.opportunitiesSource,
      updatedAt: new Date().toISOString(),
    }));
    setIsEditingProfile(false);
    setAnalysisError(null);
    if (profileInputsChanged) {
      hasAutoFetchedOppRef.current = false;
      setOpportunitiesError(null);
      setGroundingLinks([]);
    }
    setActiveTab('dashboard');

    if (shouldReanalyze) {
      void runAnalysis(savedProfile);
    }
  };

  const handleToggleDay = (day: number) => {
    setState((prev) => ({
      ...prev,
      completedDays: togglePlanDay(prev.completedDays, day),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleTriggerAnalysisFromDashboard = () => {
    if (!state.profile) return;
    setActiveTab('skill-gap');
    void runAnalysis(state.profile);
  };

  const handleTrackOpportunity = (opportunity: RankedOpportunity) => {
    setState((prev) => ({
      ...prev,
      trackedOpportunities: trackOpportunity(prev.trackedOpportunities, opportunity),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleMoveTrackedColumn = (id: string, column: TrackerColumn) => {
    setState((prev) => ({
      ...prev,
      trackedOpportunities: moveTrackedOpportunity(prev.trackedOpportunities, id, column),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleUpdateTrackedNote = (id: string, note: string) => {
    setState((prev) => ({
      ...prev,
      trackedOpportunities: updateTrackedNote(prev.trackedOpportunities, id, note),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleUpdateTrackedReminder = (id: string, reminderDate: string) => {
    setState((prev) => ({
      ...prev,
      trackedOpportunities: updateTrackedReminder(prev.trackedOpportunities, id, reminderDate),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleRemoveTracked = (id: string) => {
    setState((prev) => ({
      ...prev,
      trackedOpportunities: removeTrackedOpportunity(prev.trackedOpportunities, id),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleSendAgentMessage = async (messageText: string) => {
    if (!state.profile || isChatLoading) return;
    const trimmed = messageText.trim();
    if (!trimmed) return;

    const priorMessages = state.chatMessages.slice(-10);
    const userMsg: AgentChatMessage = {
      id: `msg-u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      chatMessages: [...prev.chatMessages, userMsg],
      updatedAt: new Date().toISOString(),
    }));
    setIsChatLoading(true);
    setChatError(null);

    try {
      const response = await sendAgentChatMessage({
        message: trimmed,
        profile: state.profile,
        analysis: state.analysis,
        completedDays: state.completedDays,
        trackedOpportunities: state.trackedOpportunities,
        opportunities: state.opportunities,
        memoryFacts: activeMemoryFacts,
        history: priorMessages,
      });

      const assistantMsg: AgentChatMessage = {
        id: `msg-a-${Date.now()}`,
        role: 'assistant',
        content: response.reply,
        createdAt: new Date().toISOString(),
        proposedActions: response.proposedActions,
      };

      setState((prev) => ({
        ...prev,
        chatMessages: [...prev.chatMessages, assistantMsg],
        updatedAt: new Date().toISOString(),
      }));
    } catch (err) {
      setChatError(
        err instanceof Error ? err.message : 'Unable to reach Career Agent right now.'
      );
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleClearChat = () => {
    setChatError(null);
    setState((prev) => ({
      ...prev,
      chatMessages: [],
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleAcceptProposedAction = (messageId: string, actionId: string) => {
    const targetMsg = state.chatMessages.find((m) => m.id === messageId);
    const targetAction = targetMsg?.proposedActions?.find((a) => a.id === actionId);
    if (!targetAction || targetAction.status !== 'pending') return;

    if (targetAction.type === 'generate_weekly_plan') {
      setState((prev) => ({
        ...prev,
        chatMessages: updateProposedActionStatus(prev.chatMessages, messageId, actionId, 'accepted'),
        updatedAt: new Date().toISOString(),
      }));
      void handleGenerateWeeklyPlan();
      return;
    }

    setState((prev) => {
      const msg = prev.chatMessages.find((m) => m.id === messageId);
      const act = msg?.proposedActions?.find((a) => a.id === actionId);
      if (!act || act.status !== 'pending') return prev;

      const applied = applyProposedActionEffects({
        action: act,
        weeklyPlan: prev.weeklyPlan,
        trackedOpportunities: prev.trackedOpportunities,
        opportunities: prev.opportunities,
      });

      return {
        ...prev,
        weeklyPlan: applied.weeklyPlan,
        trackedOpportunities: applied.trackedOpportunities,
        chatMessages: updateProposedActionStatus(prev.chatMessages, messageId, actionId, 'accepted'),
        updatedAt: new Date().toISOString(),
      };
    });
  };

  const handleDismissProposedAction = (messageId: string, actionId: string) => {
    setState((prev) => ({
      ...prev,
      chatMessages: updateProposedActionStatus(prev.chatMessages, messageId, actionId, 'dismissed'),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleGenerateWeeklyPlan = async () => {
    if (!state.profile || isWeeklyLoading) return;
    setIsWeeklyLoading(true);
    setWeeklyError(null);

    try {
      const days = await generateAgentWeeklyPlan({
        profile: state.profile,
        analysis: state.analysis,
        completedDays: state.completedDays,
        trackedOpportunities: state.trackedOpportunities,
        memoryFacts: activeMemoryFacts,
      });

      setState((prev) => ({
        ...prev,
        weeklyPlan: days,
        completedWeeklyActionIds: [],
        updatedAt: new Date().toISOString(),
      }));
    } catch (err) {
      setWeeklyError(
        err instanceof Error ? err.message : 'Unable to generate your weekly plan right now.'
      );
    } finally {
      setIsWeeklyLoading(false);
    }
  };

  const handleFillEmptyWeeklyDays = async () => {
    if (!state.profile || isWeeklyLoading) return;
    setIsWeeklyLoading(true);
    setWeeklyError(null);

    try {
      const days = await generateAgentWeeklyPlan({
        profile: state.profile,
        analysis: state.analysis,
        completedDays: state.completedDays,
        trackedOpportunities: state.trackedOpportunities,
        memoryFacts: activeMemoryFacts,
      });

      setState((prev) => ({
        ...prev,
        weeklyPlan: mergeEmptyWeeklyDays(prev.weeklyPlan, days),
        updatedAt: new Date().toISOString(),
      }));
    } catch (err) {
      setWeeklyError(
        err instanceof Error ? err.message : 'Unable to generate tasks for empty days right now.'
      );
    } finally {
      setIsWeeklyLoading(false);
    }
  };

  const handleToggleWeeklyAction = (actionId: string) => {
    setState((prev) => ({
      ...prev,
      completedWeeklyActionIds: toggleWeeklyAction(prev.completedWeeklyActionIds, actionId),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleAddWeeklyTask = (
    day: number,
    title: string,
    category: WeeklyActionCategory,
    minutes: number
  ) => {
    setState((prev) => ({
      ...prev,
      weeklyPlan: addTaskToWeeklyPlan(prev.weeklyPlan, title, category, minutes, day),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleRemoveWeeklyAction = (actionId: string) => {
    setState((prev) => {
      const next = removeWeeklyAction(prev.weeklyPlan, prev.completedWeeklyActionIds, actionId);
      return {
        ...prev,
        weeklyPlan: next.weeklyPlan,
        completedWeeklyActionIds: next.completedWeeklyActionIds,
        updatedAt: new Date().toISOString(),
      };
    });
  };

  const handleMoveWeeklyAction = (actionId: string, targetDay: number) => {
    setState((prev) => ({
      ...prev,
      weeklyPlan: moveWeeklyAction(prev.weeklyPlan, actionId, targetDay),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleUpdateMemoryFact = (id: string, value: string) => {
    setState((prev) => {
      const current =
        prev.memoryFacts !== null
          ? prev.memoryFacts
          : buildInitialMemoryFacts(prev.profile, prev.analysis, prev.trackedOpportunities);
      return {
        ...prev,
        memoryFacts: updateMemoryFact(current, id, value),
        updatedAt: new Date().toISOString(),
      };
    });
  };

  const handleDeleteMemoryFact = (id: string) => {
    setState((prev) => {
      const current =
        prev.memoryFacts !== null
          ? prev.memoryFacts
          : buildInitialMemoryFacts(prev.profile, prev.analysis, prev.trackedOpportunities);
      return {
        ...prev,
        memoryFacts: deleteMemoryFact(current, id),
        updatedAt: new Date().toISOString(),
      };
    });
  };

  const handleAddMemoryFact = (label: string, value: string) => {
    setState((prev) => {
      const current =
        prev.memoryFacts !== null
          ? prev.memoryFacts
          : buildInitialMemoryFacts(prev.profile, prev.analysis, prev.trackedOpportunities);
      return {
        ...prev,
        memoryFacts: addMemoryFact(current, label, value),
        updatedAt: new Date().toISOString(),
      };
    });
  };

  const handleSyncMemoryFacts = () => {
    setState((prev) => ({
      ...prev,
      memoryFacts: buildInitialMemoryFacts(prev.profile, prev.analysis, prev.trackedOpportunities),
      updatedAt: new Date().toISOString(),
    }));
  };

  // Show Onboarding on first visit or when user clicks the Profile button
  if (!state.profile || isEditingProfile) {
    return (
      <OnboardingForm
        initialProfile={state.profile}
        isEditing={state.profile !== null}
        onSave={handleSaveProfile}
        onCancel={state.profile ? () => setIsEditingProfile(false) : undefined}
      />
    );
  }

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={(tab) => {
        if (tab === 'opportunities') {
          setOpportunitiesSubView('discover');
        }
        setActiveTab(tab);
      }}
      onOpenProfile={() => setIsEditingProfile(true)}
      profile={state.profile}
    >
      {activeTab === 'dashboard' && (
        <DashboardView
          profile={state.profile}
          analysis={state.analysis}
          completedDays={state.completedDays}
          trackedOpportunities={state.trackedOpportunities}
          isLoading={isAnalyzing}
          errorMessage={analysisError}
          onToggleDay={handleToggleDay}
          onNavigateTab={setActiveTab}
          onOpenTracker={() => {
            setOpportunitiesSubView('tracker');
            setActiveTab('opportunities');
          }}
          onRunAnalysis={handleTriggerAnalysisFromDashboard}
          onEditProfile={() => setIsEditingProfile(true)}
        />
      )}

      {activeTab === 'skill-gap' && (
        <SkillGapView
          profile={state.profile}
          analysis={state.analysis}
          completedDays={state.completedDays}
          isLoading={isAnalyzing}
          errorMessage={analysisError}
          onGenerate={() => {
            if (state.profile) {
              void runAnalysis(state.profile);
            }
          }}
          onToggleDay={handleToggleDay}
        />
      )}

      {activeTab === 'opportunities' && (
        <OpportunitiesView
          key={opportunitiesSubView}
          profile={state.profile}
          opportunities={state.opportunities}
          opportunitiesSource={state.opportunitiesSource}
          groundingLinks={groundingLinks}
          trackedOpportunities={state.trackedOpportunities}
          isLoading={isLoadingOpportunities}
          errorMessage={opportunitiesError}
          initialSubView={opportunitiesSubView}
          onRefresh={() => {
            if (state.profile) {
              void runOpportunitiesFetch(state.profile, state.analysis?.gaps ?? []);
            }
          }}
          onTrack={handleTrackOpportunity}
          onMoveColumn={handleMoveTrackedColumn}
          onUpdateNote={handleUpdateTrackedNote}
          onUpdateReminder={handleUpdateTrackedReminder}
          onRemoveTracked={handleRemoveTracked}
        />
      )}

      {activeTab === 'career-agent' && (
        <CareerAgentView
          profile={state.profile}
          chatMessages={state.chatMessages}
          weeklyPlan={state.weeklyPlan}
          completedWeeklyActionIds={state.completedWeeklyActionIds}
          memoryFacts={activeMemoryFacts}
          isChatLoading={isChatLoading}
          chatError={chatError}
          isWeeklyLoading={isWeeklyLoading}
          weeklyError={weeklyError}
          onSendMessage={handleSendAgentMessage}
          onClearChat={handleClearChat}
          onAcceptAction={handleAcceptProposedAction}
          onDismissAction={handleDismissProposedAction}
          onGenerateWeek={handleGenerateWeeklyPlan}
          onFillEmptyDays={handleFillEmptyWeeklyDays}
          onToggleWeeklyAction={handleToggleWeeklyAction}
          onAddWeeklyTask={handleAddWeeklyTask}
          onRemoveWeeklyAction={handleRemoveWeeklyAction}
          onMoveWeeklyAction={handleMoveWeeklyAction}
          onUpdateMemoryFact={handleUpdateMemoryFact}
          onDeleteMemoryFact={handleDeleteMemoryFact}
          onAddMemoryFact={handleAddMemoryFact}
          onSyncMemoryFacts={handleSyncMemoryFacts}
        />
      )}
    </AppShell>
  );
}
