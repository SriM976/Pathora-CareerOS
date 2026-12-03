import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Circle,
  FolderKanban,
  GitPullRequest,
  Plus,
  RefreshCw,
} from "lucide-react";
import type {
  GitHubChecklistItem,
  PortfolioProject,
  ProjectStatus,
  SkillGapReport,
  StudentProfile,
} from "../types/pathora";
import { SAMPLE_OPEN_SOURCE_STARTERS } from "../data/demoEngine";
import { suggestProjects } from "../services/aiClient";

interface ProjectBuilderViewProps {
  profile: StudentProfile;
  skillGapReport: SkillGapReport | null;
  projects: PortfolioProject[];
  githubChecklist: GitHubChecklistItem[];
  useDemoMode: boolean;
  isOutdated?: boolean;
  recordedTarget?: string;
  isSyncing?: boolean;
  onReassessCareer?: () => void;
  onSaveProjects: (suggested: PortfolioProject[]) => void;
  onUpdateStatus: (projectId: string, status: ProjectStatus) => void;
  onUpdateNotes: (projectId: string, notes: string) => void;
  onAddCustomProject: (title: string, summary: string, skillsText: string) => void;
  onToggleGithubChecklist: (itemId: string) => void;
  onEnableDemoMode: () => void;
}

const STATUS_OPTIONS: ProjectStatus[] = [
  "Suggested",
  "Planned",
  "In Progress",
  "Completed",
];

