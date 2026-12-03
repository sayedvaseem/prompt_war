import { useCallback, useEffect, useRef, useState } from 'react';
import { AppShell } from './components/AppShell';
import { DashboardView } from './components/DashboardView';
import { OnboardingForm } from './components/OnboardingForm';
import { OpportunitiesView } from './components/OpportunitiesView';
import { PlaceholderTabView } from './components/PlaceholderTabView';
import { SkillGapView } from './components/SkillGapView';
import type {
  CareerOSPersistedState,
  RankedOpportunity,
  SkillGapItem,
  StudentProfile,
  TabId,
  TrackerColumn,
} from './types/career';
import { fetchRankedOpportunities, fetchSkillGapAnalysis } from './utils/api';
import {
  createDemoProfile,
  haveProfileDiagnosticInputsChanged,
  moveTrackedOpportunity,
  parsePersistedState,
  removeTrackedOpportunity,
  STORAGE_KEY,
  togglePlanDay,
  trackOpportunity,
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
  const hasAutoFetchedOppRef = useRef<boolean>(false);
  const analysisReqIdRef = useRef<number>(0);
  const oppReqIdRef = useRef<number>(0);

  // Persist profile, analysis, opportunities, tracker, and checklist progress in localStorage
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
        <PlaceholderTabView
          tab="career-agent"
          profile={state.profile}
          onNavigateTab={setActiveTab}
        />
      )}
    </AppShell>
  );
}
