import { Menu, RefreshCw, SlidersHorizontal } from "lucide-react";
import type { SectionId } from "../types/pathora";

interface TopBarProps {
  activeSection: SectionId;
  targetCareer: string;
  aiAvailable: boolean;
  useDemoMode: boolean;
  isDemoProfile?: boolean;
  hasStaleModules?: boolean;
  isSyncing?: boolean;
  onReassessCareer?: () => void;
  onToggleDemoMode: () => void;
  onOpenMobileNav: () => void;
  onEditProfile: () => void;
}

const SECTION_TITLES: Record<SectionId, string> = {
  dashboard: "Dashboard",
  discovery: "Discover",
  roadmap: "Roadmap",
  "skill-gap": "Learn & Upskill",
  projects: "Build & Showcase",
  opportunities: "Opportunities",
  identity: "Professional Identity",
  jobs: "Internships & Jobs",
  agent: "Your AI Career Agent",
};

export function TopBar({
  activeSection,
  targetCareer,
  aiAvailable,
  useDemoMode,
  isDemoProfile = false,
  hasStaleModules = false,
  isSyncing = false,
  onReassessCareer,
  onToggleDemoMode,
  onOpenMobileNav,
  onEditProfile,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#101010]/95 backdrop-blur-sm border-b border-[#3B302B]">
      <div className="flex items-center justify-between gap-4 px-4 sm:px-6 lg:px-10 h-14">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileNav}
            aria-label="Open navigation menu"
            className="lg:hidden p-1.5 -ml-1.5 rounded-lg text-[#FFF1E8] hover:bg-[#211B19] focus-visible:outline-2 focus-visible:outline-[#FF743D]"
          >
            <Menu className="h-5 w-5" />
          </button>
          <img
            src="/pathora-logo.png"
            alt="PATHORA"
            className="lg:hidden h-7 w-7 object-contain shrink-0"
          />
          <div className="min-w-0 flex items-center gap-2 text-sm">
            <span className="text-[#8D7A70] hidden sm:inline whitespace-nowrap">
              PATHORA
            </span>
            <span className="text-[#56453E] hidden sm:inline" aria-hidden="true">
              /
            </span>
            <h1 className="font-display font-semibold text-[#FFF1E8] truncate">
              {SECTION_TITLES[activeSection]}
            </h1>
          </div>
        </div>

        <div className="hidden xl:flex items-center gap-2 text-xs text-[#8D7A70] truncate max-w-xs">
          <span>Target</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#B9A69B] font-medium truncate">
            {targetCareer || "Not set"}
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {isDemoProfile && (
            <span className="inline-flex items-center px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md text-[10px] font-semibold uppercase tracking-wider bg-[#FF743D]/15 text-[#FFAA79] border border-[#FF743D]/40 whitespace-nowrap shrink-0">
              SAMPLE DEMO PROFILE
            </span>
          )}
          {onReassessCareer && (hasStaleModules || isSyncing) && (
            <button
              type="button"
              disabled={isSyncing}
              onClick={onReassessCareer}
              title="Regenerate outdated recommendations for your current profile and target career"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#FF743D]/55 bg-[#FF743D]/12 text-[#FFD0AE] hover:bg-[#FF743D]/20 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF743D]"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-[#FF743D] ${isSyncing ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">
                {isSyncing ? "Syncing..." : "Reassess Career"}
              </span>
            </button>
          )}

          {aiAvailable ? (
            <button
              type="button"
              onClick={onToggleDemoMode}
              title="Toggle between Live Gemini AI and Demo Mode"
              className="px-3 py-1.5 rounded-lg text-xs font-medium border border-[#3B302B] bg-[#171413] text-[#B9A69B] hover:text-[#FFF1E8] hover:border-[#56453E] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF743D]"
            >
              {useDemoMode ? "Demo Mode" : "Live Gemini AI"}
            </button>
          ) : (
            <span className="text-xs text-[#B9A69B] whitespace-nowrap shrink-0">
              Demo Mode
            </span>
          )}

          <button
            type="button"
            onClick={onEditProfile}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ember-btn-secondary whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF743D]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#FF743D]" />
            <span className="hidden sm:inline">Edit Profile</span>
          </button>
        </div>
      </div>
    </header>
  );
}
