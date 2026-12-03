import {
  Bot,
  Briefcase,
  Building2,
  Compass,
  FolderKanban,
  Gauge,
  GraduationCap,
  Map,
  UserCheck,
  X,
} from "lucide-react";
import type { SectionId, StudentProfile } from "../types/pathora";

interface SidebarProps {
  activeSection: SectionId;
  onSelectSection: (section: SectionId) => void;
  profile: StudentProfile | null;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onEditProfile: () => void;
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
  mobileOpen,
  onCloseMobile,
  onEditProfile,
}: SidebarProps) {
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
        <div className="p-3 border-t border-[#3B302B]">
          <button
            type="button"
            onClick={() => {
              onEditProfile();
              onCloseMobile();
            }}
            className="w-full text-left px-3 py-2.5 rounded-lg bg-[#211B19] hover:bg-[#29211E] transition-colors border border-[#3B302B] hover:border-[#56453E] focus-visible:outline-2 focus-visible:outline-[#FF743D]"
          >
            <p className="text-xs font-semibold text-[#FFF1E8] truncate">
              {profile.name}
            </p>
            <p className="mt-0.5 text-[11px] text-[#B9A69B] truncate">
              {profile.targetCareer || profile.careerGoal}
            </p>
          </button>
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
        <div className="fixed inset-0 z-50 lg:hidden flex">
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
