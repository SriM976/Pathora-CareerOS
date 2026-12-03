import { useCallback, useEffect, useState } from "react";
import type {
  AgentMessage,
  ApplicationStatus,
  CadenceGoal,
  CareerPathRecommendation,
  DiscoveryAssessment,
  InterviewFeedback,
  JobApplicationItem,
  LearningPlanBundle,
  MilestoneHorizon,
  PathoraState,
  PortfolioProject,
  ProfessionalIdentityDraft,
  ProjectStatus,
  ResumeData,
  RoadmapMilestone,
  SkillGapReport,
  StudentProfile,
  SyncFeedback,
  SyncMeta,
  WeeklyActionPlan,
} from "../types/pathora";
import {
  createEvaluatorDemoState,
  DEFAULT_GITHUB_CHECKLIST,
  generateDemoCareerRecommendations,
  generateDemoLearningPlan,
  generateDemoProjects,
  generateDemoRoadmap,
  generateDemoSkillGap,
  mergeRoadmapPreservingProgress,
  mergeWeeklyPlanPreservingProgress,
  reconcileSkillGapWithSkills,
} from "../data/demoEngine";

const STORAGE_KEY = "pathora_student_state_v1";
const DEMO_STORAGE_KEY = "pathora_demo_profile_state_v1";
const SESSION_DEMO_KEY = "pathora_active_demo_session";

const DEFAULT_CADENCE_GOALS: CadenceGoal[] = [
  {
    id: "cg-w1",
    label: "Complete 2 focused learning blocks and 1 practice challenge",
    cadence: "Weekly",
    completed: false,
  },
  {
    id: "cg-m1",
    label: "Ship 1 measurable portfolio deliverable and update GitHub README",
    cadence: "Monthly",
    completed: false,
  },
];

const DEFAULT_SYNC_META: SyncMeta = {
  staleModules: {},
};

const DEFAULT_STATE: PathoraState = {
  profile: null,
  discoveryAssessment: null,
  careerRecommendations: [],
  skillGapReport: null,
  learningPlan: null,
  completedChallengeIds: [],
  completedDailyKeys: [],
  roadmap: [],
  cadenceGoals: DEFAULT_CADENCE_GOALS,
  projects: [],
  githubChecklist: DEFAULT_GITHUB_CHECKLIST,
  bookmarkedOpportunityIds: [],
  identityDraft: null,
  resumeData: null,
  interviewFeedbackHistory: [],
  jobApplications: [],
  weeklyActionPlan: null,
  agentMessages: [],
  preferDemoMode: false,
  isDemoProfile: false,
  syncMeta: DEFAULT_SYNC_META,
};

export function computeProfileSignature(
  profile: StudentProfile,
  assessment?: DiscoveryAssessment | null
): string {
  const skillsKey = [...profile.skills]
    .map((s) => s.trim().toLowerCase())
    .sort()
    .join("|");
  const interestsKey = [...profile.interests]
    .map((i) => i.trim().toLowerCase())
    .sort()
    .join("|");
  return [
    profile.educationYear,
    profile.branch.trim().toLowerCase(),
    profile.careerGoal.trim().toLowerCase(),
    skillsKey,
    interestsKey,
    assessment?.completedAt ?? "",
  ].join("::");
}

function normalizeListKey(items: string[]): string {
  return [...items]
    .map((s) => s.trim().toLowerCase())
    .sort()
    .join("|");
}

function sameText(a?: string, b?: string): boolean {
  return (a ?? "").trim().toLowerCase() === (b ?? "").trim().toLowerCase();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function sanitizeStringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean);
}

const VALID_EDUCATION_YEARS = new Set([
  "1st Year",
  "2nd Year",
  "3rd Year",
  "4th Year / Final",
  "Postgraduate",
]);

function sanitizeStoredProfile(raw: unknown): StudentProfile | null {
  if (!isRecord(raw)) return null;
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  const branch = typeof raw.branch === "string" ? raw.branch.trim() : "";
  const careerGoal =
    typeof raw.careerGoal === "string" ? raw.careerGoal.trim() : "";
  if (!name || !branch || !careerGoal) return null;

  const educationYear =
    typeof raw.educationYear === "string" &&
    VALID_EDUCATION_YEARS.has(raw.educationYear)
      ? (raw.educationYear as StudentProfile["educationYear"])
      : "2nd Year";
  const targetCareer =
    typeof raw.targetCareer === "string" && raw.targetCareer.trim()
      ? raw.targetCareer.trim()
      : careerGoal;

  return {
    name,
    educationYear,
    branch,
    skills: sanitizeStringList(raw.skills),
    interests: sanitizeStringList(raw.interests),
    careerGoal,
    targetCareer,
    onboardedAt:
      typeof raw.onboardedAt === "string" && raw.onboardedAt.trim()
        ? raw.onboardedAt
        : new Date().toISOString(),
  };
}

function sanitizeStoredSkillGap(raw: unknown): SkillGapReport | null {
  if (!isRecord(raw)) return null;
  const targetCareer =
    typeof raw.targetCareer === "string" ? raw.targetCareer.trim() : "";
  if (
    !targetCareer ||
    !Array.isArray(raw.existingSkills) ||
    !Array.isArray(raw.missingSkills) ||
    !Array.isArray(raw.priorityAreas)
  ) {
    return null;
  }

  const missingSkills = raw.missingSkills
    .filter(isRecord)
    .filter((item) => typeof item.name === "string" && item.name.trim())
    .map((item) => ({
      name: String(item.name).trim(),
      priority:
        item.priority === "High" || item.priority === "Low"
          ? (item.priority as "High" | "Low")
          : ("Medium" as const),
      category:
        typeof item.category === "string" && item.category.trim()
          ? item.category.trim()
          : "Core",
      reason: typeof item.reason === "string" ? item.reason.trim() : "",
    }));

  const priorityAreas = raw.priorityAreas
    .filter(isRecord)
    .filter((item) => typeof item.title === "string" && item.title.trim())
    .map((item) => ({
      title: String(item.title).trim(),
      action: typeof item.action === "string" ? item.action.trim() : "",
    }));

  return {
    targetCareer,
    existingSkills: sanitizeStringList(raw.existingSkills),
    missingSkills,
    priorityAreas,
    generatedAt:
      typeof raw.generatedAt === "string"
        ? raw.generatedAt
        : new Date().toISOString(),
  };
}

function sanitizeStoredRoadmap(raw: unknown): RoadmapMilestone[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(isRecord)
    .filter((m) => typeof m.id === "string" && typeof m.title === "string")
    .map((m) => ({
      id: String(m.id),
      title: String(m.title),
      duration: typeof m.duration === "string" ? m.duration : "Self-paced",
      horizon:
        m.horizon === "Short-Term" || m.horizon === "Long-Term"
          ? m.horizon
          : undefined,
      cadenceGoal:
        typeof m.cadenceGoal === "string" ? m.cadenceGoal : undefined,
      summary: typeof m.summary === "string" ? m.summary : "",
      isCustom: typeof m.isCustom === "boolean" ? m.isCustom : undefined,
      tasks: Array.isArray(m.tasks)
        ? m.tasks
            .filter(isRecord)
            .filter(
              (t) => typeof t.id === "string" && typeof t.label === "string"
            )
            .map((t) => ({
              id: String(t.id),
              label: String(t.label),
              kind:
                t.kind === "learning" || t.kind === "exercise"
                  ? t.kind
                  : ("exercise" as const),
              completed: Boolean(t.completed),
            }))
        : [],
    }));
}

