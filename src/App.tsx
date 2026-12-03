import { useCallback, useEffect, useState } from 'react';
import { AppShell } from './components/AppShell';
import { DashboardView } from './components/DashboardView';
import { OnboardingForm } from './components/OnboardingForm';
import { PlaceholderTabView } from './components/PlaceholderTabView';
import { SkillGapView } from './components/SkillGapView';
import type { CareerOSPersistedState, StudentProfile, TabId } from './types/career';
import { fetchSkillGapAnalysis } from './utils/api';
import {
  createDemoProfile,
  parsePersistedState,
  STORAGE_KEY,
  togglePlanDay,
} from './utils/careerLogic';

function loadInitialState(): CareerOSPersistedState {
  if (typeof window === 'undefined') {
    return { profile: null, analysis: null, completedDays: [], updatedAt: null };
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
  const [isEditingProfile, setIsEditingProfile] = useState<boolean>(false);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  // Persist profile, analysis results, and checklist progress in localStorage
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
    setIsAnalyzing(true);
    setAnalysisError(null);
    try {
      const result = await fetchSkillGapAnalysis(targetProfile);
      setState((prev) => ({
        ...prev,
        analysis: result,
        completedDays: [],
        updatedAt: new Date().toISOString(),
      }));
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to reach CareerOS analysis service. Please try again.';
      setAnalysisError(message);
    } finally {
      setIsAnalyzing(false);
    }
  }, []);

  const handleSaveProfile = (savedProfile: StudentProfile) => {
    const isFirstOnboarding = state.profile === null;
    setState((prev) => ({
      ...prev,
      profile: savedProfile,
      updatedAt: new Date().toISOString(),
    }));
    setIsEditingProfile(false);
    setAnalysisError(null);

    if (isFirstOnboarding) {
      setActiveTab('dashboard');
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
      onSelectTab={setActiveTab}
      onOpenProfile={() => setIsEditingProfile(true)}
      profile={state.profile}
    >
      {activeTab === 'dashboard' && (
        <DashboardView
          profile={state.profile}
          analysis={state.analysis}
          completedDays={state.completedDays}
          onToggleDay={handleToggleDay}
          onNavigateTab={setActiveTab}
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

      {(activeTab === 'opportunities' || activeTab === 'career-agent') && (
        <PlaceholderTabView
          tab={activeTab}
          profile={state.profile}
          onNavigateTab={setActiveTab}
        />
      )}
    </AppShell>
  );
}
