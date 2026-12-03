import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Plus,
  RefreshCw,
  X,
} from "lucide-react";
import type { PathoraState, SectionId } from "../types/pathora";
import {
  calculateSkillReadiness,
  generateDemoWeeklyPlan,
} from "../data/demoEngine";

interface DashboardViewProps {
  state: PathoraState;
  isSyncing?: boolean;
  onReassessCareer?: () => void;
  onNavigate: (section: SectionId) => void;
  onAddSkill: (skill: string) => void;
  onRemoveSkill: (skill: string) => void;
  onToggleTask: (milestoneId: string, taskId: string) => void;
  onEditProfile: () => void;
}

export function DashboardView({
  state,
  isSyncing = false,
  onReassessCareer,
  onNavigate,
  onAddSkill,
  onRemoveSkill,
  onToggleTask,
  onEditProfile,
}: DashboardViewProps) {
  const [newSkill, setNewSkill] = useState("");
  const [showModules, setShowModules] = useState(false);

  const profile = state.profile;
  if (!profile) return null;

  const activeTarget = profile.targetCareer || profile.careerGoal;

  const totalTasks = state.roadmap.reduce((acc, m) => acc + m.tasks.length, 0);
  const completedTasks = state.roadmap.reduce(
    (acc, m) => acc + m.tasks.filter((t) => t.completed).length,
    0
  );
  const roadmapPercent =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const readiness = calculateSkillReadiness(
    state.skillGapReport,
    activeTarget,
    state.syncMeta?.staleModules?.skillGap
  );

  const activeProjectsCount = state.projects.filter(
    (p) => p.status !== "Suggested"
  ).length;
  const ghDone = state.githubChecklist.filter((g) => g.completed).length;

  const nextMilestone = state.roadmap.find((m) =>
    m.tasks.some((t) => !t.completed)
  );

  const isWeeklyPlanCurrent =
    Boolean(state.weeklyActionPlan) &&
    !state.syncMeta?.staleModules?.weeklyPlan;

  const computedGuidance = isWeeklyPlanCurrent
    ? state.weeklyActionPlan!.nextBestAction
    : generateDemoWeeklyPlan(state).nextBestAction;

  const handleSkillSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkill.trim()) return;
    onAddSkill(newSkill);
    setNewSkill("");
  };

  const moduleSummaries: Array<{
    title: string;
    detail: string;
    actionLabel: string;
    target: SectionId;
  }> = [
    {
      title: "Discover Paths",
      detail: state.discoveryAssessment
        ? `Assessment complete · ${state.discoveryAssessment.dominantStyle} · Aptitude ${state.discoveryAssessment.aptitudeScore}/${state.discoveryAssessment.aptitudeTotal}`
        : "Take the interest quiz and aptitude check to calibrate career matches.",
      actionLabel: "Open Discover",
      target: "discovery",
    },
    {
      title: "Learn & Upskill",
      detail: !readiness.hasData
        ? `Run a skill gap check for ${activeTarget} to map missing skills.`
        : readiness.isOutdated
          ? `Skill gap report reflects ${state.skillGapReport?.targetCareer}. Reassess to sync.`
          : readiness.missingCount > 0
            ? `${readiness.missingCount} skill gaps mapped for ${activeTarget}.`
            : `Core skills matched for ${activeTarget}.`,
      actionLabel: "Open Learn & Upskill",
      target: "skill-gap",
    },
    {
      title: "Build & Showcase",
      detail: `${activeProjectsCount} active projects · ${ghDone}/${state.githubChecklist.length} GitHub checklist items complete.`,
      actionLabel: "Open Build & Showcase",
      target: "projects",
    },
    {
      title: "Internships & Jobs",
      detail: `${state.jobApplications.length} tracked applications · ${state.bookmarkedOpportunityIds.length} saved opportunities.`,
      actionLabel: "Open Internships & Jobs",
      target: "jobs",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Focused Hero: Target Career & Primary Next Action */}
      <section className="ember-card-hero rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            {state.isDemoProfile && (
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#FFAA79]">
                SAMPLE DEMO PROFILE
              </p>
            )}
            <p className="text-xs text-[#B9A69B]">
              {profile.educationYear} · {profile.branch}
            </p>
            <h2 className="font-display text-2xl font-bold text-[#FFF1E8] text-balance">
              Welcome back, {profile.name.split(" ")[0]}
            </h2>
            <p className="text-sm text-[#B9A69B]">
              Target Career:{" "}
              <span className="text-[#FFF1E8] font-medium">{activeTarget}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate(computedGuidance.targetModule)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold ember-btn-primary whitespace-nowrap"
            >
              <span>{computedGuidance.ctaLabel}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onEditProfile}
              className="px-3.5 py-2 rounded-lg text-xs font-medium ember-btn-secondary whitespace-nowrap"
            >
              Edit Profile
            </button>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-[#3B302B] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#FFAA79]">
              Next Best Action · {computedGuidance.title}
            </p>
            <p className="mt-0.5 text-xs text-[#B9A69B]">
              {computedGuidance.reason}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("agent")}
            className="text-xs font-medium text-[#FFD0AE] hover:text-[#FF743D] transition-colors whitespace-nowrap shrink-0 text-left"
          >
            Ask AI Career Agent
          </button>
        </div>
      </section>

      {/* Essential Metrics: 3 Calm Summary Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="ember-card rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-xs text-[#B9A69B]">Skill Readiness</p>
            {readiness.isOutdated && (
              <span className="text-[11px] font-medium text-[#FFAA79]">
                Needs reassessment
              </span>
            )}
          </div>
          <p className="font-mono text-2xl font-semibold text-[#FF743D] tabular-nums">
            {readiness.hasData && readiness.percent !== null
              ? `${readiness.percent}%`
              : "—"}
          </p>
          <div className="space-y-2">
            <div className="h-1.5 w-full rounded-full ember-progress-track overflow-hidden">
              <div
                className="h-full ember-progress-fill transition-all duration-200"
                style={{
                  width: `${
                    readiness.hasData && readiness.percent !== null
                      ? readiness.percent
                      : 0
                  }%`,
                }}
              />
            </div>
            <div className="flex items-center justify-between gap-2 text-xs text-[#B9A69B] tabular-nums">
              <span>
                {readiness.hasData
                  ? `${readiness.existingCount} matched · ${readiness.missingCount} gaps`
                  : "Skill gap check needed"}
              </span>
              {(!readiness.hasData || readiness.isOutdated) && (
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={() =>
                    onReassessCareer
                      ? onReassessCareer()
                      : onNavigate("skill-gap")
                  }
                  className="inline-flex items-center gap-1 text-[#FFD0AE] hover:text-[#FF743D] font-medium whitespace-nowrap"
                >
                  {readiness.isOutdated && (
                    <RefreshCw
                      className={`h-3 w-3 ${isSyncing ? "animate-spin" : ""}`}
                    />
                  )}
                  <span>{readiness.hasData ? "Reassess" : "Run Check"}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="ember-card rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-xs text-[#B9A69B]">Next Milestone</p>
            <span className="font-mono text-xs text-[#B9A69B] tabular-nums">
              {roadmapPercent}%
            </span>
          </div>
          <p className="text-sm font-semibold text-[#FFF1E8] truncate">
            {nextMilestone
              ? nextMilestone.title
              : totalTasks > 0
                ? "All roadmap milestones complete"
                : "No milestones yet"}
          </p>
          <div className="space-y-2">
            <div className="h-1.5 w-full rounded-full ember-progress-track overflow-hidden">
              <div
                className="h-full ember-progress-fill transition-all duration-200"
                style={{ width: `${roadmapPercent}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-[#B9A69B] tabular-nums">
              <span>
                {completedTasks} of {totalTasks} tasks complete
              </span>
              <button
                type="button"
                onClick={() => onNavigate("roadmap")}
                className="text-[#FFD0AE] hover:text-[#FF743D] font-medium whitespace-nowrap"
              >
                Open Roadmap
              </button>
            </div>
          </div>
        </div>

        <div className="ember-card rounded-xl p-5 flex flex-col justify-between gap-3">
          <p className="text-xs text-[#B9A69B]">Portfolio & Pipeline</p>
          <div className="flex items-baseline gap-4 tabular-nums">
            <span className="font-mono text-2xl font-semibold text-[#FFF1E8]">
              {activeProjectsCount}
            </span>
            <span className="text-xs text-[#B9A69B]">
              active projects · {state.jobApplications.length} applications
            </span>
          </div>
          <div className="flex items-center justify-between text-xs text-[#B9A69B] tabular-nums">
            <span>
              {ghDone}/{state.githubChecklist.length} GitHub checks
            </span>
            <button
              type="button"
              onClick={() => onNavigate("projects")}
              className="text-[#FFD0AE] hover:text-[#FF743D] font-medium whitespace-nowrap"
            >
              Build & Showcase
            </button>
          </div>
        </div>
      </section>

      {/* Core Workspace: Next Milestone Tasks + Skill Toolkit */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 ember-card rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-semibold text-[#FFF1E8]">
                {nextMilestone
                  ? `Current Milestone: ${nextMilestone.title}`
                  : "Roadmap Tasks"}
              </h3>
              <p className="mt-0.5 text-xs text-[#B9A69B]">
                {nextMilestone
                  ? `${nextMilestone.horizon ?? "Short-Term"} · ${nextMilestone.duration}`
                  : "Check off tasks directly as you complete study blocks."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("roadmap")}
              className="text-xs font-medium text-[#FFD0AE] hover:text-[#FF743D] transition-colors whitespace-nowrap"
            >
              Full Roadmap
            </button>
          </div>

          {nextMilestone ? (
            <ul className="divide-y divide-[#3B302B]">
              {nextMilestone.tasks.slice(0, 4).map((task) => (
                <li key={task.id} className="py-1.5 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    onClick={() => onToggleTask(nextMilestone.id, task.id)}
                    className="w-full flex items-start gap-2.5 text-left py-2 px-2 rounded-lg hover:bg-[#29211E] transition-colors"
                  >
                    {task.completed ? (
                      <CheckCircle2 className="h-4 w-4 text-[#FF743D] shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="h-4 w-4 text-[#8D7A70] shrink-0 mt-0.5" />
                    )}
                    <span
                      className={`text-sm ${
                        task.completed
                          ? "line-through text-[#8D7A70]"
                          : "text-[#FFF1E8]"
                      }`}
                    >
                      {task.label}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[#B9A69B]">
              {totalTasks > 0
                ? "All current roadmap tasks are complete. Visit Roadmap to add a new milestone."
                : "No roadmap milestones yet. Visit Roadmap to generate one."}
            </p>
          )}
        </section>

        <section className="lg:col-span-5 ember-card rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-semibold text-[#FFF1E8]">
                Skill Toolkit ({profile.skills.length})
              </h3>
              <p className="mt-0.5 text-xs text-[#B9A69B]">
                Skills immediately update your gap readiness.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("skill-gap")}
              className="text-xs font-medium text-[#FFD0AE] hover:text-[#FF743D] transition-colors whitespace-nowrap"
            >
              Skill Gap
            </button>
          </div>

          <form onSubmit={handleSkillSubmit} className="flex gap-2">
            <input
              type="text"
              value={newSkill}
              onChange={(e) => setNewSkill(e.target.value)}
              placeholder="Add skill (e.g. Docker, SQL)"
              className="flex-1 min-w-0 px-3 py-2 rounded-lg ember-input text-xs"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg text-xs font-semibold ember-btn-primary whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </form>

          {profile.skills.length === 0 ? (
            <p className="text-xs text-[#B9A69B]">
              No skills listed yet. Add your first skill above.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {profile.skills.map((skill) => (
                <button
                  key={skill}
                  type="button"
                  onClick={() => onRemoveSkill(skill)}
                  title={`Remove ${skill}`}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs bg-[#171413] text-[#FFF1E8] border border-[#3B302B] hover:border-[#FF743D]/60 transition-colors"
                >
                  <span>{skill}</span>
                  <X className="h-3 w-3 text-[#8D7A70]" />
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Progressive Disclosure: Connected CareerOS Modules */}
      <section className="ember-card rounded-xl">
        <button
          type="button"
          onClick={() => setShowModules((prev) => !prev)}
          aria-expanded={showModules}
          className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#29211E]/50 rounded-xl transition-colors"
        >
          <div>
            <h3 className="font-display text-sm font-semibold text-[#FFF1E8]">
              Workspace Modules Overview
            </h3>
            <p className="mt-0.5 text-xs text-[#B9A69B]">
              View status across Discover, Learn & Upskill, Build & Showcase, and Internships & Jobs.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#FFD0AE] shrink-0 whitespace-nowrap">
            <span>{showModules ? "Hide" : "Show Modules"}</span>
            {showModules ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </span>
        </button>

        {showModules && (
          <div className="px-6 pb-6 pt-2 border-t border-[#3B302B] grid grid-cols-1 md:grid-cols-2 gap-4">
            {moduleSummaries.map((step) => (
              <div
                key={step.title}
                className="py-3 border-b border-[#3B302B] last:border-b-0 md:last:border-b flex flex-col justify-between gap-2"
              >
                <div>
                  <h4 className="text-sm font-semibold text-[#FFF1E8]">
                    {step.title}
                  </h4>
                  <p className="mt-1 text-xs text-[#B9A69B] leading-relaxed">
                    {step.detail}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(step.target)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#FFD0AE] hover:text-[#FF743D] transition-colors w-fit"
                >
                  <span>{step.actionLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