function sanitizeStoredProjects(raw: unknown): PortfolioProject[] {
  if (!Array.isArray(raw)) return [];
  const validStatuses = new Set([
    "Suggested",
    "Planned",
    "In Progress",
    "Completed",
  ]);
  return raw
    .filter(isRecord)
    .filter((p) => typeof p.id === "string" && typeof p.title === "string")
    .map((p) => ({
      id: String(p.id),
      title: String(p.title),
      problemStatement:
        typeof p.problemStatement === "string" ? p.problemStatement : "",
      summary: typeof p.summary === "string" ? p.summary : "",
      objectives: Array.isArray(p.objectives)
        ? sanitizeStringList(p.objectives)
        : undefined,
      difficulty:
        typeof p.difficulty === "string" ? p.difficulty : "Intermediate",
      estimatedTime:
        typeof p.estimatedTime === "string" ? p.estimatedTime : "1–2 weeks",
      targetSkills: sanitizeStringList(p.targetSkills),
      deliverables: sanitizeStringList(p.deliverables),
      status:
        typeof p.status === "string" && validStatuses.has(p.status)
          ? (p.status as ProjectStatus)
          : ("Suggested" as const),
      notes: typeof p.notes === "string" ? p.notes : undefined,
    }));
}

function sanitizeStoredLearningPlan(raw: unknown): LearningPlanBundle | null {
  if (!isRecord(raw)) return null;
  const targetCareer =
    typeof raw.targetCareer === "string" ? raw.targetCareer.trim() : "";
  if (
    !targetCareer ||
    !Array.isArray(raw.dailyPlan) ||
    !Array.isArray(raw.resources) ||
    !Array.isArray(raw.challenges)
  ) {
    return null;
  }

  return {
    targetCareer,
    dailyPlan: raw.dailyPlan
      .filter(isRecord)
      .filter((d) => typeof d.day === "string" && typeof d.focusTopic === "string")
      .map((d) => ({
        day: String(d.day),
        focusTopic: String(d.focusTopic),
        duration: typeof d.duration === "string" ? d.duration : "45 mins",
        activity: typeof d.activity === "string" ? d.activity : "",
      })),
    resources: raw.resources
      .filter(isRecord)
      .filter((r) => typeof r.id === "string" && typeof r.title === "string")
      .map((r) => ({
        id: String(r.id),
        title: String(r.title),
        provider: typeof r.provider === "string" ? r.provider : "Resource",
        format: typeof r.format === "string" ? r.format : "Guide",
        cost:
          r.cost === "Free" || r.cost === "Open Docs"
            ? r.cost
            : ("Freemium" as const),
        skillTag: typeof r.skillTag === "string" ? r.skillTag : "Core",
        summary: typeof r.summary === "string" ? r.summary : "",
      })),
    challenges: raw.challenges
      .filter(isRecord)
      .filter((c) => typeof c.id === "string" && typeof c.title === "string")
      .map((c) => ({
        id: String(c.id),
        title: String(c.title),
        difficulty:
          c.difficulty === "Intermediate"
            ? ("Intermediate" as const)
            : ("Beginner" as const),
        skillTag: typeof c.skillTag === "string" ? c.skillTag : "Core",
        prompt: typeof c.prompt === "string" ? c.prompt : "",
        hint: typeof c.hint === "string" ? c.hint : "",
        expectedOutcome:
          typeof c.expectedOutcome === "string" ? c.expectedOutcome : "",
      })),
    generatedAt:
      typeof raw.generatedAt === "string"
        ? raw.generatedAt
        : new Date().toISOString(),
  };
}

function sanitizeStoredWeeklyPlan(raw: unknown): WeeklyActionPlan | null {
  if (!isRecord(raw) || !isRecord(raw.nextBestAction) || !Array.isArray(raw.items)) {
    return null;
  }
  const nba = raw.nextBestAction;
  if (typeof nba.title !== "string" || typeof nba.reason !== "string") {
    return null;
  }
  return {
    nextBestAction: {
      title: nba.title,
      reason: nba.reason,
      targetModule:
        typeof nba.targetModule === "string"
          ? (nba.targetModule as WeeklyActionPlan["nextBestAction"]["targetModule"])
          : "roadmap",
      ctaLabel: typeof nba.ctaLabel === "string" ? nba.ctaLabel : "Open",
    },
    items: raw.items
      .filter(isRecord)
      .filter((i) => typeof i.id === "string" && typeof i.task === "string")
      .map((i) => ({
        id: String(i.id),
        dayOrBlock:
          typeof i.dayOrBlock === "string" ? i.dayOrBlock : "This Week",
        task: String(i.task),
        linkedModule:
          typeof i.linkedModule === "string"
            ? (i.linkedModule as WeeklyActionPlan["items"][number]["linkedModule"])
            : "roadmap",
        completed: Boolean(i.completed),
      })),
    generatedAt:
      typeof raw.generatedAt === "string"
        ? raw.generatedAt
        : new Date().toISOString(),
    mode: raw.mode === "live" ? "live" : "demo",
  };
}

function sanitizeStoredIdentity(
  raw: unknown
): ProfessionalIdentityDraft | null {
  if (!isRecord(raw) || typeof raw.headline !== "string") return null;
  return {
    headline: raw.headline,
    elevatorPitch:
      typeof raw.elevatorPitch === "string" ? raw.elevatorPitch : "",
    linkedInAbout:
      typeof raw.linkedInAbout === "string" ? raw.linkedInAbout : "",
    projectDescriptions: Array.isArray(raw.projectDescriptions)
      ? raw.projectDescriptions
          .filter(isRecord)
          .filter((p) => typeof p.title === "string")
          .map((p) => ({
            title: String(p.title),
            readmeSummary:
              typeof p.readmeSummary === "string" ? p.readmeSummary : "",
            resumeBullets: sanitizeStringList(p.resumeBullets),
          }))
      : [],
    tone:
      raw.tone === "Technical" || raw.tone === "Story-Driven"
        ? raw.tone
        : "Concise",
    generatedAt:
      typeof raw.generatedAt === "string"
        ? raw.generatedAt
        : new Date().toISOString(),
  };
}

function sanitizeStoredAssessment(raw: unknown): DiscoveryAssessment | null {
  if (!isRecord(raw) || typeof raw.dominantStyle !== "string") return null;
  return {
    interestAnswers: isRecord(raw.interestAnswers)
      ? (Object.fromEntries(
          Object.entries(raw.interestAnswers).filter(
            ([, v]) => typeof v === "string"
          )
        ) as Record<string, string>)
      : {},
    aptitudeAnswers: isRecord(raw.aptitudeAnswers)
      ? (Object.fromEntries(
          Object.entries(raw.aptitudeAnswers).filter(
            ([, v]) => typeof v === "string"
          )
        ) as Record<string, string>)
      : {},
    aptitudeScore:
      typeof raw.aptitudeScore === "number" ? raw.aptitudeScore : 0,
    aptitudeTotal:
      typeof raw.aptitudeTotal === "number" ? raw.aptitudeTotal : 4,
    dominantStyle: raw.dominantStyle,
    secondaryStyle:
      typeof raw.secondaryStyle === "string" ? raw.secondaryStyle : undefined,
    traitCounts: isRecord(raw.traitCounts)
      ? (Object.fromEntries(
          Object.entries(raw.traitCounts).filter(
            ([, v]) => typeof v === "number"
          )
        ) as Record<string, number>)
      : undefined,
    aptitudeStrengths: Array.isArray(raw.aptitudeStrengths)
      ? sanitizeStringList(raw.aptitudeStrengths)
      : undefined,
    completedAt:
      typeof raw.completedAt === "string"
        ? raw.completedAt
        : new Date().toISOString(),
  };
}

