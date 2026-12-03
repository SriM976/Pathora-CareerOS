import { useEffect } from "react";
import {
  Bot,
  Briefcase,
  Building2,
  Compass,
  FolderKanban,
  Gauge,
  GraduationCap,
  LogOut,
  Map,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";
import type { SectionId, StudentProfile } from "../types/pathora";

interface SidebarProps {
  activeSection: SectionId;
  onSelectSection: (section: SectionId) => void;
  profile: StudentProfile | null;
  isDemoProfile?: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onEditProfile: () => void;
  onExploreDemo?: () => void;
  onExitDemo?: () => void;
}

const NAV_ITEMS: Array<{
  id: SectionId;
  label: string;
  icon: typeof Gauge;
}> = [
  { id: "dashboard", label: "Dashboard", icon: Gauge },
  { id: "discovery", label: "Discover", icon: Compass },
  { id: "roadmap", label: "Roadmap", icon: Map },
  { id: "skill-gap", label: "Learn & Upskill", icon: GraduationCap },
  { id: "projects", label: "Build & Showcase", icon: FolderKanban },
  { id: "opportunities", label: "Opportunities", icon: Briefcase },
  { id: "identity", label: "Professional Identity", icon: UserCheck },
  { id: "jobs", label: "Internships & Jobs", icon: Building2 },
  { id: "agent", label: "AI Career Agent", icon: Bot },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  profile,
  isDemoProfile = false,
  mobileOpen,
  onCloseMobile,
  onEditProfile,
  onExploreDemo,
  onExitDemo,
}: SidebarProps) {
  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onCloseMobile();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const handleSelect = (id: SectionId) => {
    onSelectSection(id);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col bg-[#171413] border-r border-[#3B302B]">
      <div className="flex items-center justify-between px-4 h-14 border-b border-[#3B302B]">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/pathora-logo.png"
            alt="PATHORA logo"
            className="h-7 w-7 object-contain shrink-0"
          />
          <div className="min-w-0">
            <span className="font-display text-base font-bold tracking-tight text-[#FFF1E8] block leading-none">
              PATHORA
            </span>
            <p className="mt-0.5 text-[11px] text-[#B9A69B] truncate">
              Career Operating System
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-lg text-[#B9A69B] hover:text-[#FFF1E8] hover:bg-[#29211E] focus-visible:outline-2 focus-visible:outline-[#FF743D]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#FF743D] ${
                isActive
                  ? "ember-nav-active"
                  : "border border-transparent text-[#B9A69B] hover:text-[#FFF1E8] hover:bg-[#211B19]"
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  isActive ? "text-[#FF743D]" : "text-[#8D7A70]"
                }`}
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {profile && (
        <div className="p-3 border-t border-[#3B302B] space-y-2">
          <button
            type="button"
            onClick={() => {
              onEditProfile();
              onCloseMobile();
            }}
            className="w-full text-left px-3 py-2.5 rounded-lg bg-[#211B19] hover:bg-[#29211E] transition-colors border border-[#3B302B] hover:border-[#56453E] focus-visible:outline-2 focus-visible:outline-[#FF743D]"
          >
            {isDemoProfile && (
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#FFAA79] mb-0.5 truncate">
                SAMPLE DEMO PROFILE
              </p>
            )}
            <p className="text-xs font-semibold text-[#FFF1E8] truncate">
              {profile.name}
            </p>
            <p className="mt-0.5 text-[11px] text-[#B9A69B] truncate">
              {profile.targetCareer || profile.careerGoal}
            </p>
          </button>

          {isDemoProfile && onExitDemo ? (
            <button
              type="button"
              onClick={() => {
                onExitDemo();
                onCloseMobile();
              }}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#3B302B] bg-[#171413] text-[#B9A69B] hover:text-[#FFF1E8] hover:bg-[#211B19] transition-colors whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5 text-[#FF743D]" />
              <span>Exit Demo</span>
            </button>
          ) : !isDemoProfile && onExploreDemo ? (
            <button
              type="button"
              onClick={() => {
                onExploreDemo();
                onCloseMobile();
              }}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#FF743D]/30 bg-[#FF743D]/10 text-[#FFD0AE] hover:bg-[#FF743D]/20 transition-colors whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#FFAA79]" />
              <span>Explore Demo</span>
            </button>
          ) : null}
        </div>
      )}
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {navContent}
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div
            className="fixed inset-0 bg-black/70"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">
            {navContent}
          </div>
        </div>
      )}
    </>
  );
}
