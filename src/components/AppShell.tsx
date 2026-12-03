import React from 'react';
import { Bot, Briefcase, Compass, LayoutDashboard } from 'lucide-react';
import type { StudentProfile, TabId } from '../types/career';
import { getInitials } from '../utils/careerLogic';

interface AppShellProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onOpenProfile: () => void;
  profile: StudentProfile;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: TabId;
  label: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'skill-gap', label: 'Skill Gap', icon: Compass },
  { id: 'opportunities', label: 'Opportunities', icon: Briefcase },
  { id: 'career-agent', label: 'Career Agent', icon: Bot },
];

export function AppShell({
  activeTab,
  onSelectTab,
  onOpenProfile,
  profile,
  children,
}: AppShellProps) {
  const initials = getInitials(profile.name);

  return (
    <div className="min-h-screen bg-[#F4F7F8] text-[#0F172A] pb-20 md:pb-14">
      {/* Top Bar: 3-zone structure on desktop, compact bar on mobile */}
      <header className="sticky top-0 z-30 h-14 border-t-2 border-t-[#0F766E] border-b border-[#DCE4E7] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Single-element display wordmark */}
          <a
            href="#dashboard"
            onClick={(e) => {
              e.preventDefault();
              onSelectTab('dashboard');
            }}
            className="font-display text-[19px] font-bold tracking-[-0.008em] text-[#0F172A] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
          >
            Career<span className="text-[#0F766E]">OS</span>
          </a>

          {/* Zone 2: Desktop single-line nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex h-full items-center gap-7"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative inline-flex h-full items-center text-[14px] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] ${
                    active
                      ? 'font-semibold text-[#0F766E]'
                      : 'font-medium text-[#334155] hover:text-[#0F172A]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-[#0F766E]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single profile action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onOpenProfile}
              aria-label={`Edit profile for ${profile.name}`}
              className="inline-flex min-h-[36px] items-center gap-2 rounded-md border border-[#DCE4E7] bg-[#F8FAFB] px-2.5 py-1 text-[13px] font-medium text-[#0F172A] transition-colors hover:border-[#0F766E]/40 hover:bg-[#EAF4F2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] whitespace-nowrap shrink-0"
            >
              <span
                aria-hidden="true"
                className="inline-flex h-5 w-5 items-center justify-center rounded-[4px] bg-[#0F766E] text-[10px] font-semibold text-white tabular-nums"
              >
                {initials}
              </span>
              <span className="max-w-[120px] truncate">{profile.name.split(' ')[0]}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6 lg:py-9">
        {children}
      </main>

      {/* Mobile Bottom Tab Bar (< md) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#DCE4E7] bg-white/95 backdrop-blur-md md:hidden"
      >
        <div className="grid h-[58px] grid-cols-4 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex h-full min-h-[44px] flex-col items-center justify-center gap-0.5 transition-colors ${
                  active ? 'text-[#0F766E]' : 'text-[#334155] hover:text-[#0F172A]'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 inset-x-4 h-[2px] bg-[#0F766E]"
                  />
                )}
                <Icon className="h-[18px] w-[18px]" aria-hidden={true} />
                <span className="text-[11px] font-medium whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