export function deriveSyncMeta(parsed: Partial<PathoraState>): SyncMeta {
  const safeParsed = isRecord(parsed) ? parsed : {};
  const existing = isRecord(safeParsed.syncMeta)
    ? (safeParsed.syncMeta as SyncMeta)
    : undefined;
  const existingStale = isRecord(existing?.staleModules)
    ? existing.staleModules
    : {};
  const profile = isRecord(safeParsed.profile)
    ? (safeParsed.profile as Partial<StudentProfile>)
    : undefined;
  const target =
    (typeof profile?.targetCareer === "string" ? profile.targetCareer : "") ||
    (typeof profile?.careerGoal === "string" ? profile.careerGoal : "");
  const stale = { ...existingStale };

  const skillGap = isRecord(safeParsed.skillGapReport)
    ? (safeParsed.skillGapReport as Partial<SkillGapReport>)
    : undefined;
  if (
    skillGap &&
    typeof skillGap.targetCareer === "string" &&
    target &&
    !sameText(skillGap.targetCareer, target)
  ) {
    stale.skillGap = true;
  }

  const learningPlan = isRecord(safeParsed.learningPlan)
    ? (safeParsed.learningPlan as Partial<LearningPlanBundle>)
    : undefined;
  if (
    learningPlan &&
    typeof learningPlan.targetCareer === "string" &&
    target &&
    !sameText(learningPlan.targetCareer, target)
  ) {
    stale.learningPlan = true;
  }

  let roadmapTarget =
    typeof existing?.roadmapTarget === "string"
      ? existing.roadmapTarget
      : undefined;
  if (
    Array.isArray(safeParsed.roadmap) &&
    safeParsed.roadmap.length > 0 &&
    !roadmapTarget &&
    target
  ) {
    const knownLegacyTarget =
      (typeof skillGap?.targetCareer === "string" && skillGap.targetCareer) ||
      (typeof learningPlan?.targetCareer === "string" &&
        learningPlan.targetCareer) ||
      existing?.skillGapTarget ||
      existing?.learningPlanTarget;

    if (knownLegacyTarget && !sameText(knownLegacyTarget, target)) {
      roadmapTarget = knownLegacyTarget;
      stale.roadmap = true;
    } else if (!stale.roadmap) {
      roadmapTarget = target;
    }
  }

  return {
    ...DEFAULT_SYNC_META,
    ...(existing ?? {}),
    roadmapTarget,
    staleModules: stale,
  };
}

export function migratePathoraState(parsed: unknown): PathoraState {
  if (!isRecord(parsed)) {
    return DEFAULT_STATE;
  }

  const safeProfile = sanitizeStoredProfile(parsed.profile);
  const safeSkillGap = sanitizeStoredSkillGap(parsed.skillGapReport);
  const safeLearningPlan = sanitizeStoredLearningPlan(parsed.learningPlan);
  const safeRoadmap = sanitizeStoredRoadmap(parsed.roadmap);
  const safeProjects = sanitizeStoredProjects(parsed.projects);
  const safeWeekly = sanitizeStoredWeeklyPlan(parsed.weeklyActionPlan);
  const safeIdentity = sanitizeStoredIdentity(parsed.identityDraft);
  const safeAssessment = sanitizeStoredAssessment(parsed.discoveryAssessment);

  const safeRecommendations = Array.isArray(parsed.careerRecommendations)
    ? parsed.careerRecommendations
        .filter(isRecord)
        .filter((c) => typeof c.id === "string" && typeof c.title === "string")
        .map((c) => ({
          id: String(c.id),
          title: String(c.title),
          matchSummary:
            typeof c.matchSummary === "string" ? c.matchSummary : "",
          whyItSuitsYou:
            typeof c.whyItSuitsYou === "string" ? c.whyItSuitsYou : "",
          dayInLife: typeof c.dayInLife === "string" ? c.dayInLife : "",
          requiredSkills: sanitizeStringList(c.requiredSkills),
          entryRoles: sanitizeStringList(c.entryRoles),
          growthOutlook:
            typeof c.growthOutlook === "string" ? c.growthOutlook : "",
        }))
    : [];

  const safeCadence =
    Array.isArray(parsed.cadenceGoals) && parsed.cadenceGoals.length > 0
      ? parsed.cadenceGoals
          .filter(isRecord)
          .filter((g) => typeof g.id === "string" && typeof g.label === "string")
          .map((g) => ({
            id: String(g.id),
            label: String(g.label),
            cadence:
              g.cadence === "Monthly"
                ? ("Monthly" as const)
                : ("Weekly" as const),
            completed: Boolean(g.completed),
          }))
      : DEFAULT_CADENCE_GOALS;

  const safeGithubChecklist =
    Array.isArray(parsed.githubChecklist) && parsed.githubChecklist.length > 0
      ? parsed.githubChecklist
          .filter(isRecord)
          .filter((g) => typeof g.id === "string" && typeof g.label === "string")
          .map((g) => ({
            id: String(g.id),
            label: String(g.label),
            detail: typeof g.detail === "string" ? g.detail : "",
            completed: Boolean(g.completed),
          }))
      : DEFAULT_GITHUB_CHECKLIST;

  const safeResume: ResumeData | null = isRecord(parsed.resumeData)
    ? {
        fullName:
          typeof parsed.resumeData.fullName === "string"
            ? parsed.resumeData.fullName
            : safeProfile?.name ?? "",
        email:
          typeof parsed.resumeData.email === "string"
            ? parsed.resumeData.email
            : "",
        location:
          typeof parsed.resumeData.location === "string"
            ? parsed.resumeData.location
            : "",
        links:
          typeof parsed.resumeData.links === "string"
            ? parsed.resumeData.links
            : "",
        summary:
          typeof parsed.resumeData.summary === "string"
            ? parsed.resumeData.summary
            : "",
        educationLine:
          typeof parsed.resumeData.educationLine === "string"
            ? parsed.resumeData.educationLine
            : "",
        coursework:
          typeof parsed.resumeData.coursework === "string"
            ? parsed.resumeData.coursework
            : "",
        experienceNotes:
          typeof parsed.resumeData.experienceNotes === "string"
            ? parsed.resumeData.experienceNotes
            : "",
      }
    : null;

  const safeInterviews = Array.isArray(parsed.interviewFeedbackHistory)
    ? parsed.interviewFeedbackHistory
        .filter(isRecord)
        .filter((f) => typeof f.question === "string")
        .map((f) => ({
          question: String(f.question),
          answer: typeof f.answer === "string" ? f.answer : "",
          strengths: sanitizeStringList(f.strengths),
          improvements: sanitizeStringList(f.improvements),
          sampleUpgrade:
            typeof f.sampleUpgrade === "string" ? f.sampleUpgrade : "",
          mode: f.mode === "live" ? ("live" as const) : ("demo" as const),
          createdAt:
            typeof f.createdAt === "string"
              ? f.createdAt
              : new Date().toISOString(),
        }))
    : [];

  const validAppStatuses = new Set(["Saved", "Applied", "Interview", "Closed"]);
  const safeApplications = Array.isArray(parsed.jobApplications)
    ? parsed.jobApplications
        .filter(isRecord)
        .filter(
          (a) =>
            typeof a.id === "string" &&
            typeof a.company === "string" &&
            typeof a.roleTitle === "string"
        )
        .map((a) => ({
          id: String(a.id),
          company: String(a.company),
          roleTitle: String(a.roleTitle),
          status:
            typeof a.status === "string" && validAppStatuses.has(a.status)
              ? (a.status as ApplicationStatus)
              : ("Saved" as const),
          sourceNote:
            typeof a.sourceNote === "string" ? a.sourceNote : "Personal tracker",
          deadlineOrDate:
            typeof a.deadlineOrDate === "string" ? a.deadlineOrDate : "Not set",
          notes: typeof a.notes === "string" ? a.notes : "",
          updatedAt:
            typeof a.updatedAt === "string"
              ? a.updatedAt
              : new Date().toISOString(),
        }))
    : [];

  const safeMessages = Array.isArray(parsed.agentMessages)
    ? parsed.agentMessages
        .filter(isRecord)
        .filter(
          (m) =>
            typeof m.id === "string" &&
            typeof m.content === "string" &&
            (m.role === "user" || m.role === "assistant")
        )
        .map((m) => ({
          id: String(m.id),
          role: m.role as "user" | "assistant",
          content: String(m.content),
          timestamp:
            typeof m.timestamp === "string"
              ? m.timestamp
              : new Date().toISOString(),
          mode:
            m.mode === "live" || m.mode === "demo"
              ? (m.mode as "live" | "demo")
              : undefined,
        }))
    : [];

  const normalizedForMeta: Partial<PathoraState> = {
    profile: safeProfile,
    skillGapReport: safeSkillGap,
    learningPlan: safeLearningPlan,
    roadmap: safeRoadmap,
    syncMeta: isRecord(parsed.syncMeta)
      ? (parsed.syncMeta as unknown as SyncMeta)
      : undefined,
  };

  return {
    ...DEFAULT_STATE,
    profile: safeProfile,
    discoveryAssessment: safeAssessment,
    careerRecommendations: safeRecommendations,
    skillGapReport: safeSkillGap,
    learningPlan: safeLearningPlan,
    completedChallengeIds: sanitizeStringList(parsed.completedChallengeIds),
    completedDailyKeys: sanitizeStringList(parsed.completedDailyKeys),
    roadmap: safeRoadmap,
    cadenceGoals: safeCadence.length > 0 ? safeCadence : DEFAULT_CADENCE_GOALS,
    projects: safeProjects,
    githubChecklist:
      safeGithubChecklist.length > 0
        ? safeGithubChecklist
        : DEFAULT_GITHUB_CHECKLIST,
    bookmarkedOpportunityIds: sanitizeStringList(
      parsed.bookmarkedOpportunityIds
    ),
    identityDraft: safeIdentity,
    resumeData: safeResume,
    interviewFeedbackHistory: safeInterviews,
    jobApplications: safeApplications,
    weeklyActionPlan: safeWeekly,
    agentMessages: safeMessages,
    preferDemoMode: Boolean(parsed.preferDemoMode),
    isDemoProfile: Boolean(parsed.isDemoProfile),
    syncMeta: deriveSyncMeta(normalizedForMeta),
  };
}

