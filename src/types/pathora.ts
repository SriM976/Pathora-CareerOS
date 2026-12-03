export type SectionId =
  | "dashboard"
  | "discovery"
  | "roadmap"
  | "skill-gap"
  | "projects"
  | "opportunities"
  | "identity"
  | "jobs"
  | "agent";

export type EducationYear =
  | "1st Year"
  | "2nd Year"
  | "3rd Year"
  | "4th Year / Final"
  | "Postgraduate";

export interface StudentProfile {
  name: string;
  educationYear: EducationYear;
  branch: string;
  skills: string[];
  interests: string[];
  careerGoal: string;
  targetCareer: string;
  onboardedAt: string;
}

export interface DiscoveryAssessment {
  interestAnswers: Record<string, string>;
  aptitudeAnswers: Record<string, string>;
  aptitudeScore: number;
  aptitudeTotal: number;
  dominantStyle: string;
  secondaryStyle?: string;
  traitCounts?: Record<string, number>;
  aptitudeStrengths?: string[];
  completedAt: string;
}

export interface CareerPathRecommendation {
  id: string;
  title: string;
  matchSummary: string;
  whyItSuitsYou: string;
  dayInLife: string;
  requiredSkills: string[];
  entryRoles: string[];
  growthOutlook: string;
}

export interface MissingSkillItem {
  name: string;
  priority: "High" | "Medium" | "Low";
  category: string;
  reason: string;
}

export interface PriorityFocusArea {
  title: string;
  action: string;
}

export interface SkillGapReport {
  targetCareer: string;
  existingSkills: string[];
  missingSkills: MissingSkillItem[];
  priorityAreas: PriorityFocusArea[];
  generatedAt: string;
}

export interface DailyLearningDay {
  day: string;
  focusTopic: string;
  duration: string;
  activity: string;
}

export interface LearningResource {
  id: string;
  title: string;
  provider: string;
  format: string;
  cost: "Free" | "Freemium" | "Open Docs";
  skillTag: string;
  summary: string;
}

export interface CodingChallengeItem {
  id: string;
  title: string;
  difficulty: "Beginner" | "Intermediate";
  skillTag: string;
  prompt: string;
  hint: string;
  expectedOutcome: string;
}

export interface LearningPlanBundle {
  targetCareer: string;
  dailyPlan: DailyLearningDay[];
  resources: LearningResource[];
  challenges: CodingChallengeItem[];
  generatedAt: string;
}

export interface RoadmapTask {
  id: string;
  label: string;
  kind: "learning" | "exercise";
  completed: boolean;
}

export type MilestoneHorizon = "Short-Term" | "Long-Term";

export interface RoadmapMilestone {
  id: string;
  title: string;
  duration: string;
  horizon?: MilestoneHorizon;
  cadenceGoal?: string;
  summary: string;
  tasks: RoadmapTask[];
  isCustom?: boolean;
}

export interface CadenceGoal {
  id: string;
  label: string;
  cadence: "Weekly" | "Monthly";
  completed: boolean;
}

export type ProjectStatus = "Suggested" | "Planned" | "In Progress" | "Completed";

export interface PortfolioProject {
  id: string;
  title: string;
  problemStatement: string;
  summary: string;
  objectives?: string[];
  difficulty: string;
  estimatedTime: string;
  targetSkills: string[];
  deliverables: string[];
  status: ProjectStatus;
  notes?: string;
}

export interface GitHubChecklistItem {
  id: string;
  label: string;
  detail: string;
  completed: boolean;
}

export interface OpenSourceStarterItem {
  id: string;
  projectName: string;
  domain: string;
  issueType: string;
  skills: string[];
  whyGoodFirstIssue: string;
  isDemoData: true;
}

export type OpportunityCategory =
  | "Hackathon"
  | "Ideathon"
  | "Internship"
  | "Scholarship";

export interface OpportunityItem {
  id: string;
  title: string;
  organizer: string;
  category: OpportunityCategory;
  mode: "Remote" | "Hybrid" | "On-site";
  eligibility: string;
  deadlineDate: string;
  deadlineLabel: string;
  focusSkills: string[];
  summary: string;
  prepChecklist: string[];
  sourceType: "demo" | "verified-live";
  isDemoData: boolean;
}

