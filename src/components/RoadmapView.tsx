import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Circle,
  Map,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import type {
  CadenceGoal,
  MilestoneHorizon,
  RoadmapMilestone,
  StudentProfile,
} from "../types/pathora";
import { buildCareerRoadmap } from "../services/aiClient";

interface RoadmapViewProps {
  profile: StudentProfile;
  milestones: RoadmapMilestone[];
  cadenceGoals: CadenceGoal[];
  useDemoMode: boolean;
  isOutdated?: boolean;
  recordedTarget?: string;
  isSyncing?: boolean;
  onReassessCareer?: () => void;
  onSaveRoadmap: (milestones: RoadmapMilestone[]) => void;
  onToggleTask: (milestoneId: string, taskId: string) => void;
  onToggleMilestoneAll: (milestoneId: string) => void;
  onAddMilestone: (
    title: string,
    duration: string,
    summary: string,
    taskLabel: string,
    horizon: MilestoneHorizon
  ) => void;
  onAddTask: (
    milestoneId: string,
    label: string,
    kind: "learning" | "exercise"
  ) => void;
  onRemoveMilestone: (milestoneId: string) => void;
  onAddCadenceGoal: (label: string, cadence: "Weekly" | "Monthly") => void;
  onToggleCadenceGoal: (goalId: string) => void;
  onRemoveCadenceGoal: (goalId: string) => void;
  onEnableDemoMode: () => void;
}