function loadStoredState(key: string): PathoraState | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return migratePathoraState(parsed);
  } catch {
    return null;
  }
}

function loadInitialState(): PathoraState {
  // 1. Returning user with an existing saved profile always loads their real profile
  const realState = loadStoredState(STORAGE_KEY);
  if (realState && realState.profile && !realState.isDemoProfile) {
    return { ...realState, isDemoProfile: false };
  }

  // 2. Only restore demo profile if explicitly active in the current tab session.
  // Returning visitors / users in a fresh browser session will NEVER automatically load demo data.
  try {
    const isSessionDemoActive =
      sessionStorage.getItem(SESSION_DEMO_KEY) === "true";
    if (isSessionDemoActive) {
      const demoState = loadStoredState(DEMO_STORAGE_KEY);
      if (demoState && demoState.profile && demoState.isDemoProfile) {
        return { ...demoState, isDemoProfile: true };
      }
    } else {
      // Clean up any stale demo data from previous sessions
      localStorage.removeItem(DEMO_STORAGE_KEY);
    }
  } catch {
    // sessionStorage not available (e.g. privacy mode)
  }

  return realState ?? DEFAULT_STATE;
}

export interface BatchSyncPayload {
  careerRecommendations?: CareerPathRecommendation[];
  skillGapReport?: SkillGapReport;
  learningPlan?: LearningPlanBundle;
  roadmap?: RoadmapMilestone[];
  projects?: PortfolioProject[];
  identityDraft?: ProfessionalIdentityDraft;
  weeklyActionPlan?: WeeklyActionPlan;
  targetCareer: string;
}

export function reduceSyncedModules(
  prev: PathoraState,
  payload: BatchSyncPayload
): PathoraState {
  const prevMeta = prev.syncMeta ?? DEFAULT_SYNC_META;
  const nextStale = { ...prevMeta.staleModules };
  const target = payload.targetCareer;

  const nextRecs = payload.careerRecommendations ?? prev.careerRecommendations;
  if (payload.careerRecommendations) {
    nextStale.discovery = false;
  }

  const nextSkillGap = payload.skillGapReport ?? prev.skillGapReport;
  if (payload.skillGapReport) {
    nextStale.skillGap = false;
  }

  const nextLearningPlan = payload.learningPlan ?? prev.learningPlan;
  if (payload.learningPlan) {
    nextStale.learningPlan = false;
  }

  let nextRoadmap = prev.roadmap;
  if (payload.roadmap) {
    const sameCareer = prevMeta.roadmapTarget
      ? sameText(prevMeta.roadmapTarget, target)
      : !prevMeta.staleModules?.roadmap;
    nextRoadmap =
      prev.roadmap.length > 0
        ? mergeRoadmapPreservingProgress(
            prev.roadmap,
            payload.roadmap,
            sameCareer
          )
        : payload.roadmap;
    nextStale.roadmap = false;
  }

  let nextProjects = prev.projects;
  if (payload.projects) {
    const activeSaved = prev.projects.filter(
      (p) => p.status !== "Suggested" || Boolean(p.notes?.trim())
    );
    const activeTitles = new Set(activeSaved.map((p) => p.title.toLowerCase()));
    const freshSuggestions = payload.projects.filter(
      (s) => !activeTitles.has(s.title.toLowerCase())
    );
    nextProjects = [...activeSaved, ...freshSuggestions];
    nextStale.projects = false;
  }

  const nextIdentityDraft = payload.identityDraft ?? prev.identityDraft;
  if (payload.identityDraft) {
    nextStale.identity = false;
  } else if (
    prev.identityDraft &&
    prevMeta.identityTarget &&
    !sameText(prevMeta.identityTarget, target)
  ) {
    nextStale.identity = true;
  }

  const nextWeeklyPlan =
    payload.weeklyActionPlan !== undefined
      ? mergeWeeklyPlanPreservingProgress(
          prev.weeklyActionPlan,
          payload.weeklyActionPlan
        )
      : prev.weeklyActionPlan;
  if (payload.weeklyActionPlan) {
    nextStale.weeklyPlan = false;
  }

  return {
    ...prev,
    careerRecommendations: nextRecs,
    skillGapReport: nextSkillGap,
    learningPlan: nextLearningPlan,
    roadmap: nextRoadmap,
    projects: nextProjects,
    identityDraft: nextIdentityDraft,
    weeklyActionPlan: nextWeeklyPlan,
    syncMeta: {
      ...prevMeta,
      recommendationsTarget: payload.careerRecommendations
        ? target
        : prevMeta.recommendationsTarget,
      recommendationsProfileHash:
        payload.careerRecommendations && prev.profile
          ? computeProfileSignature(prev.profile, prev.discoveryAssessment)
          : prevMeta.recommendationsProfileHash,
      skillGapTarget: payload.skillGapReport
        ? payload.skillGapReport.targetCareer
        : prevMeta.skillGapTarget,
      skillGapSkillsHash:
        payload.skillGapReport && prev.profile
          ? normalizeListKey(prev.profile.skills)
          : prevMeta.skillGapSkillsHash,
      learningPlanTarget: payload.learningPlan
        ? payload.learningPlan.targetCareer
        : prevMeta.learningPlanTarget,
      learningPlanSkillsHash:
        payload.learningPlan && prev.profile
          ? normalizeListKey(prev.profile.skills)
          : prevMeta.learningPlanSkillsHash,
      roadmapTarget: payload.roadmap ? target : prevMeta.roadmapTarget,
      projectsTarget: payload.projects ? target : prevMeta.projectsTarget,
      identityTarget: payload.identityDraft ? target : prevMeta.identityTarget,
      weeklyPlanSignature:
        payload.weeklyActionPlan && prev.profile
          ? `${target}::${normalizeListKey(prev.profile.skills)}`
          : prevMeta.weeklyPlanSignature,
      staleModules: nextStale,
      lastSyncedAt: new Date().toISOString(),
    },
  };
}

