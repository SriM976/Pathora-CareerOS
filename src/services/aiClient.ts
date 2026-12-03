import type {
  AgentMessage,
  CareerPathRecommendation,
  CodingChallengeItem,
  DiscoveryAssessment,
  InterviewFeedback,
  LearningPlanBundle,
  PathoraState,
  PortfolioProject,
  ProfessionalIdentityDraft,
  RoadmapMilestone,
  SectionId,
  SkillGapReport,
  StudentProfile,
  WeeklyActionPlan,
} from "../types/pathora";
import {
  formatAssessmentSummaryForAi,
  generateDemoAgentReply,
  generateDemoCareerRecommendations,
  generateDemoIdentity,
  generateDemoInterviewFeedback,
  generateDemoLearningPlan,
  generateDemoProjects,
  generateDemoRoadmap,
  generateDemoSkillGap,
  generateDemoWeeklyPlan,
} from "../data/demoEngine";

export interface HealthStatus {
  aiAvailable: boolean;
}

const HEALTH_TIMEOUT_MS = 5_000;
const AI_REQUEST_TIMEOUT_MS = 40_000;

export async function checkAiHealth(): Promise<HealthStatus> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), HEALTH_TIMEOUT_MS);
  try {
    const res = await fetch("/api/health", { signal: controller.signal });
    if (!res.ok) return { aiAvailable: false };
    const data = (await res.json()) as { aiAvailable?: boolean };
    return { aiAvailable: Boolean(data.aiAvailable) };
  } catch {
    return { aiAvailable: false };
  } finally {
    clearTimeout(timer);
  }
}

export interface AiCallResult<T> {
  data: T;
  source: "live" | "demo";
  notice?: string;
}