export function RoadmapView({
  profile,
  milestones,
  cadenceGoals,
  useDemoMode,
  isOutdated = false,
  recordedTarget,
  isSyncing = false,
  onReassessCareer,
  onSaveRoadmap,
  onToggleTask,
  onToggleMilestoneAll,
  onAddMilestone,
  onAddTask,
  onRemoveMilestone,
  onAddCadenceGoal,
  onToggleCadenceGoal,
  onRemoveCadenceGoal,
  onEnableDemoMode,
}: RoadmapViewProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sourceMode, setSourceMode] = useState<"live" | "demo">(
    useDemoMode ? "demo" : "live"
  );
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const [horizonFilter, setHorizonFilter] = useState<
    "All" | "Short-Term" | "Long-Term"
  >("All");
  const [taskFilter, setTaskFilter] = useState<"All" | "Pending" | "Completed">(
    "All"
  );
  const [showAddForm, setShowAddForm] = useState(false);
  const [customTitle, setCustomTitle] = useState("");
  const [customDuration, setCustomDuration] = useState("");
  const [customHorizon, setCustomHorizon] =
    useState<MilestoneHorizon>("Short-Term");
  const [customSummary, setCustomSummary] = useState("");
  const [customTask, setCustomTask] = useState("");
  const [newTaskInputs, setNewTaskInputs] = useState<Record<string, string>>({});
  const [goalInput, setGoalInput] = useState("");
  const [goalCadence, setGoalCadence] = useState<"Weekly" | "Monthly">("Weekly");
  const [showCadenceGoals, setShowCadenceGoals] = useState(false);

  const targetCareer = profile.targetCareer || profile.careerGoal;

  const generateRoadmap = async (forceDemo = useDemoMode) => {
    setLoading(true);
    setError(null);
    setFallbackNotice(null);
    try {
      const result = await buildCareerRoadmap(profile, targetCareer, forceDemo);
      onSaveRoadmap(result.data);
      setSourceMode(result.source);
      setFallbackNotice(
        !forceDemo && result.source === "demo" ? result.notice ?? null : null
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not generate roadmap."
      );
    } finally {
      setLoading(false);
    }
  };

  const totalTasks = milestones.reduce((acc, m) => acc + m.tasks.length, 0);
  const completedTasks = milestones.reduce(
    (acc, m) => acc + m.tasks.filter((t) => t.completed).length,
    0
  );
  const pendingTasks = totalTasks - completedTasks;
  const completedMilestones = milestones.filter(
    (m) => m.tasks.length > 0 && m.tasks.every((t) => t.completed)
  ).length;
  const percent =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const visibleMilestones = milestones.filter((m, idx) => {
    const h = m.horizon ?? (idx < 2 ? "Short-Term" : "Long-Term");
    if (horizonFilter !== "All" && h !== horizonFilter) return false;
    return true;
  });

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim()) return;
    onAddMilestone(
      customTitle,
      customDuration,
      customSummary,
      customTask,
      customHorizon
    );
    setCustomTitle("");
    setCustomDuration("");
    setCustomSummary("");
    setCustomTask("");
    setShowAddForm(false);
  };

  const handleGoalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalInput.trim()) return;
    onAddCadenceGoal(goalInput, goalCadence);
    setGoalInput("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#FFF1E8]">
            Career Roadmap
          </h2>
          <p className="mt-1 text-sm text-[#B9A69B]">
            Short-term and long-term milestones tailored for{" "}
            <span className="text-[#FFF1E8] font-medium">{targetCareer}</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium ember-btn-secondary whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5 text-[#FF743D]" />
            <span>Add Custom Milestone</span>
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => generateRoadmap(useDemoMode)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold ember-btn-primary disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>
              {loading
                ? "Building..."
                : milestones.length > 0
                  ? "Regenerate Roadmap"
                  : "Generate Roadmap"}
            </span>
          </button>
        </div>
      </div>

      {isOutdated && milestones.length > 0 && (
        <div className="ember-card rounded-2xl p-4 border-[#FF743D]/45 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-[#FF965F] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-[#FFD0AE]">
                Roadmap needs reassessment for {targetCareer}
              </p>
              <p className="mt-0.5 text-xs text-[#B9A69B]">
                Current milestones were generated for{" "}
                {recordedTarget || "an earlier profile or target career"}. Updating preserves your completed tasks and custom milestones.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={loading || isSyncing}
              onClick={() => generateRoadmap(useDemoMode)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold ember-btn-primary disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              <span>Update Roadmap</span>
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
        milestones.length > 0 && (
          <div className="px-4 py-3 rounded-xl ember-notice text-xs">
            {fallbackNotice ??
              `Demo Mode — Sample short-term and long-term milestones for ${targetCareer}. Toggle tasks and weekly/monthly goals below.`}
          </div>
        )}

      {error && (
        <div className="ember-card rounded-2xl p-4 border-[#FF743D]/45 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-[#FF743D] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[#FFF1E8]">
                Could not generate live roadmap
              </p>
              <p className="mt-0.5 text-xs text-[#B9A69B]">{error}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => generateRoadmap(useDemoMode)}
              className="px-3.5 py-2 rounded-xl text-xs font-medium ember-btn-secondary"
            >
              Retry
            </button>
            {!useDemoMode && (
              <button
                type="button"
                onClick={() => {
                  onEnableDemoMode();
                  generateRoadmap(true);
                }}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold ember-btn-primary"
              >
                Use Demo Mode
              </button>
            )}
          </div>
        </div>
      )}

      {/* Weekly & Monthly Goals (Progressive Disclosure) */}
      <section className="ember-card rounded-xl">
        <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-sm font-semibold text-[#FFF1E8]">
              Weekly & Monthly Goals
            </h3>
            <p className="mt-0.5 text-xs text-[#B9A69B] tabular-nums">
              {cadenceGoals.filter((g) => g.completed).length} of {cadenceGoals.length} recurring goals completed
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCadenceGoals((prev) => !prev)}
            aria-expanded={showCadenceGoals}
            className="px-3 py-1.5 rounded-lg text-xs font-medium ember-btn-secondary text-[#FFD0AE] whitespace-nowrap"
          >
            {showCadenceGoals ? "Hide Goals" : "Manage Goals"}
          </button>
        </div>

        {showCadenceGoals && (
          <div className="px-5 pb-5 pt-4 border-t border-[#3B302B] space-y-4">
            <form onSubmit={handleGoalSubmit} className="flex flex-wrap gap-2">
              <select
                value={goalCadence}
                onChange={(e) =>
                  setGoalCadence(e.target.value as "Weekly" | "Monthly")
                }
                aria-label="Goal cadence"
                className="px-3 py-2 rounded-lg ember-input text-xs"
              >
                <option value="Weekly">Weekly</option>
                <option value="Monthly">Monthly</option>
              </select>
              <input
                type="text"
                value={goalInput}
                onChange={(e) => setGoalInput(e.target.value)}
                placeholder="Add weekly or monthly goal..."
                className="flex-1 min-w-[200px] px-3 py-2 rounded-lg ember-input text-xs"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-lg text-xs font-semibold ember-btn-primary whitespace-nowrap"
              >
                Add Goal
              </button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {cadenceGoals.map((goal) => (
                <div
                  key={goal.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-[#171413] border border-[#3B302B]"
                >
                  <button
                    type="button"
                    onClick={() => onToggleCadenceGoal(goal.id)}
                    className="flex items-start gap-2.5 text-left flex-1 min-w-0"
                  >
                    {goal.completed ? (
                      <CheckCircle2 className="h-4 w-4 text-[#FF743D] shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="h-4 w-4 text-[#8D7A70] shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <p className="text-[11px] text-[#FFAA79]">
                        {goal.cadence} Goal
                      </p>
                      <p
                        className={`text-xs ${
                          goal.completed
                            ? "line-through text-[#8D7A70]"
                            : "text-[#FFF1E8]"
                        }`}
                      >
                        {goal.label}
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveCadenceGoal(goal.id)}
                    aria-label="Remove goal"
                    className="p-1 text-[#8D7A70] hover:text-[#FF743D] shrink-0 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {showAddForm && (
        <form
          onSubmit={handleCreateCustom}
          className="ember-card rounded-2xl border-[#FF965F]/45 p-6 space-y-4"
        >
          <h3 className="font-display text-base font-semibold text-[#FFD0AE]">
            Add Custom Milestone
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              type="text"
              required
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="Milestone title"
              className="px-3.5 py-2.5 rounded-xl ember-input text-sm"
            />
            <input
              type="text"
              value={customDuration}
              onChange={(e) => setCustomDuration(e.target.value)}
              placeholder="Duration (e.g. Week 9 · 6 hrs)"
              className="px-3.5 py-2.5 rounded-xl ember-input text-sm"
            />
            <select
              value={customHorizon}
              onChange={(e) =>
                setCustomHorizon(e.target.value as MilestoneHorizon)
              }
              className="px-3.5 py-2.5 rounded-xl ember-input text-sm"
            >
              <option value="Short-Term">Short-Term</option>
              <option value="Long-Term">Long-Term</option>
            </select>
          </div>
          <input
            type="text"
            value={customSummary}
            onChange={(e) => setCustomSummary(e.target.value)}
            placeholder="Brief milestone objective"
            className="w-full px-3.5 py-2.5 rounded-xl ember-input text-sm"
          />
          <input
            type="text"
            value={customTask}
            onChange={(e) => setCustomTask(e.target.value)}
            placeholder="First practical exercise (optional)"
            className="w-full px-3.5 py-2.5 rounded-xl ember-input text-sm"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 rounded-xl text-xs font-medium ember-btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-semibold ember-btn-primary"
            >
              Save Milestone
            </button>
          </div>
        </form>
      )}

      {/* Progress & Filters */}
      {milestones.length > 0 && (
        <div className="ember-card rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs text-[#B9A69B]">Milestone Progress</p>
              <p className="mt-1 text-sm text-[#FFF1E8] tabular-nums">
                <span className="font-semibold text-[#FFD0AE]">
                  {completedMilestones} of {milestones.length}
                </span>{" "}
                milestones complete · {completedTasks} completed · {pendingTasks} pending
              </p>
            </div>
            <p className="font-mono text-2xl font-semibold text-[#FF965F] tabular-nums">
              {percent}%
            </p>
          </div>
          <div className="h-2.5 w-full rounded-full ember-progress-track overflow-hidden">
            <div
              className="h-full ember-progress-fill transition-all duration-200"
              style={{ width: `${percent}%` }}
            />
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 ember-segment rounded-xl">
              {(["All", "Short-Term", "Long-Term"] as const).map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setHorizonFilter(h)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
                    horizonFilter === h
                      ? "ember-tab-active"
                      : "border border-transparent text-[#B9A69B] hover:text-[#FFF1E8]"
                  }`}
                >
                  {h}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 p-1 ember-segment rounded-xl">
              {(["All", "Pending", "Completed"] as const).map((tf) => (
                <button
                  key={tf}
                  type="button"
                  onClick={() => setTaskFilter(tf)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
                    taskFilter === tf
                      ? "ember-tab-active"
                      : "border border-transparent text-[#B9A69B] hover:text-[#FFF1E8]"
                  }`}
                >
                  {tf} Tasks
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className="h-44 ember-card rounded-2xl animate-pulse"
            />
          ))}
        </div>
      ) : milestones.length === 0 ? (
        <div className="ember-card rounded-2xl p-10 text-center space-y-4">
          <Map className="h-8 w-8 text-[#FF965F] mx-auto" />
          <div>
            <h3 className="font-display text-lg font-semibold text-[#FFF1E8]">
              Your learning roadmap is empty
            </h3>
            <p className="mt-1 text-sm text-[#B9A69B]">
              Generate short-term and long-term milestones or add your own custom milestone.
            </p>
          </div>
          <button
            type="button"
            onClick={() => generateRoadmap(useDemoMode)}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold ember-btn-primary"
          >
            Generate Roadmap
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {visibleMilestones.map((milestone, mIdx) => {
            const doneCount = milestone.tasks.filter((t) => t.completed).length;
            const totalCount = milestone.tasks.length;
            const allComplete = totalCount > 0 && doneCount === totalCount;
            const horizon =
              milestone.horizon ?? (mIdx < 2 ? "Short-Term" : "Long-Term");

            const filterTasks = (kind: "learning" | "exercise") =>
              milestone.tasks.filter((t) => {
                if (t.kind !== kind) return false;
                if (taskFilter === "Pending") return !t.completed;
                if (taskFilter === "Completed") return t.completed;
                return true;
              });

            const learningTasks = filterTasks("learning");
            const exercises = filterTasks("exercise");

            return (
              <section
                key={milestone.id}
                className={`rounded-xl p-5 transition-colors ${
                  allComplete
                    ? "ember-card-hero"
                    : "ember-card"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-4 border-b border-[#3B302B]">
                  <div>
                    <p className="text-xs font-mono text-[#FFAA79] tabular-nums">
                      {horizon} · {milestone.duration} · {doneCount}/{totalCount} done
                    </p>
                    <h3 className="mt-1 font-display text-lg font-semibold text-[#FFF1E8]">
                      {milestone.title}
                    </h3>
                    <p className="mt-1 text-sm text-[#B9A69B]">
                      {milestone.summary}
                    </p>
                    {milestone.cadenceGoal && (
                      <p className="mt-1.5 text-xs text-[#FFD0AE]">
                        Target: {milestone.cadenceGoal}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleMilestoneAll(milestone.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                        allComplete
                          ? "bg-[#171413] text-[#FFD0AE] border border-[#FF965F]/45"
                          : "ember-btn-primary"
                      }`}
                    >
                      {allComplete ? "Completed" : "Mark Milestone Done"}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveMilestone(milestone.id)}
                      aria-label={`Delete ${milestone.title}`}
                      className="p-2 rounded-xl bg-[#171413] text-[#8D7A70] hover:text-[#FF965F] border border-[#3B302B] transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="text-xs font-semibold text-[#FFD0AE] mb-2.5">
                      Learning Tasks
                    </h4>
                    {learningTasks.length === 0 ? (
                      <p className="text-xs text-[#8D7A70]">
                        No matching learning tasks.
                      </p>
                    ) : (
                      <ul className="space-y-2">
                        {learningTasks.map((task) => (
                          <li key={task.id}>
                            <button
                              type="button"
                              onClick={() => onToggleTask(milestone.id, task.id)}
                              className="w-full flex items-start gap-2.5 text-left p-2 rounded-xl hover:bg-[#29211E] transition-colors"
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
                    )}
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold text-[#FFD0AE] mb-2.5">
                      Practical Exercises
                    </h4>
                    {exercises.length === 0 ? (
                      <p className="text-xs text-[#8D7A70]">
                        No matching exercises.
                      </p>
                    ) : (
                      <ul className="space-y-2">
                        {exercises.map((task) => (
                          <li key={task.id}>
                            <button
                              type="button"
                              onClick={() => onToggleTask(milestone.id, task.id)}
                              className="w-full flex items-start gap-2.5 text-left p-2 rounded-xl hover:bg-[#29211E] transition-colors"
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
                    )}
                  </div>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const text = newTaskInputs[milestone.id] ?? "";
                    if (!text.trim()) return;
                    onAddTask(milestone.id, text, "exercise");
                    setNewTaskInputs((prev) => ({
                      ...prev,
                      [milestone.id]: "",
                    }));
                  }}
                  className="mt-4 pt-4 border-t border-[#3B302B] flex gap-2"
                >
                  <input
                    type="text"
                    value={newTaskInputs[milestone.id] ?? ""}
                    onChange={(e) =>
                      setNewTaskInputs((prev) => ({
                        ...prev,
                        [milestone.id]: e.target.value,
                      }))
                    }
                    placeholder="Add a practical exercise or study task..."
                    className="flex-1 px-3 py-2 rounded-xl ember-input text-xs"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-xl text-xs font-medium ember-btn-secondary text-[#FFD0AE] whitespace-nowrap"
                  >
                    + Add Task
                  </button>
                </form>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