export interface ProjectIdentityDescription {
  title: string;
  readmeSummary: string;
  resumeBullets: string[];
}

export interface ProfessionalIdentityDraft {
  headline: string;
  elevatorPitch: string;
  linkedInAbout: string;
  projectDescriptions: ProjectIdentityDescription[];
  tone: "Concise" | "Technical" | "Story-Driven";
  generatedAt: string;
}

export interface ResumeData {
  fullName: string;
  email: string;
  location: string;
  links: string;
  summary: string;
  educationLine: string;
  coursework: string;
  experienceNotes: string;
}

export interface MockInterviewQuestion {
  id: string;
  category: "Technical" | "Behavioral" | "Role Sense";
  question: string;
  focusTip: string;
}

export interface InterviewFeedback {
  question: string;
  answer: string;
  strengths: string[];
  improvements: string[];
  sampleUpgrade: string;
  mode: "live" | "demo";
  createdAt: string;
}

export type ApplicationStatus = "Saved" | "Applied" | "Interview" | "Closed";

export interface JobApplicationItem {
  id: string;
  company: string;
  roleTitle: string;
  status: ApplicationStatus;
  sourceNote: string;
  deadlineOrDate: string;
  notes: string;
  updatedAt: string;
}

export interface RoleMatchProfile {
  id: string;
  roleTitle: string;
  track: string;
  requiredSkills: string[];
  typicalResponsibilities: string;
  hiringWindowNote: string;
  isSampleArchetype: true;
}

export interface WeeklyActionItem {
  id: string;
  dayOrBlock: string;
  task: string;
  linkedModule: SectionId;
  completed: boolean;
}

export interface WeeklyActionPlan {
  nextBestAction: {
    title: string;
    reason: string;
    targetModule: SectionId;
    ctaLabel: string;
  };
  items: WeeklyActionItem[];
  generatedAt: string;
  mode: "live" | "demo";
}

export interface AgentMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  mode?: "live" | "demo";
}

export type SyncStatus = "idle" | "syncing" | "success" | "partial" | "error";

export interface SyncFeedback {
  status: SyncStatus;
  message: string | null;
  failedModules?: string[];
  updatedAt?: string;
}

export interface SyncMeta {
  recommendationsTarget?: string;
  recommendationsProfileHash?: string;
  skillGapTarget?: string;
  skillGapSkillsHash?: string;
  learningPlanTarget?: string;
  learningPlanSkillsHash?: string;
  roadmapTarget?: string;
  projectsTarget?: string;
  identityTarget?: string;
  weeklyPlanSignature?: string;
  staleModules: {
    discovery?: boolean;
    skillGap?: boolean;
    learningPlan?: boolean;
    roadmap?: boolean;
    projects?: boolean;
    identity?: boolean;
    weeklyPlan?: boolean;
  };
  lastSyncedAt?: string;
}

export interface PathoraState {
  profile: StudentProfile | null;
  discoveryAssessment: DiscoveryAssessment | null;
  careerRecommendations: CareerPathRecommendation[];
  skillGapReport: SkillGapReport | null;
  learningPlan: LearningPlanBundle | null;
  completedChallengeIds: string[];
  completedDailyKeys: string[];
  roadmap: RoadmapMilestone[];
  cadenceGoals: CadenceGoal[];
  projects: PortfolioProject[];
  githubChecklist: GitHubChecklistItem[];
  bookmarkedOpportunityIds: string[];
  identityDraft: ProfessionalIdentityDraft | null;
  resumeData: ResumeData | null;
  interviewFeedbackHistory: InterviewFeedback[];
  jobApplications: JobApplicationItem[];
  weeklyActionPlan: WeeklyActionPlan | null;
  agentMessages: AgentMessage[];
  preferDemoMode: boolean;
  isDemoProfile?: boolean;
  syncMeta?: SyncMeta;
}
