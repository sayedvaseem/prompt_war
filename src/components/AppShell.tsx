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
    <div className="min-h-screen bg-[#F6F7F8] text-[#111318] pb-20 md:pb-12">
      {/* Top Bar: strict 3-zone structure on desktop, compact bar on mobile */}
      <header className="sticky top-0 z-30 h-14 border-b border-[#E4E6EB] bg-white">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
          {/* Zone 1: Brand wordmark */}
          <a
            href="#dashboard"
            onClick={(e) => {
              e.preventDefault();
              onSelectTab('dashboard');
            }}
            className="inline-flex items-center gap-2 font-display text-[17px] font-bold tracking-tight text-[#111318] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D665F]"
          >
            <span
              aria-hidden="true"
              className="inline-block h-2 w-2 rounded-[2px] bg-[#0D665F]"
            />
            CareerOS
          </a>

          {/* Zone 2: Desktop single-line nav */}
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
                  className={`relative inline-flex h-full items-center text-[13.5px] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D665F] ${
                    active
                      ? 'font-semibold text-[#111318]'
                      : 'font-medium text-[#525866] hover:text-[#111318]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-[#0D665F]"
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
              className="inline-flex min-h-[36px] items-center gap-2 rounded-md border border-[#E4E6EB] bg-white px-2.5 py-1 text-[13px] font-medium text-[#111318] transition-colors hover:border-[#C8CDD5] hover:bg-[#F6F7F8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D665F] whitespace-nowrap shrink-0"
            >
              <span
                aria-hidden="true"
                className="inline-flex h-5 w-5 items-center justify-center rounded-[4px] bg-[#111318] font-mono text-[10px] font-semibold text-white"
              >
                {initials}
              </span>
              <span className="max-w-[120px] truncate">{profile.name.split(' ')[0]}</span>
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
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#E4E6EB] bg-white/95 backdrop-blur-md md:hidden"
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
                  active ? 'text-[#0D665F]' : 'text-[#525866] hover:text-[#111318]'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 inset-x-4 h-[2px] bg-[#0D665F]"
                  />
                )}
                <Icon className="h-[18px] w-[18px]" aria-hidden={true} />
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