export class AiServiceError extends Error {
  code: string;
  constructor(message: string, code = "AI_ERROR") {
    super(message);
    this.code = code;
  }
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new AiServiceError(
        typeof payload.error === "string"
          ? payload.error
          : "AI request failed.",
        typeof payload.code === "string" ? payload.code : "AI_ERROR"
      );
    }
    return payload as T;
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new AiServiceError(
        "Live AI request timed out. Retry in a moment or switch to Demo Mode.",
        "AI_TIMEOUT"
      );
    }
    if (err instanceof Error && err.name === "AbortError") {
      throw new AiServiceError(
        "Live AI request timed out. Retry in a moment or switch to Demo Mode.",
        "AI_TIMEOUT"
      );
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

class InvalidStructuredPayloadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidStructuredPayloadError";
  }
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isStringArray(value: unknown, minItems = 1): value is string[] {
  if (!Array.isArray(value)) return false;
  const validCount = value.filter((item) => isNonEmptyString(item)).length;
  return validCount === value.length && validCount >= minItems;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function shouldFallbackToDemo(err: unknown): boolean {
  if (err instanceof InvalidStructuredPayloadError) return true;
  if (err instanceof AiServiceError) {
    return err.code === "AI_INVALID_SCHEMA" || err.code === "AI_EMPTY";
  }
  return false;
}

const INVALID_SCHEMA_FALLBACK_NOTICE =
  "Demo Mode fallback: Live AI returned an incomplete or invalid structured response, so PATHORA loaded sample data instead.";

export async function discoverCareers(
  profile: StudentProfile,
  useDemoMode: boolean,
  assessment?: DiscoveryAssessment | null
): Promise<AiCallResult<CareerPathRecommendation[]>> {
  if (useDemoMode) {
    return {
      data: generateDemoCareerRecommendations(profile, assessment),
      source: "demo",
      notice:
        "Demo Mode active: showing sample AI career recommendations tailored to your profile and assessment.",
    };
  }

  const assessmentSummary = assessment
    ? formatAssessmentSummaryForAi(assessment)
    : "";

  try {
    const res = await postJson<{ careers?: unknown }>(
      "/api/ai/discover-careers",
      { profile, assessmentSummary }
    );

    if (!isPlainObject(res) || !Array.isArray(res.careers) || res.careers.length === 0) {
      throw new InvalidStructuredPayloadError("Missing careers array.");
    }

    const validated = res.careers.slice(0, 3).map((raw, idx) => {
      if (
        !isPlainObject(raw) ||
        !isNonEmptyString(raw.title) ||
        !isNonEmptyString(raw.matchSummary) ||
        !isNonEmptyString(raw.whyItSuitsYou) ||
        !isNonEmptyString(raw.dayInLife) ||
        !isStringArray(raw.requiredSkills, 1) ||
        !isStringArray(raw.entryRoles, 1) ||
        !isNonEmptyString(raw.growthOutlook)
      ) {
        throw new InvalidStructuredPayloadError(
          `Incomplete career item at index ${idx}.`
        );
      }

      return {
        id: `live-career-${Date.now()}-${idx}`,
        title: raw.title.trim(),
        matchSummary: raw.matchSummary.trim(),
        whyItSuitsYou: raw.whyItSuitsYou.trim(),
        dayInLife: raw.dayInLife.trim(),
        requiredSkills: raw.requiredSkills.map((s) => s.trim()),
        entryRoles: raw.entryRoles.map((s) => s.trim()),
        growthOutlook: raw.growthOutlook.trim(),
      };
    });

    return {
      data: validated,
      source: "live",
    };
  } catch (err) {
    if (shouldFallbackToDemo(err)) {
      return {
        data: generateDemoCareerRecommendations(profile, assessment),
        source: "demo",
        notice: INVALID_SCHEMA_FALLBACK_NOTICE,
      };
    }
    throw err;
  }
}

export async function analyzeSkillGap(
  profile: StudentProfile,
  targetCareer: string,
  useDemoMode: boolean
): Promise<AiCallResult<SkillGapReport>> {
  if (useDemoMode) {
    return {
      data: generateDemoSkillGap(profile, targetCareer),
      source: "demo",
      notice: "Demo Mode active: showing sample skill gap analysis.",
    };
  }

  try {
    const res = await postJson<{ report?: unknown }>("/api/ai/skill-gap", {
      profile,
      targetCareer,
    });

    if (!isPlainObject(res) || !isPlainObject(res.report)) {
      throw new InvalidStructuredPayloadError("Missing skill gap report object.");
    }

    const report = res.report;
    if (
      !isNonEmptyString(report.targetCareer) ||
      !isStringArray(report.existingSkills, 0) ||
      !Array.isArray(report.missingSkills) ||
      !Array.isArray(report.priorityAreas) ||
      report.priorityAreas.length === 0
    ) {
      throw new InvalidStructuredPayloadError(
        "Skill gap response is missing required fields (targetCareer, existingSkills, missingSkills, or priorityAreas)."
      );
    }

    const normalizedMissing = report.missingSkills.map((item, idx) => {
      if (
        !isPlainObject(item) ||
        !isNonEmptyString(item.name) ||
        !isNonEmptyString(item.priority) ||
        !isNonEmptyString(item.category) ||
        !isNonEmptyString(item.reason)
      ) {
        throw new InvalidStructuredPayloadError(
          `Malformed missingSkills item at index ${idx}.`
        );
      }
      const p = item.priority.trim().toLowerCase();
      const priority: "High" | "Medium" | "Low" =
        p === "high" ? "High" : p === "low" ? "Low" : "Medium";
      return {
        name: item.name.trim(),
        priority,
        category: item.category.trim(),
        reason: item.reason.trim(),
      };
    });

    if (report.existingSkills.length === 0 && normalizedMissing.length === 0) {
      throw new InvalidStructuredPayloadError(
        "Skill gap response contained zero existing and zero missing skills."
      );
    }

    const normalizedPriorityAreas = report.priorityAreas.map((area, idx) => {
      if (
        !isPlainObject(area) ||
        !isNonEmptyString(area.title) ||
        !isNonEmptyString(area.action)
      ) {
        throw new InvalidStructuredPayloadError(
          `Malformed priorityAreas item at index ${idx}.`
        );
      }
      return {
        title: area.title.trim(),
        action: area.action.trim(),
      };
    });

    return {
      data: {
        targetCareer: report.targetCareer.trim(),
        existingSkills: report.existingSkills.map((s) => s.trim()),
        missingSkills: normalizedMissing,
        priorityAreas: normalizedPriorityAreas,
        generatedAt: new Date().toISOString(),
      },
      source: "live",
    };
  } catch (err) {
    if (shouldFallbackToDemo(err)) {
      return {
        data: generateDemoSkillGap(profile, targetCareer),
        source: "demo",
        notice: INVALID_SCHEMA_FALLBACK_NOTICE,
      };
    }
    throw err;
  }
}

export function makeStableChallengeId(
  targetCareer: string,
  skillTag: string,
  title: string
): string {
  const norm = (value: string) =>
    value.trim().toLowerCase().replace(/\s+/g, " ");
  const canonical = `${norm(targetCareer)}::${norm(skillTag)}::${norm(title)}`;
  let hash = 2166136261;
  for (let i = 0; i < canonical.length; i++) {
    hash ^= canonical.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const slug = norm(title)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24);
  const hashStr = (hash >>> 0).toString(36);
  return `ch-live-${slug || "task"}-${hashStr}`;
}

export async function generateLearningPlan(
  profile: StudentProfile,
  targetCareer: string,
  missingSkills: string[],
  useDemoMode: boolean,
  previousChallenges?: CodingChallengeItem[]
): Promise<AiCallResult<LearningPlanBundle>> {
  if (useDemoMode) {
    return {
      data: generateDemoLearningPlan(profile, targetCareer, missingSkills),
      source: "demo",
      notice: "Demo Mode active: showing sample daily learning plan, resources, and challenges.",
    };
  }

  try {
    const res = await postJson<{ bundle?: unknown }>("/api/ai/learn-plan", {
      profile,
      targetCareer,
      missingSkills,
    });

    if (!isPlainObject(res) || !isPlainObject(res.bundle)) {
      throw new InvalidStructuredPayloadError("Missing learning plan bundle.");
    }

    const bundle = res.bundle;
    if (
      !Array.isArray(bundle.dailyPlan) ||
      bundle.dailyPlan.length === 0 ||
      !Array.isArray(bundle.resources) ||
      bundle.resources.length === 0 ||
      !Array.isArray(bundle.challenges) ||
      bundle.challenges.length === 0
    ) {
      throw new InvalidStructuredPayloadError(
        "Learning plan bundle is missing dailyPlan, resources, or challenges."
      );
    }

    const dailyPlan = bundle.dailyPlan.map((d, idx) => {
      if (
        !isPlainObject(d) ||
        !isNonEmptyString(d.day) ||
        !isNonEmptyString(d.focusTopic) ||
        !isNonEmptyString(d.duration) ||
        !isNonEmptyString(d.activity)
      ) {
        throw new InvalidStructuredPayloadError(`Invalid dailyPlan item ${idx}.`);
      }
      return {
        day: d.day.trim(),
        focusTopic: d.focusTopic.trim(),
        duration: d.duration.trim(),
        activity: d.activity.trim(),
      };
    });

    const resources = bundle.resources.map((r, i) => {
      if (
        !isPlainObject(r) ||
        !isNonEmptyString(r.title) ||
        !isNonEmptyString(r.provider) ||
        !isNonEmptyString(r.format) ||
        !isNonEmptyString(r.cost) ||
        !isNonEmptyString(r.skillTag) ||
        !isNonEmptyString(r.summary)
      ) {
        throw new InvalidStructuredPayloadError(`Invalid resource item ${i}.`);
      }
      const cleanCost = r.cost.trim();
      return {
        id: `res-live-${Date.now()}-${i}`,
        title: r.title.trim(),
        provider: r.provider.trim(),
        format: r.format.trim(),
        cost:
          cleanCost === "Free" || cleanCost === "Open Docs"
            ? (cleanCost as "Free" | "Open Docs")
            : ("Freemium" as const),
        skillTag: r.skillTag.trim(),
        summary: r.summary.trim(),
      };
    });

    const seenChallengeIds = new Set<string>();
    const challenges = bundle.challenges.map((c, i) => {
      if (
        !isPlainObject(c) ||
        !isNonEmptyString(c.title) ||
        !isNonEmptyString(c.difficulty) ||
        !isNonEmptyString(c.skillTag) ||
        !isNonEmptyString(c.prompt) ||
        !isNonEmptyString(c.hint) ||
        !isNonEmptyString(c.expectedOutcome)
      ) {
        throw new InvalidStructuredPayloadError(`Invalid challenge item ${i}.`);
      }
      const cleanTitle = c.title.trim();
      const cleanSkillTag = c.skillTag.trim();
      const normTitle = cleanTitle.toLowerCase();
      const normSkill = cleanSkillTag.toLowerCase();
      const matchedPrev = previousChallenges?.find(
        (prev) =>
          prev.title.trim().toLowerCase() === normTitle &&
          prev.skillTag.trim().toLowerCase() === normSkill &&
          !seenChallengeIds.has(prev.id)
      );
      const baseId =
        matchedPrev?.id ??
        makeStableChallengeId(targetCareer, cleanSkillTag, cleanTitle);
      let finalId = baseId;
      let dupCounter = 2;
      while (seenChallengeIds.has(finalId)) {
        finalId = `${baseId}-${dupCounter}`;
        dupCounter += 1;
      }
      seenChallengeIds.add(finalId);

      return {
        id: finalId,
        title: cleanTitle,
        difficulty:
          c.difficulty.trim() === "Intermediate"
            ? ("Intermediate" as const)
            : ("Beginner" as const),
        skillTag: cleanSkillTag,
        prompt: c.prompt.trim(),
        hint: c.hint.trim(),
        expectedOutcome: c.expectedOutcome.trim(),
      };
    });

    return {
      data: {
        targetCareer,
        dailyPlan,
        resources,
        challenges,
        generatedAt: new Date().toISOString(),
      },
      source: "live",
    };
  } catch (err) {
    if (shouldFallbackToDemo(err)) {
      return {
        data: generateDemoLearningPlan(profile, targetCareer, missingSkills),
        source: "demo",
        notice: INVALID_SCHEMA_FALLBACK_NOTICE,
      };
    }
    throw err;
  }
}

export async function buildCareerRoadmap(
  profile: StudentProfile,
  targetCareer: string,
  useDemoMode: boolean
): Promise<AiCallResult<RoadmapMilestone[]>> {
  if (useDemoMode) {
    return {
      data: generateDemoRoadmap(profile, targetCareer),
      source: "demo",
      notice: "Demo Mode active: showing sample learning roadmap.",
    };
  }

  try {
    const res = await postJson<{ milestones?: unknown }>("/api/ai/roadmap", {
      profile,
      targetCareer,
    });

    if (
      !isPlainObject(res) ||
      !Array.isArray(res.milestones) ||
      res.milestones.length === 0
    ) {
      throw new InvalidStructuredPayloadError("Missing milestones array.");
    }

    const milestones: RoadmapMilestone[] = res.milestones.map((m, mIdx) => {
      if (
        !isPlainObject(m) ||
        !isNonEmptyString(m.title) ||
        !isNonEmptyString(m.duration) ||
        !isNonEmptyString(m.horizon) ||
        !isNonEmptyString(m.cadenceGoal) ||
        !isNonEmptyString(m.summary) ||
        !isStringArray(m.learningTasks, 1) ||
        !isStringArray(m.practicalExercises, 1)
      ) {
        throw new InvalidStructuredPayloadError(
          `Incomplete milestone item at index ${mIdx}.`
        );
      }

      const horizon =
        m.horizon.trim().toLowerCase().includes("long") || mIdx >= 2
          ? "Long-Term"
          : "Short-Term";

      return {
        id: `ms-live-${Date.now()}-${mIdx}`,
        title: m.title.trim(),
        duration: m.duration.trim(),
        horizon,
        cadenceGoal: m.cadenceGoal.trim(),
        summary: m.summary.trim(),
        tasks: [
          ...m.learningTasks.map((label, tIdx) => ({
            id: `task-l-${Date.now()}-${mIdx}-${tIdx}`,
            label: label.trim(),
            kind: "learning" as const,
            completed: false,
          })),
          ...m.practicalExercises.map((label, eIdx) => ({
            id: `task-e-${Date.now()}-${mIdx}-${eIdx}`,
            label: label.trim(),
            kind: "exercise" as const,
            completed: false,
          })),
        ],
      };
    });

    return { data: milestones, source: "live" };
  } catch (err) {
    if (shouldFallbackToDemo(err)) {
      return {
        data: generateDemoRoadmap(profile, targetCareer),
        source: "demo",
        notice: INVALID_SCHEMA_FALLBACK_NOTICE,
      };
    }
    throw err;
  }
}

export async function suggestProjects(
  profile: StudentProfile,
  targetCareer: string,
  missingSkills: string[],
  useDemoMode: boolean,
  skillLevel: "Beginner" | "Intermediate" | "Advanced" = "Intermediate"
): Promise<AiCallResult<PortfolioProject[]>> {
  if (useDemoMode) {
    const all = generateDemoProjects(profile, targetCareer);
    return {
      data: all,
      source: "demo",
      notice: "Demo Mode active: showing sample portfolio project ideas.",
    };
  }

  try {
    const res = await postJson<{ projects?: unknown }>("/api/ai/projects", {
      profile: { ...profile, targetCareer },
      missingSkills,
      skillLevel,
    });

    if (
      !isPlainObject(res) ||
      !Array.isArray(res.projects) ||
      res.projects.length === 0
    ) {
      throw new InvalidStructuredPayloadError("Missing projects array.");
    }

    const validated = res.projects.map((p, idx) => {
      if (
        !isPlainObject(p) ||
        !isNonEmptyString(p.title) ||
        !isNonEmptyString(p.problemStatement) ||
        !isNonEmptyString(p.summary) ||
        !isStringArray(p.objectives, 1) ||
        !isNonEmptyString(p.difficulty) ||
        !isNonEmptyString(p.estimatedTime) ||
        !isStringArray(p.targetSkills, 1) ||
        !isStringArray(p.deliverables, 1)
      ) {
        throw new InvalidStructuredPayloadError(
          `Incomplete project item at index ${idx}.`
        );
      }

      return {
        id: `proj-live-${Date.now()}-${idx}`,
        title: p.title.trim(),
        problemStatement: p.problemStatement.trim(),
        summary: p.summary.trim(),
        objectives: p.objectives.map((o) => o.trim()),
        difficulty: p.difficulty.trim(),
        estimatedTime: p.estimatedTime.trim(),
        targetSkills: p.targetSkills.map((s) => s.trim()),
        deliverables: p.deliverables.map((d) => d.trim()),
        status: "Suggested" as const,
      };
    });

    return {
      data: validated,
      source: "live",
    };
  } catch (err) {
    if (shouldFallbackToDemo(err)) {
      return {
        data: generateDemoProjects(profile, targetCareer),
        source: "demo",
        notice: INVALID_SCHEMA_FALLBACK_NOTICE,
      };
    }
    throw err;
  }
}

export async function generateIdentityCopy(
  profile: StudentProfile,
  projects: PortfolioProject[],
  tone: "Concise" | "Technical" | "Story-Driven",
  useDemoMode: boolean
): Promise<AiCallResult<ProfessionalIdentityDraft>> {
  if (useDemoMode) {
    return {
      data: generateDemoIdentity(profile, projects, tone),
      source: "demo",
      notice: "Demo Mode active: showing sample bio & project copy.",
    };
  }

  try {
    const res = await postJson<{ identity?: unknown }>("/api/ai/identity", {
      profile,
      projects,
      tone,
    });

    if (!isPlainObject(res) || !isPlainObject(res.identity)) {
      throw new InvalidStructuredPayloadError("Missing identity object.");
    }

    const idObj = res.identity;
    if (
      !isNonEmptyString(idObj.headline) ||
      !isNonEmptyString(idObj.elevatorPitch) ||
      !isNonEmptyString(idObj.linkedInAbout) ||
      !Array.isArray(idObj.projectDescriptions) ||
      idObj.projectDescriptions.length === 0
    ) {
      throw new InvalidStructuredPayloadError(
        "Identity response is missing required fields."
      );
    }

    const projectDescriptions = idObj.projectDescriptions.map((item, idx) => {
      if (
        !isPlainObject(item) ||
        !isNonEmptyString(item.title) ||
        !isNonEmptyString(item.readmeSummary) ||
        !isStringArray(item.resumeBullets, 1)
      ) {
        throw new InvalidStructuredPayloadError(
          `Incomplete projectDescription at index ${idx}.`
        );
      }
      return {
        title: item.title.trim(),
        readmeSummary: item.readmeSummary.trim(),
        resumeBullets: item.resumeBullets.map((b) => b.trim()),
      };
    });

    return {
      data: {
        headline: idObj.headline.trim(),
        elevatorPitch: idObj.elevatorPitch.trim(),
        linkedInAbout: idObj.linkedInAbout.trim(),
        projectDescriptions,
        tone,
        generatedAt: new Date().toISOString(),
      },
      source: "live",
    };
  } catch (err) {
    if (shouldFallbackToDemo(err)) {
      return {
        data: generateDemoIdentity(profile, projects, tone),
        source: "demo",
        notice: INVALID_SCHEMA_FALLBACK_NOTICE,
      };
    }
    throw err;
  }
}

export async function evaluateInterviewAnswer(
  profile: StudentProfile,
  question: string,
  answer: string,
  useDemoMode: boolean
): Promise<AiCallResult<InterviewFeedback>> {
  if (useDemoMode) {
    return {
      data: generateDemoInterviewFeedback(profile, question, answer),
      source: "demo",
    };
  }

  try {
    const res = await postJson<{ feedback?: unknown }>(
      "/api/ai/interview-feedback",
      { profile, question, answer }
    );

    if (!isPlainObject(res) || !isPlainObject(res.feedback)) {
      throw new InvalidStructuredPayloadError("Missing feedback object.");
    }

    const fb = res.feedback;
    if (
      !isStringArray(fb.strengths, 1) ||
      !isStringArray(fb.improvements, 1) ||
      !isNonEmptyString(fb.sampleUpgrade)
    ) {
      throw new InvalidStructuredPayloadError(
        "Interview feedback response is missing required fields."
      );
    }

    return {
      data: {
        question,
        answer,
        strengths: fb.strengths.map((s) => s.trim()),
        improvements: fb.improvements.map((s) => s.trim()),
        sampleUpgrade: fb.sampleUpgrade.trim(),
        mode: "live",
        createdAt: new Date().toISOString(),
      },
      source: "live",
    };
  } catch (err) {
    if (shouldFallbackToDemo(err)) {
      return {
        data: generateDemoInterviewFeedback(profile, question, answer),
        source: "demo",
        notice: INVALID_SCHEMA_FALLBACK_NOTICE,
      };
    }
    throw err;
  }
}

const VALID_SECTIONS: SectionId[] = [
  "discovery",
  "roadmap",
  "skill-gap",
  "projects",
  "opportunities",
  "identity",
  "jobs",
];

function safeSection(raw: string): SectionId {
  const found = VALID_SECTIONS.find((s) => s === raw);
  return found ?? "roadmap";
}

export async function generateWeeklyActionPlan(
  state: PathoraState,
  contextSummary: string,
  useDemoMode: boolean
): Promise<AiCallResult<WeeklyActionPlan>> {
  if (useDemoMode || !state.profile) {
    return {
      data: generateDemoWeeklyPlan(state),
      source: "demo",
    };
  }

  try {
    const res = await postJson<{ plan?: unknown }>("/api/ai/weekly-plan", {
      profile: state.profile,
      contextSummary,
    });

    if (!isPlainObject(res) || !isPlainObject(res.plan)) {
      throw new InvalidStructuredPayloadError("Missing weekly plan object.");
    }

    const plan = res.plan;
    if (
      !isPlainObject(plan.nextBestAction) ||
      !isNonEmptyString(plan.nextBestAction.title) ||
      !isNonEmptyString(plan.nextBestAction.reason) ||
      !isNonEmptyString(plan.nextBestAction.targetModule) ||
      !isNonEmptyString(plan.nextBestAction.ctaLabel) ||
      !Array.isArray(plan.items) ||
      plan.items.length === 0
    ) {
      throw new InvalidStructuredPayloadError(
        "Weekly action plan is missing nextBestAction or items."
      );
    }

    const items = plan.items.map((item, idx) => {
      if (
        !isPlainObject(item) ||
        !isNonEmptyString(item.dayOrBlock) ||
        !isNonEmptyString(item.task) ||
        !isNonEmptyString(item.linkedModule)
      ) {
        throw new InvalidStructuredPayloadError(
          `Incomplete weekly plan item at index ${idx}.`
        );
      }
      return {
        id: `wp-live-${Date.now()}-${idx}`,
        dayOrBlock: item.dayOrBlock.trim(),
        task: item.task.trim(),
        linkedModule: safeSection(item.linkedModule.trim()),
        completed: false,
      };
    });

    return {
      data: {
        nextBestAction: {
          title: plan.nextBestAction.title.trim(),
          reason: plan.nextBestAction.reason.trim(),
          targetModule: safeSection(plan.nextBestAction.targetModule.trim()),
          ctaLabel: plan.nextBestAction.ctaLabel.trim(),
        },
        items,
        generatedAt: new Date().toISOString(),
        mode: "live",
      },
      source: "live",
    };
  } catch (err) {
    if (shouldFallbackToDemo(err)) {
      return {
        data: generateDemoWeeklyPlan(state),
        source: "demo",
        notice: INVALID_SCHEMA_FALLBACK_NOTICE,
      };
    }
    throw err;
  }
}

export async function askCareerAgent(
  state: PathoraState,
  message: string,
  history: AgentMessage[],
  contextSummary: string,
  useDemoMode: boolean
): Promise<AiCallResult<string>> {
  if (useDemoMode || !state.profile) {
    return {
      data: generateDemoAgentReply(state, message, contextSummary),
      source: "demo",
    };
  }

  try {
    const res = await postJson<{ reply?: unknown }>("/api/ai/agent", {
      profile: state.profile,
      message,
      history: history.map((m) => ({ role: m.role, content: m.content })),
      contextSummary,
    });

    if (!isPlainObject(res) || !isNonEmptyString(res.reply)) {
      throw new InvalidStructuredPayloadError("Live AI returned an empty reply.");
    }

    return {
      data: res.reply.trim(),
      source: "live",
    };
  } catch (err) {
    if (shouldFallbackToDemo(err)) {
      return {
        data: generateDemoAgentReply(state, message, contextSummary),
        source: "demo",
        notice: INVALID_SCHEMA_FALLBACK_NOTICE,
      };
    }
    throw err;
  }
}