export function getOutdatedModuleLabels(
  state: PathoraState,
  targetCareer: string
): string[] {
  const stale = state.syncMeta?.staleModules ?? {};
  const outdated: string[] = [];

  if (state.careerRecommendations.length > 0 && stale.discovery) {
    outdated.push("Discover Paths");
  }
  if (
    state.skillGapReport &&
    (stale.skillGap || !sameText(state.skillGapReport.targetCareer, targetCareer))
  ) {
    outdated.push("Skill Gap Analysis");
  }
  if (
    state.learningPlan &&
    (stale.learningPlan || !sameText(state.learningPlan.targetCareer, targetCareer))
  ) {
    outdated.push("Learn & Upskill");
  }
  if (
    state.roadmap.length > 0 &&
    (stale.roadmap ||
      (state.syncMeta?.roadmapTarget &&
        !sameText(state.syncMeta.roadmapTarget, targetCareer)))
  ) {
    outdated.push("Roadmap");
  }
  if (
    state.projects.length > 0 &&
    (stale.projects ||
      (state.syncMeta?.projectsTarget &&
        !sameText(state.syncMeta.projectsTarget, targetCareer)))
  ) {
    outdated.push("Project Builder");
  }
  if (
    state.identityDraft &&
    (stale.identity ||
      (state.syncMeta?.identityTarget &&
        !sameText(state.syncMeta.identityTarget, targetCareer)))
  ) {
    outdated.push("Professional Identity");
  }
  if (state.weeklyActionPlan && stale.weeklyPlan) {
    outdated.push("AI Career Agent Plan");
  }

  return outdated;
}

export function computeSyncFeedback(params: {
  nextState: PathoraState;
  targetCareer: string;
  syncedLabels: string[];
  failedLabels: string[];
}): SyncFeedback {
  const { nextState, targetCareer, syncedLabels, failedLabels } = params;
  const remainingOutdated = getOutdatedModuleLabels(nextState, targetCareer);
  const now = new Date().toISOString();

  if (failedLabels.length === 0 && remainingOutdated.length === 0) {
    return {
      status: "success",
      message: `Synchronized ${syncedLabels.join(", ")} for "${targetCareer}" with existing student progress preserved.`,
      updatedAt: now,
    };
  }

  if (failedLabels.length > 0) {
    const alsoOutdated = remainingOutdated.filter(
      (label) => !failedLabels.includes(label)
    );
    const pendingList = [...failedLabels, ...alsoOutdated];
    return {
      status: "error",
      message:
        syncedLabels.length > 0
          ? `Partially synced (${syncedLabels.join(", ")}), but still needs reassessment: ${pendingList.join(", ")}. Retry or use Demo Mode.`
          : `Could not synchronize dependent modules (${pendingList.join(", ")}). Outdated modules remain flagged.`,
      failedModules: pendingList,
      updatedAt: now,
    };
  }

  return {
    status: "partial",
    message:
      syncedLabels.length > 0
        ? `Partially synced (${syncedLabels.join(", ")}). Still needs reassessment: ${remainingOutdated.join(", ")}.`
        : `Still needs reassessment for "${targetCareer}": ${remainingOutdated.join(", ")}.`,
    failedModules: remainingOutdated,
    updatedAt: now,
  };
}