export function ProjectBuilderView({
  profile,
  skillGapReport,
  projects,
  githubChecklist,
  useDemoMode,
  isOutdated = false,
  recordedTarget,
  isSyncing = false,
  onReassessCareer,
  onSaveProjects,
  onUpdateStatus,
  onUpdateNotes,
  onAddCustomProject,
  onToggleGithubChecklist,
  onEnableDemoMode,
}: ProjectBuilderViewProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sourceMode, setSourceMode] = useState<"live" | "demo">(
    useDemoMode ? "demo" : "live"
  );
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const [skillLevel, setSkillLevel] = useState<
    "Beginner" | "Intermediate" | "Advanced"
  >("Intermediate");
  const [filterStatus, setFilterStatus] = useState<"All" | ProjectStatus>("All");
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customTitle, setCustomTitle] = useState("");
  const [customSummary, setCustomSummary] = useState("");
  const [customSkills, setCustomSkills] = useState("");
  const [expandedProjectIds, setExpandedProjectIds] = useState<
    Record<string, boolean>
  >({});
  const [showOpenSourceTracks, setShowOpenSourceTracks] = useState(false);

  const targetCareer = profile.targetCareer || profile.careerGoal;
  const missingSkills =
    skillGapReport?.missingSkills.map((m) => m.name) ?? [];

  const handleGenerate = async (forceDemo = useDemoMode) => {
    setLoading(true);
    setError(null);
    setFallbackNotice(null);
    try {
      const result = await suggestProjects(
        profile,
        targetCareer,
        missingSkills,
        forceDemo,
        skillLevel
      );
      onSaveProjects(result.data);
      setSourceMode(result.source);
      setFallbackNotice(
        !forceDemo && result.source === "demo" ? result.notice ?? null : null
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not generate projects."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim() || !customSummary.trim()) return;
    onAddCustomProject(customTitle, customSummary, customSkills);
    setCustomTitle("");
    setCustomSummary("");
    setCustomSkills("");
    setShowCustomForm(false);
  };

  const visibleProjects =
    filterStatus === "All"
      ? projects
      : projects.filter((p) => p.status === filterStatus);

  const ghDoneCount = githubChecklist.filter((i) => i.completed).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#FFF1E8]">
            Build & Showcase
          </h2>
          <p className="mt-1 text-sm text-[#B9A69B]">
            Portfolio projects for{" "}
            <span className="text-[#FFF1E8] font-medium">{targetCareer}</span>,
            GitHub readiness checks, and starter open-source tracks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <select
            value={skillLevel}
            onChange={(e) =>
              setSkillLevel(
                e.target.value as "Beginner" | "Intermediate" | "Advanced"
              )
            }
            aria-label="Project skill level"
            className="px-3 py-2 rounded-lg text-xs ember-input"
          >
            <option value="Beginner">Beginner Level</option>
            <option value="Intermediate">Intermediate Level</option>
            <option value="Advanced">Advanced Level</option>
          </select>

          <button
            type="button"
            onClick={() => setShowCustomForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium ember-btn-secondary whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5 text-[#FF743D]" />
            <span>Add Custom Project</span>
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => handleGenerate(useDemoMode)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold ember-btn-primary disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>
              {loading
                ? "Generating..."
                : projects.length > 0
                  ? "Suggest New Projects"
                  : "Generate Project Ideas"}
            </span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 ember-segment rounded-xl w-fit">
        {(["All", ...STATUS_OPTIONS] as const).map((tab) => {
          const active = filterStatus === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setFilterStatus(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap border ${
                active
                  ? "ember-tab-active"
                  : "border-transparent text-[#B9A69B] hover:text-[#FFF1E8]"
              }`}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {isOutdated && projects.length > 0 && (
        <div className="ember-card rounded-2xl p-4 border-[#FF743D]/45 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-[#FF965F] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-[#FFD0AE]">
                Project suggestions need reassessment for {targetCareer}
              </p>
              <p className="mt-0.5 text-xs text-[#B9A69B]">
                Suggested projects reflect{" "}
                {recordedTarget || "an earlier profile or target career"}. Refreshing keeps all Planned, In Progress, Completed, and custom projects intact.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={loading || isSyncing}
              onClick={() => handleGenerate(useDemoMode)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold ember-btn-primary disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              <span>Refresh Project Ideas</span>
            </button>
            {onReassessCareer && (
              <button
                type="button"
                disabled={loading || isSyncing}
                onClick={onReassessCareer}
                className="px-3.5 py-2 rounded-xl text-xs font-medium ember-btn-secondary disabled:opacity-60 whitespace-nowrap"
              >
                Reassess All Modules
              </button>
            )}
          </div>
        </div>
      )}

      {(useDemoMode || sourceMode === "demo" || fallbackNotice) &&
        projects.length > 0 && (
          <div className="px-4 py-3 rounded-xl ember-notice text-xs">
            {fallbackNotice ??
              `Demo Mode — Sample portfolio projects calibrated for ${targetCareer}. Update statuses to feed your resume & bio in Professional Identity.`}
          </div>
        )}

      {error && (
        <div className="ember-card rounded-2xl p-4 border-[#FF743D]/45 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-[#FF743D] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[#FFF1E8]">
                Could not load live project ideas
              </p>
              <p className="mt-0.5 text-xs text-[#B9A69B]">{error}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleGenerate(useDemoMode)}
              className="px-3.5 py-2 rounded-xl text-xs font-medium ember-btn-secondary"
            >
              Retry
            </button>
            {!useDemoMode && (
              <button
                type="button"
                onClick={() => {
                  onEnableDemoMode();
                  handleGenerate(true);
                }}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold ember-btn-primary"
              >
                Use Demo Mode
              </button>
            )}
          </div>
        </div>
      )}

      {showCustomForm && (
        <form
          onSubmit={handleCustomSubmit}
          className="ember-card rounded-2xl p-6 border-[#FF965F]/35 space-y-4"
        >
          <h3 className="font-display text-base font-semibold text-[#FFD0AE]">
            Add Your Own Portfolio Project
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              required
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="Project title"
              className="px-3.5 py-2.5 rounded-xl text-sm ember-input"
            />
            <input
              type="text"
              value={customSkills}
              onChange={(e) => setCustomSkills(e.target.value)}
              placeholder="Suggested technologies (comma-separated)"
              className="px-3.5 py-2.5 rounded-xl text-sm ember-input"
            />
          </div>
          <textarea
            rows={2}
            required
            value={customSummary}
            onChange={(e) => setCustomSummary(e.target.value)}
            placeholder="Project description and objective"
            className="w-full px-3.5 py-2.5 rounded-xl text-sm ember-input"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCustomForm(false)}
              className="px-4 py-2 rounded-xl text-xs font-medium ember-btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-semibold ember-btn-primary"
            >
              Save Project
            </button>
          </div>
        </form>
      )}

      {/* Portfolio Projects Grid */}
      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-72 ember-card rounded-2xl animate-pulse"
            />
          ))}
        </div>
      ) : visibleProjects.length === 0 ? (
        <div className="ember-card rounded-2xl p-10 text-center space-y-4">
          <div className="h-12 w-12 rounded-xl bg-[#29211E] border border-[#3B302B] flex items-center justify-center mx-auto">
            <FolderKanban className="h-6 w-6 text-[#FF743D]" />
          </div>
          <div>
            <h3 className="font-display text-lg font-semibold text-[#FFF1E8]">
              {projects.length === 0
                ? "No portfolio projects generated yet"
                : `No projects marked as "${filterStatus}"`}
            </h3>
            <p className="mt-1 text-sm text-[#B9A69B]">
              {projects.length === 0
                ? "Generate personalized projects based on your skill level and target career."
                : "Switch status tabs above or update a project's status."}
            </p>
          </div>
          {projects.length === 0 && (
            <button
              type="button"
              onClick={() => handleGenerate(useDemoMode)}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold ember-btn-primary"
            >
              Suggest 3 Projects
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
          {visibleProjects.map((project) => {
            const isHighlighted =
              project.status === "Completed" || project.status === "In Progress";
            const isExpanded = Boolean(expandedProjectIds[project.id]);
            return (
              <article
                key={project.id}
                className={`flex flex-col justify-between ember-card rounded-xl p-5 transition-colors ${
                  isHighlighted ? "border-[#FF743D]/45" : ""
                }`}
              >
                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-medium text-[#FFAA79]">
                      {project.difficulty} · {project.estimatedTime}
                    </p>
                    <h3 className="mt-1.5 font-display text-lg font-semibold text-[#FFF1E8]">
                      {project.title}
                    </h3>
                    <p className="mt-2 text-sm text-[#E4D6CD] leading-relaxed">
                      {project.summary}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#3B302B]">
                    <p className="text-xs font-medium text-[#B9A69B]">
                      Technologies
                    </p>
                    <p className="mt-1 text-xs text-[#FFF1E8]">
                      {project.targetSkills.join(" · ")}
                    </p>
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedProjectIds((prev) => ({
                          ...prev,
                          [project.id]: !prev[project.id],
                        }))
                      }
                      aria-expanded={isExpanded}
                      className="text-xs font-medium text-[#FFD0AE] hover:text-[#FF743D] transition-colors"
                    >
                      {isExpanded
                        ? "Hide Specs & Deliverables"
                        : "View Problem, Objectives & Deliverables"}
                    </button>

                    {isExpanded && (
                      <div className="mt-3 pt-3 border-t border-[#3B302B] space-y-3">
                        <p className="text-xs text-[#B9A69B] leading-relaxed">
                          <span className="text-[#FFD0AE] font-medium">
                            Problem:{" "}
                          </span>
                          {project.problemStatement}
                        </p>

                        {project.objectives && project.objectives.length > 0 && (
                          <div>
                            <p className="text-xs font-medium text-[#FFD0AE]">
                              Objectives
                            </p>
                            <ul className="mt-1 space-y-1 list-disc list-inside text-xs text-[#B9A69B]">
                              {project.objectives.map((obj) => (
                                <li key={obj}>{obj}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        <div>
                          <p className="text-xs font-medium text-[#FFD0AE]">
                            Key Deliverables
                          </p>
                          <ul className="mt-1 space-y-1 list-disc list-inside text-xs text-[#B9A69B]">
                            {project.deliverables.map((d) => (
                              <li key={d}>{d}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[#3B302B]">
                    <label className="block text-xs font-medium text-[#B9A69B] mb-1.5">
                      Build Notes / Repo Link
                    </label>
                    <input
                      type="text"
                      value={project.notes ?? ""}
                      onChange={(e) => onUpdateNotes(project.id, e.target.value)}
                      placeholder="Add GitHub URL or next milestone note..."
                      className="w-full px-3 py-2 rounded-lg text-xs ember-input"
                    />
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-[#3B302B]">
                  <label className="block text-xs text-[#B9A69B] mb-1.5">
                    Project Status
                  </label>
                  <select
                    value={project.status}
                    onChange={(e) =>
                      onUpdateStatus(project.id, e.target.value as ProjectStatus)
                    }
                    className="w-full px-3 py-2 rounded-lg text-xs font-medium ember-input"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* GitHub Portfolio Checklist & Collapsible Open Source Starters */}
      <section className="ember-card rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-base font-semibold text-[#FFF1E8]">
              GitHub Portfolio Checklist
            </h3>
            <p className="mt-0.5 text-xs text-[#B9A69B]">
              Verify repository polish before sending links to recruiters.
            </p>
          </div>
          <span className="font-mono text-sm font-semibold text-[#FF743D] tabular-nums">
            {ghDoneCount}/{githubChecklist.length}
          </span>
        </div>

        <div className="h-1.5 rounded-full ember-progress-track overflow-hidden">
          <div
            className="h-full rounded-full ember-progress-fill transition-all duration-200"
            style={{
              width: `${
                githubChecklist.length > 0
                  ? Math.round((ghDoneCount / githubChecklist.length) * 100)
                  : 0
              }%`,
            }}
          />
        </div>

        <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {githubChecklist.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onToggleGithubChecklist(item.id)}
                className="w-full h-full flex items-start gap-3 text-left p-3.5 rounded-lg bg-[#171413] hover:bg-[#29211E] border border-[#3B302B] transition-colors"
              >
                {item.completed ? (
                  <CheckCircle2 className="h-4 w-4 text-[#FF743D] shrink-0 mt-0.5" />
                ) : (
                  <Circle className="h-4 w-4 text-[#8D7A70] shrink-0 mt-0.5" />
                )}
                <div>
                  <p
                    className={`text-sm font-medium ${
                      item.completed
                        ? "line-through text-[#8D7A70]"
                        : "text-[#FFF1E8]"
                    }`}
                  >
                    {item.label}
                  </p>
                  <p className="mt-0.5 text-xs text-[#B9A69B]">
                    {item.detail}
                  </p>
                </div>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="ember-card rounded-xl">
        <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <GitPullRequest className="h-4 w-4 text-[#FF743D] shrink-0" />
            <div>
              <h3 className="font-display text-sm font-semibold text-[#FFF1E8]">
                Beginner Open-Source Starter Tracks
              </h3>
              <p className="text-xs text-[#B9A69B]">
                Sample first-contribution pathways aligned with student stacks (Demo Tracks).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowOpenSourceTracks((prev) => !prev)}
            aria-expanded={showOpenSourceTracks}
            className="px-3 py-1.5 rounded-lg text-xs font-medium ember-btn-secondary text-[#FFD0AE] whitespace-nowrap"
          >
            {showOpenSourceTracks ? "Hide Tracks" : "View Starter Tracks"}
          </button>
        </div>

        {showOpenSourceTracks && (
          <div className="px-6 pb-6 pt-4 border-t border-[#3B302B] grid grid-cols-1 md:grid-cols-3 gap-4">
            {SAMPLE_OPEN_SOURCE_STARTERS.map((oss) => (
              <article
                key={oss.id}
                className="p-4 rounded-lg bg-[#171413] border border-[#3B302B] space-y-1.5"
              >
                <p className="text-xs text-[#FFAA79]">
                  {oss.domain} · Demo Starter Track
                </p>
                <h4 className="text-sm font-semibold text-[#FFF1E8]">
                  {oss.projectName}
                </h4>
                <p className="text-xs text-[#FFD0AE]">{oss.issueType}</p>
                <p className="text-xs text-[#B9A69B] leading-relaxed">
                  {oss.whyGoodFirstIssue}
                </p>
                <p className="text-xs text-[#8D7A70]">
                  Skills: {oss.skills.join(" · ")}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
