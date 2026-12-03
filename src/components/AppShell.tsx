import React from 'react';
import { Bot, Briefcase, Compass, LayoutDashboard, UserRound } from 'lucide-react';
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
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20 md:pb-10">
      {/* Top Bar: 3-zone contract on desktop, compact bar on mobile */}
      <header className="sticky top-0 z-30 h-14 border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Brand wordmark only */}
          <a
            href="#dashboard"
            onClick={(e) => {
              e.preventDefault();
              onSelectTab('dashboard');
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            CareerOS
          </a>

          {/* Zone 2: Desktop single-line nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-blue-600'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[15px] h-0.5 bg-blue-600"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary profile action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onOpenProfile}
              aria-label={`Edit profile for ${profile.name}`}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
            >
              <span
                aria-hidden="true"
                className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-blue-600 font-display text-xs font-semibold text-white"
              >
                {initials}
              </span>
              <span className="max-w-[120px] truncate">{profile.name.split(' ')[0]}</span>
              <UserRound className="h-3.5 w-3.5 text-slate-400" aria-hidden={true} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
        {children}
      </main>

      {/* Mobile Bottom Tab Bar (< md) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden"
      >
        <div className="grid h-[60px] grid-cols-4 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex h-full min-h-[44px] flex-col items-center justify-center gap-1 transition-colors ${
                  active ? 'text-blue-600' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden={true} />
                <span className="text-[11px] font-medium tracking-tight whitespace-nowrap">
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