export function usePathoraState() {
  const [state, setState] = useState<PathoraState>(loadInitialState);

  useEffect(() => {
    try {
      if (state.isDemoProfile) {
        localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
      } else if (state.profile) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        localStorage.removeItem(DEMO_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [state]);

  const saveProfile = useCallback(
    (profile: StudentProfile, seedInitialData = false) => {
      try {
        sessionStorage.removeItem(SESSION_DEMO_KEY);
      } catch {
        // ignore
      }
      setState((prev) => {
        const nextTarget = profile.targetCareer || profile.careerGoal;
        const normalizedProfile: StudentProfile = {
          ...profile,
          targetCareer: nextTarget,
        };

        const prevProfile = prev.profile;
        const prevTarget =
          prevProfile?.targetCareer || prevProfile?.careerGoal || "";

        const prevAutoSummary = prevProfile
          ? `${prevProfile.educationYear} ${prevProfile.branch} student targeting ${prevTarget}.`
          : "";
        const prevAutoEdu = prevProfile
          ? `${prevProfile.branch} — ${prevProfile.educationYear}`
          : "";
        const prevAutoCoursework = prevProfile
          ? prevProfile.interests.join(", ")
          : "";

        const nextAutoSummary = `${normalizedProfile.educationYear} ${normalizedProfile.branch} student targeting ${nextTarget}.`;
        const nextAutoEdu = `${normalizedProfile.branch} — ${normalizedProfile.educationYear}`;
        const nextAutoCoursework = normalizedProfile.interests.join(", ");

        const defaultResume: ResumeData = prev.resumeData
          ? {
              ...prev.resumeData,
              fullName:
                prevProfile && prev.resumeData.fullName === prevProfile.name
                  ? normalizedProfile.name
                  : prev.resumeData.fullName,
              educationLine:
                prev.resumeData.educationLine === prevAutoEdu
                  ? nextAutoEdu
                  : prev.resumeData.educationLine,
              summary:
                prev.resumeData.summary === prevAutoSummary
                  ? nextAutoSummary
                  : prev.resumeData.summary,
              coursework:
                prev.resumeData.coursework === prevAutoCoursework
                  ? nextAutoCoursework
                  : prev.resumeData.coursework,
            }
          : {
              fullName: normalizedProfile.name,
              email: "",
              location: "",
              links: "github.com/username · linkedin.com/in/username",
              summary: nextAutoSummary,
              educationLine: nextAutoEdu,
              coursework: nextAutoCoursework,
              experienceNotes: "",
            };

        if (seedInitialData && prev.roadmap.length === 0) {
          const gapReport =
            prev.skillGapReport ??
            generateDemoSkillGap(normalizedProfile, nextTarget);
          const recs =
            prev.careerRecommendations.length > 0
              ? prev.careerRecommendations
              : generateDemoCareerRecommendations(normalizedProfile);
          const plan =
            prev.learningPlan ??
            generateDemoLearningPlan(
              normalizedProfile,
              nextTarget,
              gapReport.missingSkills.map((m) => m.name)
            );
          const roadmap = generateDemoRoadmap(normalizedProfile, nextTarget);
          const projects =
            prev.projects.length > 0
              ? prev.projects
              : generateDemoProjects(normalizedProfile, nextTarget);
          const sig = computeProfileSignature(
            normalizedProfile,
            prev.discoveryAssessment
          );

          return {
            ...prev,
            profile: normalizedProfile,
            isDemoProfile: false,
            resumeData: defaultResume,
            careerRecommendations: recs,
            skillGapReport: gapReport,
            learningPlan: plan,
            roadmap,
            projects,
            syncMeta: {
              recommendationsTarget: nextTarget,
              recommendationsProfileHash: sig,
              skillGapTarget: gapReport.targetCareer,
              skillGapSkillsHash: normalizeListKey(normalizedProfile.skills),
              learningPlanTarget: plan.targetCareer,
              learningPlanSkillsHash: normalizeListKey(normalizedProfile.skills),
              roadmapTarget: nextTarget,
              projectsTarget: nextTarget,
              staleModules: {},
              lastSyncedAt: new Date().toISOString(),
            },
          };
        }

        const skillsChanged =
          !prevProfile ||
          normalizeListKey(prevProfile.skills) !==
            normalizeListKey(normalizedProfile.skills);
        const targetChanged = !prevProfile || !sameText(prevTarget, nextTarget);
        const coreProfileChanged =
          !prevProfile ||
          prevProfile.educationYear !== normalizedProfile.educationYear ||
          !sameText(prevProfile.branch, normalizedProfile.branch) ||
          !sameText(prevProfile.careerGoal, normalizedProfile.careerGoal) ||
          normalizeListKey(prevProfile.interests) !==
            normalizeListKey(normalizedProfile.interests);

        let updatedSkillGap = prev.skillGapReport;
        if (updatedSkillGap && skillsChanged && !targetChanged) {
          updatedSkillGap = reconcileSkillGapWithSkills(
            updatedSkillGap,
            normalizedProfile.skills,
            normalizedProfile
          );
        }

        const prevMeta = prev.syncMeta ?? DEFAULT_SYNC_META;
        const staleModules = { ...prevMeta.staleModules };

        if (coreProfileChanged || skillsChanged) {
          if (prev.careerRecommendations.length > 0) {
            staleModules.discovery = true;
          }
          if (prev.learningPlan) {
            staleModules.learningPlan = true;
          }
          if (prev.identityDraft) {
            staleModules.identity = true;
          }
          if (prev.weeklyActionPlan) {
            staleModules.weeklyPlan = true;
          }
        }

        if (targetChanged || coreProfileChanged) {
          if (prev.skillGapReport && (targetChanged || coreProfileChanged)) {
            staleModules.skillGap = true;
          }
          if (prev.roadmap.length > 0 && (targetChanged || coreProfileChanged)) {
            staleModules.roadmap = true;
          }
          if (prev.projects.length > 0 && (targetChanged || coreProfileChanged)) {
            staleModules.projects = true;
          }
        }

        const shouldClearAutoWeeklyPlan =
          prev.weeklyActionPlan?.mode === "demo" &&
          !prev.weeklyActionPlan.items.some((i) => i.completed) &&
          (skillsChanged || targetChanged || coreProfileChanged);

        return {
          ...prev,
          profile: normalizedProfile,
          isDemoProfile: false,
          resumeData: defaultResume,
          skillGapReport: updatedSkillGap,
          weeklyActionPlan: shouldClearAutoWeeklyPlan
            ? null
            : prev.weeklyActionPlan,
          syncMeta: {
            ...prevMeta,
            staleModules,
          },
        };
      });
    },
    []
  );

  const saveDiscoveryAssessment = useCallback(
    (discoveryAssessment: DiscoveryAssessment) => {
      setState((prev) => {
        const prevMeta = prev.syncMeta ?? DEFAULT_SYNC_META;
        return {
          ...prev,
          discoveryAssessment,
          syncMeta: {
            ...prevMeta,
            staleModules: {
              ...prevMeta.staleModules,
              discovery: prev.careerRecommendations.length > 0,
              weeklyPlan: prev.weeklyActionPlan !== null,
            },
          },
        };
      });
    },
    []
  );

  const addSkill = useCallback((skill: string) => {
    const clean = skill.trim();
    if (!clean) return;
    setState((prev) => {
      if (!prev.profile) return prev;
      const exists = prev.profile.skills.some(
        (s) => s.toLowerCase() === clean.toLowerCase()
      );
      if (exists) return prev;
      const updatedSkills = [...prev.profile.skills, clean];
      const updatedProfile = { ...prev.profile, skills: updatedSkills };

      const updatedReport = prev.skillGapReport
        ? reconcileSkillGapWithSkills(
            prev.skillGapReport,
            updatedSkills,
            updatedProfile
          )
        : null;

      const prevMeta = prev.syncMeta ?? DEFAULT_SYNC_META;
      const shouldClearAutoWeeklyPlan =
        prev.weeklyActionPlan?.mode === "demo" &&
        !prev.weeklyActionPlan.items.some((i) => i.completed);

      return {
        ...prev,
        profile: updatedProfile,
        skillGapReport: updatedReport,
        weeklyActionPlan: shouldClearAutoWeeklyPlan ? null : prev.weeklyActionPlan,
        syncMeta: {
          ...prevMeta,
          skillGapSkillsHash: updatedReport
            ? normalizeListKey(updatedSkills)
            : prevMeta.skillGapSkillsHash,
          staleModules: {
            ...prevMeta.staleModules,
            discovery: prev.careerRecommendations.length > 0,
            learningPlan: prev.learningPlan !== null,
            identity: prev.identityDraft !== null,
            weeklyPlan:
              !shouldClearAutoWeeklyPlan && prev.weeklyActionPlan !== null,
          },
        },
      };
    });
  }, []);

  const removeSkill = useCallback((skill: string) => {
    setState((prev) => {
      if (!prev.profile) return prev;
      const updatedSkills = prev.profile.skills.filter(
        (s) => s.toLowerCase() !== skill.toLowerCase()
      );
      const updatedProfile = { ...prev.profile, skills: updatedSkills };

      const updatedReport = prev.skillGapReport
        ? reconcileSkillGapWithSkills(
            prev.skillGapReport,
            updatedSkills,
            updatedProfile
          )
        : null;

      const prevMeta = prev.syncMeta ?? DEFAULT_SYNC_META;
      const shouldClearAutoWeeklyPlan =
        prev.weeklyActionPlan?.mode === "demo" &&
        !prev.weeklyActionPlan.items.some((i) => i.completed);

      return {
        ...prev,
        profile: updatedProfile,
        skillGapReport: updatedReport,
        weeklyActionPlan: shouldClearAutoWeeklyPlan ? null : prev.weeklyActionPlan,
        syncMeta: {
          ...prevMeta,
          skillGapSkillsHash: updatedReport
            ? normalizeListKey(updatedSkills)
            : prevMeta.skillGapSkillsHash,
          staleModules: {
            ...prevMeta.staleModules,
            discovery: prev.careerRecommendations.length > 0,
            learningPlan: prev.learningPlan !== null,
            identity: prev.identityDraft !== null,
            weeklyPlan:
              !shouldClearAutoWeeklyPlan && prev.weeklyActionPlan !== null,
          },
        },
      };
    });
  }, []);

  const setTargetCareer = useCallback((targetCareer: string) => {
    const clean = targetCareer.trim();
    if (!clean) return;
    setState((prev) => {
      if (!prev.profile) return prev;
      const prevTarget = prev.profile.targetCareer || prev.profile.careerGoal;
      const changed = !sameText(prevTarget, clean);
      const prevMeta = prev.syncMeta ?? DEFAULT_SYNC_META;

      const roadmapMatchesTarget = prevMeta.roadmapTarget
        ? sameText(prevMeta.roadmapTarget, clean)
        : !changed && !prevMeta.staleModules?.roadmap;

      const staleModules = {
        ...prevMeta.staleModules,
        skillGap:
          prev.skillGapReport !== null &&
          !sameText(prev.skillGapReport.targetCareer, clean),
        learningPlan:
          prev.learningPlan !== null &&
          !sameText(prev.learningPlan.targetCareer, clean),
        roadmap: prev.roadmap.length > 0 && !roadmapMatchesTarget,
        projects:
          prev.projects.length > 0 &&
          (!prevMeta.projectsTarget ||
            !sameText(prevMeta.projectsTarget, clean)),
        identity:
          prev.identityDraft !== null &&
          (!prevMeta.identityTarget ||
            !sameText(prevMeta.identityTarget, clean)),
        weeklyPlan: changed ? prev.weeklyActionPlan !== null : prevMeta.staleModules.weeklyPlan,
      };

      const shouldClearAutoWeeklyPlan =
        changed &&
        prev.weeklyActionPlan?.mode === "demo" &&
        !prev.weeklyActionPlan.items.some((i) => i.completed);

      return {
        ...prev,
        profile: { ...prev.profile, targetCareer: clean },
        weeklyActionPlan: shouldClearAutoWeeklyPlan ? null : prev.weeklyActionPlan,
        syncMeta: {
          ...prevMeta,
          staleModules: {
            ...staleModules,
            weeklyPlan: shouldClearAutoWeeklyPlan ? false : staleModules.weeklyPlan,
          },
        },
      };
    });
  }, []);

  const setCareerRecommendations = useCallback(
    (careerRecommendations: CareerPathRecommendation[]) => {
      setState((prev) => {
        const prevMeta = prev.syncMeta ?? DEFAULT_SYNC_META;
        return {
          ...prev,
          careerRecommendations,
          syncMeta: {
            ...prevMeta,
            recommendationsTarget:
              prev.profile?.targetCareer || prev.profile?.careerGoal,
            recommendationsProfileHash: prev.profile
              ? computeProfileSignature(prev.profile, prev.discoveryAssessment)
              : prevMeta.recommendationsProfileHash,
            staleModules: {
              ...prevMeta.staleModules,
              discovery: false,
            },
          },
        };
      });
    },
    []
  );

  const setSkillGapReport = useCallback((skillGapReport: SkillGapReport) => {
    setState((prev) => {
      const prevMeta = prev.syncMeta ?? DEFAULT_SYNC_META;
      return {
        ...prev,
        skillGapReport,
        syncMeta: {
          ...prevMeta,
          skillGapTarget: skillGapReport.targetCareer,
          skillGapSkillsHash: prev.profile
            ? normalizeListKey(prev.profile.skills)
            : prevMeta.skillGapSkillsHash,
          staleModules: {
            ...prevMeta.staleModules,
            skillGap: false,
          },
        },
      };
    });
  }, []);

  const setLearningPlan = useCallback((learningPlan: LearningPlanBundle) => {
    setState((prev) => {
      const prevMeta = prev.syncMeta ?? DEFAULT_SYNC_META;
      return {
        ...prev,
        learningPlan,
        syncMeta: {
          ...prevMeta,
          learningPlanTarget: learningPlan.targetCareer,
          learningPlanSkillsHash: prev.profile
            ? normalizeListKey(prev.profile.skills)
            : prevMeta.learningPlanSkillsHash,
          staleModules: {
            ...prevMeta.staleModules,
            learningPlan: false,
          },
        },
      };
    });
  }, []);

  const toggleDailyLearning = useCallback((dayKey: string) => {
    setState((prev) => ({
      ...prev,
      completedDailyKeys: prev.completedDailyKeys.includes(dayKey)
        ? prev.completedDailyKeys.filter((k) => k !== dayKey)
        : [...prev.completedDailyKeys, dayKey],
    }));
  }, []);

  const toggleChallengeComplete = useCallback((challengeId: string) => {
    setState((prev) => ({
      ...prev,
      completedChallengeIds: prev.completedChallengeIds.includes(challengeId)
        ? prev.completedChallengeIds.filter((c) => c !== challengeId)
        : [...prev.completedChallengeIds, challengeId],
    }));
  }, []);

  const setRoadmap = useCallback((roadmap: RoadmapMilestone[]) => {
    setState((prev) => {
      const prevMeta = prev.syncMeta ?? DEFAULT_SYNC_META;
      const target = prev.profile?.targetCareer || prev.profile?.careerGoal || "";
      const sameCareer = prevMeta.roadmapTarget
        ? sameText(prevMeta.roadmapTarget, target)
        : !prevMeta.staleModules?.roadmap;
      const merged =
        prev.roadmap.length > 0
          ? mergeRoadmapPreservingProgress(prev.roadmap, roadmap, sameCareer)
          : roadmap;
      return {
        ...prev,
        roadmap: merged,
        syncMeta: {
          ...prevMeta,
          roadmapTarget: target,
          staleModules: {
            ...prevMeta.staleModules,
            roadmap: false,
          },
        },
      };
    });
  }, []);

  const toggleRoadmapTask = useCallback((milestoneId: string, taskId: string) => {
    setState((prev) => ({
      ...prev,
      roadmap: prev.roadmap.map((m) =>
        m.id !== milestoneId
          ? m
          : {
              ...m,
              tasks: m.tasks.map((t) =>
                t.id === taskId ? { ...t, completed: !t.completed } : t
              ),
            }
      ),
    }));
  }, []);

  const toggleMilestoneAll = useCallback((milestoneId: string) => {
    setState((prev) => ({
      ...prev,
      roadmap: prev.roadmap.map((m) => {
        if (m.id !== milestoneId) return m;
        const allDone = m.tasks.length > 0 && m.tasks.every((t) => t.completed);
        return {
          ...m,
          tasks: m.tasks.map((t) => ({ ...t, completed: !allDone })),
        };
      }),
    }));
  }, []);

  const addCustomMilestone = useCallback(
    (
      title: string,
      duration: string,
      summary: string,
      taskLabel: string,
      horizon: MilestoneHorizon = "Short-Term"
    ) => {
      setState((prev) => ({
        ...prev,
        roadmap: [
          ...prev.roadmap,
          {
            id: `ms-custom-${Date.now()}`,
            title: title.trim(),
            duration: duration.trim() || "Self-paced",
            horizon,
            summary: summary.trim() || "Custom learning milestone.",
            isCustom: true,
            tasks: taskLabel.trim()
              ? [
                  {
                    id: `task-custom-${Date.now()}`,
                    label: taskLabel.trim(),
                    kind: "exercise",
                    completed: false,
                  },
                ]
              : [],
          },
        ],
      }));
    },
    []
  );

  const addTaskToMilestone = useCallback(
    (milestoneId: string, label: string, kind: "learning" | "exercise") => {
      const clean = label.trim();
      if (!clean) return;
      setState((prev) => ({
        ...prev,
        roadmap: prev.roadmap.map((m) =>
          m.id !== milestoneId
            ? m
            : {
                ...m,
                tasks: [
                  ...m.tasks,
                  {
                    id: `task-add-${Date.now()}`,
                    label: clean,
                    kind,
                    completed: false,
                  },
                ],
              }
        ),
      }));
    },
    []
  );

  const removeMilestone = useCallback((milestoneId: string) => {
    setState((prev) => ({
      ...prev,
      roadmap: prev.roadmap.filter((m) => m.id !== milestoneId),
    }));
  }, []);

  const addCadenceGoal = useCallback(
    (label: string, cadence: "Weekly" | "Monthly") => {
      const clean = label.trim();
      if (!clean) return;
      setState((prev) => ({
        ...prev,
        cadenceGoals: [
          ...prev.cadenceGoals,
          {
            id: `cg-${Date.now()}`,
            label: clean,
            cadence,
            completed: false,
          },
        ],
      }));
    },
    []
  );

  const toggleCadenceGoal = useCallback((goalId: string) => {
    setState((prev) => ({
      ...prev,
      cadenceGoals: prev.cadenceGoals.map((g) =>
        g.id === goalId ? { ...g, completed: !g.completed } : g
      ),
    }));
  }, []);

  const removeCadenceGoal = useCallback((goalId: string) => {
    setState((prev) => ({
      ...prev,
      cadenceGoals: prev.cadenceGoals.filter((g) => g.id !== goalId),
    }));
  }, []);

  const setProjects = useCallback((suggested: PortfolioProject[]) => {
    setState((prev) => {
      const activeSaved = prev.projects.filter(
        (p) => p.status !== "Suggested" || Boolean(p.notes?.trim())
      );
      const activeTitles = new Set(activeSaved.map((p) => p.title.toLowerCase()));
      const freshSuggestions = suggested.filter(
        (s) => !activeTitles.has(s.title.toLowerCase())
      );
      const prevMeta = prev.syncMeta ?? DEFAULT_SYNC_META;
      const target = prev.profile?.targetCareer || prev.profile?.careerGoal;
      return {
        ...prev,
        projects: [...activeSaved, ...freshSuggestions],
        syncMeta: {
          ...prevMeta,
          projectsTarget: target,
          staleModules: {
            ...prevMeta.staleModules,
            projects: false,
          },
        },
      };
    });
  }, []);

  const updateProjectStatus = useCallback(
    (projectId: string, status: ProjectStatus) => {
      setState((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId ? { ...p, status } : p
        ),
      }));
    },
    []
  );

  const updateProjectNotes = useCallback((projectId: string, notes: string) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId ? { ...p, notes } : p
      ),
    }));
  }, []);

  const addCustomProject = useCallback(
    (title: string, summary: string, skillsText: string) => {
      const targetSkills = skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const newProj: PortfolioProject = {
        id: `proj-custom-${Date.now()}`,
        title: title.trim(),
        problemStatement: "Student-defined portfolio project",
        summary: summary.trim(),
        objectives: ["Deliver a clean, documented build"],
        difficulty: "Custom",
        estimatedTime: "Flexible",
        targetSkills: targetSkills.length > 0 ? targetSkills : ["Portfolio"],
        deliverables: ["Working build", "README documentation"],
        status: "Planned",
      };
      setState((prev) => ({
        ...prev,
        projects: [newProj, ...prev.projects],
      }));
    },
    []
  );

  const toggleGithubChecklist = useCallback((itemId: string) => {
    setState((prev) => ({
      ...prev,
      githubChecklist: prev.githubChecklist.map((item) =>
        item.id === itemId ? { ...item, completed: !item.completed } : item
      ),
    }));
  }, []);

  const toggleBookmarkOpportunity = useCallback((id: string) => {
    setState((prev) => {
      const exists = prev.bookmarkedOpportunityIds.includes(id);
      return {
        ...prev,
        bookmarkedOpportunityIds: exists
          ? prev.bookmarkedOpportunityIds.filter((item) => item !== id)
          : [...prev.bookmarkedOpportunityIds, id],
      };
    });
  }, []);

  const setIdentityDraft = useCallback(
    (identityDraft: ProfessionalIdentityDraft) => {
      setState((prev) => {
        const prevMeta = prev.syncMeta ?? DEFAULT_SYNC_META;
        return {
          ...prev,
          identityDraft,
          syncMeta: {
            ...prevMeta,
            identityTarget:
              prev.profile?.targetCareer || prev.profile?.careerGoal,
            staleModules: {
              ...prevMeta.staleModules,
              identity: false,
            },
          },
        };
      });
    },
    []
  );

  const setResumeData = useCallback((resumeData: ResumeData) => {
    setState((prev) => ({ ...prev, resumeData }));
  }, []);

  const addInterviewFeedback = useCallback((feedback: InterviewFeedback) => {
    setState((prev) => ({
      ...prev,
      interviewFeedbackHistory: [feedback, ...prev.interviewFeedbackHistory].slice(
        0,
        10
      ),
    }));
  }, []);

  const addJobApplication = useCallback(
    (app: Omit<JobApplicationItem, "id" | "updatedAt">) => {
      setState((prev) => ({
        ...prev,
        jobApplications: [
          {
            ...app,
            id: `app-${Date.now()}`,
            updatedAt: new Date().toISOString(),
          },
          ...prev.jobApplications,
        ],
      }));
    },
    []
  );

  const updateJobApplicationStatus = useCallback(
    (id: string, status: ApplicationStatus) => {
      setState((prev) => ({
        ...prev,
        jobApplications: prev.jobApplications.map((a) =>
          a.id === id
            ? { ...a, status, updatedAt: new Date().toISOString() }
            : a
        ),
      }));
    },
    []
  );

  const removeJobApplication = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      jobApplications: prev.jobApplications.filter((a) => a.id !== id),
    }));
  }, []);

  const setWeeklyActionPlan = useCallback((weeklyActionPlan: WeeklyActionPlan) => {
    setState((prev) => {
      const prevMeta = prev.syncMeta ?? DEFAULT_SYNC_META;
      const mergedPlan = mergeWeeklyPlanPreservingProgress(
        prev.weeklyActionPlan,
        weeklyActionPlan
      );
      return {
        ...prev,
        weeklyActionPlan: mergedPlan,
        syncMeta: {
          ...prevMeta,
          weeklyPlanSignature: prev.profile
            ? `${prev.profile.targetCareer}::${normalizeListKey(prev.profile.skills)}`
            : prevMeta.weeklyPlanSignature,
          staleModules: {
            ...prevMeta.staleModules,
            weeklyPlan: false,
          },
        },
      };
    });
  }, []);

  const toggleWeeklyActionItem = useCallback((itemId: string) => {
    setState((prev) => {
      if (!prev.weeklyActionPlan) return prev;
      return {
        ...prev,
        weeklyActionPlan: {
          ...prev.weeklyActionPlan,
          items: prev.weeklyActionPlan.items.map((it) =>
            it.id === itemId ? { ...it, completed: !it.completed } : it
          ),
        },
      };
    });
  }, []);

  const applySyncedModules = useCallback((payload: BatchSyncPayload) => {
    setState((prev) => reduceSyncedModules(prev, payload));
  }, []);

  const addAgentMessage = useCallback((msg: AgentMessage) => {
    setState((prev) => ({
      ...prev,
      agentMessages: [...prev.agentMessages, msg],
    }));
  }, []);

  const clearAgentMessages = useCallback(() => {
    setState((prev) => ({ ...prev, agentMessages: [] }));
  }, []);

  const setPreferDemoMode = useCallback((preferDemoMode: boolean) => {
    setState((prev) => ({ ...prev, preferDemoMode }));
  }, []);

  const enterDemoMode = useCallback(() => {
    try {
      sessionStorage.setItem(SESSION_DEMO_KEY, "true");
    } catch {
      // Ignore
    }
    setState(createEvaluatorDemoState());
  }, []);

  const resetDemoMode = useCallback(() => {
    try {
      sessionStorage.setItem(SESSION_DEMO_KEY, "true");
    } catch {
      // Ignore
    }
    setState(createEvaluatorDemoState());
  }, []);

  const exitDemoMode = useCallback(() => {
    try {
      sessionStorage.removeItem(SESSION_DEMO_KEY);
      localStorage.removeItem(DEMO_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    const existingUser = loadStoredState(STORAGE_KEY);
    if (existingUser && existingUser.profile) {
      setState({ ...existingUser, isDemoProfile: false });
    } else {
      setState(DEFAULT_STATE);
    }
  }, []);

  return {
    state,
    saveProfile,
    saveDiscoveryAssessment,
    addSkill,
    removeSkill,
    setTargetCareer,
    setCareerRecommendations,
    setSkillGapReport,
    setLearningPlan,
    toggleDailyLearning,
    toggleChallengeComplete,
    setRoadmap,
    toggleRoadmapTask,
    toggleMilestoneAll,
    addCustomMilestone,
    addTaskToMilestone,
    removeMilestone,
    addCadenceGoal,
    toggleCadenceGoal,
    removeCadenceGoal,
    setProjects,
    updateProjectStatus,
    updateProjectNotes,
    addCustomProject,
    toggleGithubChecklist,
    toggleBookmarkOpportunity,
    setIdentityDraft,
    setResumeData,
    addInterviewFeedback,
    addJobApplication,
    updateJobApplicationStatus,
    removeJobApplication,
    setWeeklyActionPlan,
    toggleWeeklyActionItem,
    applySyncedModules,
    addAgentMessage,
    clearAgentMessages,
    setPreferDemoMode,
    enterDemoMode,
    resetDemoMode,
    exitDemoMode,
  };
}
