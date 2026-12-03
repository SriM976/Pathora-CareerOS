import type {
  CareerPathRecommendation,
  CodingChallengeItem,
  DailyLearningDay,
  DiscoveryAssessment,
  GitHubChecklistItem,
  InterviewFeedback,
  LearningPlanBundle,
  LearningResource,
  MissingSkillItem,
  MockInterviewQuestion,
  OpenSourceStarterItem,
  OpportunityItem,
  PathoraState,
  PortfolioProject,
  ProfessionalIdentityDraft,
  RoadmapMilestone,
  RoleMatchProfile,
  SectionId,
  SkillGapReport,
  StudentProfile,
  WeeklyActionPlan,
} from "../types/pathora";

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: Array<{
    id: string;
    label: string;
    trait: "systems" | "data-ai" | "design-ux" | "product-biz";
  }>;
}

export interface AptitudeQuestion {
  id: string;
  domain: string;
  prompt: string;
  options: Array<{ id: string; label: string }>;
  correctOptionId: string;
  explanation: string;
}

export const INTEREST_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: "iq-1",
    prompt: "When starting a semester team project, which part excites you most?",
    options: [
      { id: "a", label: "Building the core application logic, APIs, and architecture", trait: "systems" },
      { id: "b", label: "Analyzing patterns in data or training smart models", trait: "data-ai" },
      { id: "c", label: "Crafting the layout, user flow, and visual polish", trait: "design-ux" },
      { id: "d", label: "Defining what users actually need and coordinating scope", trait: "product-biz" },
    ],
  },
  {
    id: "iq-2",
    prompt: "Which weekend challenge sounds most rewarding to finish?",
    options: [
      { id: "a", label: "Deploying a fast, bug-free web app or hardening a server", trait: "systems" },
      { id: "b", label: "Turning a messy 50,000-row dataset into clear predictions", trait: "data-ai" },
      { id: "c", label: "Redesigning a confusing portal so classmates finish twice as fast", trait: "design-ux" },
      { id: "d", label: "Interviewing 10 students and pitching a validated MVP spec", trait: "product-biz" },
    ],
  },
  {
    id: "iq-3",
    prompt: "How do you naturally debug a problem when something goes wrong?",
    options: [
      { id: "a", label: "Trace logs, isolate inputs, and step through code line by line", trait: "systems" },
      { id: "b", label: "Check distributions, edge cases, and quantitative metrics", trait: "data-ai" },
      { id: "c", label: "Watch where a real user hesitates or gets confused on screen", trait: "design-ux" },
      { id: "d", label: "Ask why the feature exists and what outcome actually matters", trait: "product-biz" },
    ],
  },
  {
    id: "iq-4",
    prompt: "Which learning format keeps you engaged longest?",
    options: [
      { id: "a", label: "Documentation, systems diagrams, and shipping working builds", trait: "systems" },
      { id: "b", label: "Notebooks, experiments, benchmarks, and mathematical intuition", trait: "data-ai" },
      { id: "c", label: "Critiquing interfaces, prototyping in Figma, and visual systems", trait: "design-ux" },
      { id: "d", label: "Case studies, product teardowns, and strategy frameworks", trait: "product-biz" },
    ],
  },
];

export const APTITUDE_QUESTIONS: AptitudeQuestion[] = [
  {
    id: "aq-1",
    domain: "Logical Reasoning",
    prompt:
      "A student team deploys an API update. Latency drops 40%, but error rates double on mobile clients only. What is the best first diagnostic step?",
    options: [
      { id: "a", label: "Inspect mobile request payloads, headers, and status codes in logs" },
      { id: "b", label: "Upgrade database CPU immediately without checking logs" },
      { id: "c", label: "Delete all client caching across desktop and mobile" },
      { id: "d", label: "Rewrite the backend in another programming language" },
    ],
    correctOptionId: "a",
    explanation: "Isolating client-specific requests and status codes pinpoints why only mobile fails before making costly changes.",
  },
  {
    id: "aq-2",
    domain: "Quantitative & Data",
    prompt:
      "An onboarding flow has 1,000 signups. 600 verify email, and 150 of those create their first project. What is the overall signup-to-project conversion rate?",
    options: [
      { id: "a", label: "25%" },
      { id: "b", label: "15%" },
      { id: "c", label: "40%" },
      { id: "d", label: "60%" },
    ],
    correctOptionId: "b",
    explanation: "150 projects out of 1,000 total signups equals 15% end-to-end conversion (while 150/600 = 25% is only step-2 conversion).",
  },
  {
    id: "aq-3",
    domain: "Algorithmic Thinking",
    prompt:
      "You need to check whether any student ID in a 100,000-entry list appears twice as fast as possible. Which structure gives the best average lookup time?",
    options: [
      { id: "a", label: "Nested loop comparing every pair O(n²)" },
      { id: "b", label: "Hash Set O(n) single pass" },
      { id: "c", label: "Bubble sort followed by manual inspection" },
      { id: "d", label: "Appending to a linked list without indexing" },
    ],
    correctOptionId: "b",
    explanation: "A Hash Set checks membership in O(1) average time per element, finishing in a single O(n) pass.",
  },
  {
    id: "aq-4",
    domain: "Product & UX Judgment",
    prompt:
      "During usability testing, 4 out of 5 students miss a primary 'Submit' button placed in faint gray below a long form. What fixes the root cause?",
    options: [
      { id: "a", label: "Add a 3-paragraph instructional popup explaining where the button is" },
      { id: "b", label: "Increase visual contrast, clarify hierarchy, and anchor the primary action" },
      { id: "c", label: "Hide half the form labels to save space" },
      { id: "d", label: "Ask users to read a help manual first" },
    ],
    correctOptionId: "b",
    explanation: "Visual hierarchy and WCAG contrast solve discoverability directly instead of forcing users to read extra instructions.",
  },
];

const TRAIT_STYLE_LABELS: Record<string, string> = {
  systems: "Systems & Engineering Builder",
  "data-ai": "Analytical & AI Problem Solver",
  "design-ux": "Human-Centered Product Designer",
  "product-biz": "Product Strategist & Coordinator",
};

const TRAIT_PROFILE_KEYWORDS: Record<string, string[]> = {
  systems: [
    "software",
    "full-stack",
    "backend",
    "frontend",
    "web",
    "react",
    "typescript",
    "node",
    "api",
    "cloud",
    "java",
    "c++",
    "computer science",
  ],
  "data-ai": [
    "data",
    "ai",
    "ml",
    "machine learning",
    "analytics",
    "python",
    "sql",
    "statistics",
    "bi",
    "tableau",
    "research",
  ],
  "design-ux": [
    "design",
    "ux",
    "ui",
    "figma",
    "prototype",
    "accessibility",
    "visual",
    "interaction",
    "human-centered",
  ],
  "product-biz": [
    "product",
    "pm",
    "strategy",
    "business",
    "startup",
    "management",
    "growth",
    "leadership",
    "operations",
  ],
};

function getTraitProfileTieScore(
  trait: string,
  profile?: StudentProfile | null
): number {
  if (!profile) return 0;
  const haystack = [
    profile.branch,
    profile.careerGoal,
    profile.targetCareer,
    ...profile.interests,
    ...profile.skills,
  ]
    .join(" ")
    .toLowerCase();
  const kws = TRAIT_PROFILE_KEYWORDS[trait] ?? [];
  return kws.reduce((sum, kw) => (haystack.includes(kw) ? sum + 1 : sum), 0);
}

export function scoreDiscoveryAssessment(
  interestAnswers: Record<string, string>,
  aptitudeAnswers: Record<string, string>,
  profile?: StudentProfile | null
): DiscoveryAssessment {
  const counts: Record<string, number> = {
    systems: 0,
    "data-ai": 0,
    "design-ux": 0,
    "product-biz": 0,
  };

  for (const q of INTEREST_QUIZ_QUESTIONS) {
    const picked = interestAnswers[q.id];
    const opt = q.options.find((o) => o.id === picked);
    if (opt) counts[opt.trait] += 1;
  }

  const rankedTraits = Object.entries(counts).sort((a, b) => {
    if (b[1] !== a[1]) return b[1] - a[1];
    return (
      getTraitProfileTieScore(b[0], profile) -
      getTraitProfileTieScore(a[0], profile)
    );
  });

  const topTrait = rankedTraits[0]?.[0] ?? "systems";
  const secondEntry = rankedTraits[1];
  const secondaryStyle =
    secondEntry && secondEntry[1] > 0
      ? TRAIT_STYLE_LABELS[secondEntry[0]]
      : undefined;

  let correct = 0;
  const aptitudeStrengths: string[] = [];
  for (const q of APTITUDE_QUESTIONS) {
    if (aptitudeAnswers[q.id] === q.correctOptionId) {
      correct += 1;
      aptitudeStrengths.push(q.domain);
    }
  }

  return {
    interestAnswers,
    aptitudeAnswers,
    aptitudeScore: correct,
    aptitudeTotal: APTITUDE_QUESTIONS.length,
    dominantStyle:
      TRAIT_STYLE_LABELS[topTrait] ?? "Systems & Engineering Builder",
    secondaryStyle,
    traitCounts: counts,
    aptitudeStrengths,
    completedAt: new Date().toISOString(),
  };
}

export function formatAssessmentSummaryForAi(
  assessment: DiscoveryAssessment
): string {
  const chosenInterests = INTEREST_QUIZ_QUESTIONS.map((q, idx) => {
    const opt = q.options.find((o) => o.id === assessment.interestAnswers[q.id]);
    return opt ? `Q${idx + 1} (${opt.trait}): ${opt.label}` : null;
  })
    .filter(Boolean)
    .join(" | ");

  const domainChecks = APTITUDE_QUESTIONS.map((q) => {
    const picked = assessment.aptitudeAnswers[q.id];
    if (!picked) return `${q.domain}: unanswered`;
    return `${q.domain}: ${picked === q.correctOptionId ? "correct" : "missed"}`;
  }).join(", ");

  const parts = [
    `Dominant Style: ${assessment.dominantStyle}`,
    assessment.secondaryStyle
      ? `Secondary Style: ${assessment.secondaryStyle}`
      : "",
    `Aptitude Score: ${assessment.aptitudeScore}/${assessment.aptitudeTotal} (${domainChecks})`,
    chosenInterests ? `Interest Quiz Choices: ${chosenInterests}` : "",
  ].filter(Boolean);

  return parts.join("\n");
}

interface CareerBlueprint {
  title: string;
  trait: "systems" | "data-ai" | "design-ux" | "product-biz";
  keywords: string[];
  matchSummary: string;
  dayInLife: string;
  requiredSkills: string[];
  entryRoles: string[];
  growthOutlook: string;
  missingReasons: Record<
    string,
    { category: string; priority: "High" | "Medium" | "Low"; reason: string }
  >;
  roadmapTemplate: Array<{
    title: string;
    duration: string;
    horizon: "Short-Term" | "Long-Term";
    cadenceGoal: string;
    summary: string;
    learningTasks: string[];
    practicalExercises: string[];
  }>;
  projectTemplates: Array<{
    title: string;
    problemStatement: string;
    summary: string;
    objectives: string[];
    difficulty: "Beginner" | "Intermediate" | "Advanced";
    estimatedTime: string;
    targetSkills: string[];
    deliverables: string[];
  }>;
  resources: LearningResource[];
  challenges: CodingChallengeItem[];
  industryInsight: {
    commonlyRequested: string[];
    portfolioSignals: string[];
    hiringTimeline: string;
  };
}

const CAREER_BLUEPRINTS: CareerBlueprint[] = [
  {
    title: "Full-Stack Software Engineer",
    trait: "systems",
    keywords: [
      "software",
      "web",
      "full",
      "frontend",
      "backend",
      "react",
      "node",
      "javascript",
      "typescript",
      "coding",
      "app",
      "computer",
    ],
    matchSummary:
      "Build end-to-end web products combining intuitive interfaces with reliable backend APIs and databases.",
    dayInLife:
      "Collaborate with product and design peers, implement React/TypeScript UI features, design REST APIs, write automated tests, and review pull requests.",
    requiredSkills: [
      "TypeScript",
      "React",
      "Node.js",
      "SQL",
      "REST APIs",
      "Git & GitHub",
      "System Design Basics",
      "Testing",
    ],
    entryRoles: [
      "Software Engineer Intern",
      "Junior Full-Stack Developer",
      "Product Engineer",
    ],
    growthOutlook:
      "High demand across startups and enterprise product teams with clear progression to Senior Engineer or Tech Lead.",
    missingReasons: {
      TypeScript: {
        category: "Language",
        priority: "High",
        reason: "Industry standard for catching bugs early across frontend and backend codebases.",
      },
      React: {
        category: "Frontend",
        priority: "High",
        reason: "Most widely adopted component framework for modern web applications.",
      },
      "Node.js": {
        category: "Backend",
        priority: "High",
        reason: "Lets you build fast API services using the same language as your frontend.",
      },
      SQL: {
        category: "Data",
        priority: "High",
        reason: "Essential for modeling relational data and writing efficient queries.",
      },
      "REST APIs": {
        category: "Architecture",
        priority: "Medium",
        reason: "Core contract connecting client apps to servers and third-party services.",
      },
      "Git & GitHub": {
        category: "Workflow",
        priority: "Medium",
        reason: "Required for team collaboration, branching, and code reviews.",
      },
      "System Design Basics": {
        category: "Architecture",
        priority: "Medium",
        reason: "Helps you reason about caching, databases, and scaling in interviews.",
      },
      Testing: {
        category: "Quality",
        priority: "Low",
        reason: "Unit and integration tests build confidence in production deployments.",
      },
    },
    roadmapTemplate: [
      {
        title: "Core Web & TypeScript Foundations",
        duration: "Weeks 1–2 · 12 hrs",
        horizon: "Short-Term",
        cadenceGoal: "Weekly: Finish 3 TypeScript modules + 2 small repo commits",
        summary:
          "Solidify modern TypeScript, semantic HTML/CSS, and Git collaboration workflows.",
        learningTasks: [
          "Master TypeScript interfaces, generics, and async/await error handling",
          "Review Git branching, pull requests, and merge conflict resolution",
          "Study responsive Flexbox and CSS Grid layout patterns",
        ],
        practicalExercises: [
          "Build a typed CLI task tracker or interactive campus timetable in TypeScript",
          "Refactor an existing JavaScript project to strict TypeScript with zero `any` types",
        ],
      },
      {
        title: "Interactive Frontend Architecture",
        duration: "Weeks 3–4 · 14 hrs",
        horizon: "Short-Term",
        cadenceGoal: "Monthly: Ship 1 accessible, stateful React dashboard project",
        summary:
          "Design modular React components with clean state management and accessible forms.",
        learningTasks: [
          "Understand React component composition, custom hooks, and state lifecycles",
          "Practice client-side form validation, loading states, and error boundaries",
          "Learn accessibility fundamentals (keyboard navigation, ARIA labels)",
        ],
        practicalExercises: [
          "Build a multi-step student club registration portal with full validation",
          "Create a filterable dashboard table with client-side search and sorting",
        ],
      },
      {
        title: "Backend APIs & Persistent Data",
        duration: "Months 2–3 · 15 hrs",
        horizon: "Long-Term",
        cadenceGoal: "Monthly: Deploy a REST API backed by normalized SQL tables",
        summary:
          "Connect frontend interfaces to Express/Node APIs and relational SQL storage.",
        learningTasks: [
          "Design clean RESTful endpoints with status codes and request validation",
          "Learn SQL schema design, foreign keys, and indexed queries",
          "Understand session authentication and environment variable security",
        ],
        practicalExercises: [
          "Build a REST API for course peer-review notes backed by PostgreSQL or SQLite",
          "Write integration tests covering create, read, update, and error edge cases",
        ],
      },
      {
        title: "Deployment, Testing & Interview Readiness",
        duration: "Months 4–6 · 12 hrs",
        horizon: "Long-Term",
        cadenceGoal: "Monthly: Complete 2 deployed capstones + 4 mock interviews",
        summary:
          "Ship a production-ready capstone with documentation and resume-ready metrics.",
        learningTasks: [
          "Write unit tests for critical business logic and form helpers",
          "Learn environment configuration, build optimization, and deployment checklists",
          "Document architecture decisions clearly in a project README",
        ],
        practicalExercises: [
          "Deploy your full-stack capstone publicly and record a 90-second walkthrough",
          "Complete 2 mock technical interviews explaining your project architecture",
        ],
      },
    ],
    projectTemplates: [
      {
        title: "Internship Application & Prep Tracker",
        problemStatement:
          "College applicants lose track of referral deadlines, OA dates, and behavioral stories across spreadsheets.",
        summary:
          "A responsive client-side tracker with clean filtering, local persistence, and deadline reminders.",
        objectives: [
          "Practice TypeScript state modeling and form validation",
          "Implement accessible keyboard-friendly table filtering",
        ],
        difficulty: "Beginner",
        estimatedTime: "1–2 weeks",
        targetSkills: ["React", "TypeScript", "Git & GitHub", "Testing"],
        deliverables: [
          "Stage-based application pipeline with filtering and CSV export",
          "Unit-tested deadline urgency calculator",
          "Clean README with screenshots",
        ],
      },
      {
        title: "Campus Study Room & Peer Tutor Matcher",
        problemStatement:
          "Students struggle to find quiet study rooms and peers taking the same difficult courses.",
        summary:
          "A full-stack scheduling and peer-matching platform with live availability filters and booking validation.",
        objectives: [
          "Design a normalized SQL schema with conflict detection",
          "Build validated Express REST endpoints consumed by React",
        ],
        difficulty: "Intermediate",
        estimatedTime: "2–3 weeks",
        targetSkills: ["TypeScript", "React", "REST APIs", "SQL"],
        deliverables: [
          "Responsive room availability matrix with conflict checking",
          "Express API endpoints with input validation and persistent storage",
          "Architecture diagram and setup guide",
        ],
      },
      {
        title: "Open-Source Lab Equipment Checkout Ledger",
        problemStatement:
          "University engineering labs track sensors, boards, and kits manually on paper clipboards.",
        summary:
          "Role-aware inventory checkout log with overdue alerts, condition notes, and audit history.",
        objectives: [
          "Implement server-side authorization checks and audit trails",
          "Write integration tests for concurrent checkout edge cases",
        ],
        difficulty: "Advanced",
        estimatedTime: "3–4 weeks",
        targetSkills: ["Node.js", "SQL", "System Design Basics", "REST APIs"],
        deliverables: [
          "Normalized relational database schema for items, borrowers, and logs",
          "QR-ready item detail view and return verification workflow",
          "Automated API test suite",
        ],
      },
    ],
    resources: [
      {
        id: "res-fs-1",
        title: "TypeScript Handbook & Everyday Types",
        provider: "TypeScript Docs (Sample Resource)",
        format: "Interactive Guide",
        cost: "Open Docs",
        skillTag: "TypeScript",
        summary: "Official concise reference for interfaces, narrowing, generics, and strict mode.",
      },
      {
        id: "res-fs-2",
        title: "Full Stack Open — Modern Web Development",
        provider: "University of Helsinki (Sample Resource)",
        format: "Self-Paced Course",
        cost: "Free",
        skillTag: "React & Node.js",
        summary: "Deep hands-on curriculum covering React hooks, REST APIs, testing, and TypeScript.",
      },
      {
        id: "res-fs-3",
        title: "SQLBolt — Interactive SQL Lessons",
        provider: "SQLBolt (Sample Resource)",
        format: "Browser Exercises",
        cost: "Free",
        skillTag: "SQL",
        summary: "Fast interactive drills for SELECT, JOINs, aggregations, and schema updates.",
      },
      {
        id: "res-fs-4",
        title: "MDN Web Accessibility & Semantics",
        provider: "MDN Web Docs (Sample Resource)",
        format: "Reference Guide",
        cost: "Open Docs",
        skillTag: "Frontend Craft",
        summary: "Practical guide to keyboard navigation, contrast, and semantic landmarks.",
      },
    ],
    challenges: [
      {
        id: "ch-fs-1",
        title: "Debounce & Abortable Search Helper",
        difficulty: "Beginner",
        skillTag: "TypeScript",
        prompt:
          "Write a typed search hook or utility that waits 250ms after typing stops and cancels stale in-flight requests using AbortController.",
        hint: "Store the active AbortController in a ref or closure and call controller.abort() before issuing a new fetch.",
        expectedOutcome: "Zero race-condition UI flashes when typing quickly in a filter bar.",
      },
      {
        id: "ch-fs-2",
        title: "REST API Input Validator & Error Envelope",
        difficulty: "Beginner",
        skillTag: "REST APIs",
        prompt:
          "Build an Express route handler for creating a student project that rejects empty titles, caps tag arrays at 8 items, and returns consistent 400 JSON errors.",
        hint: "Validate types explicitly before reading nested fields; return `{ error, field }` with status 400.",
        expectedOutcome: "Predictable error handling that prevents malformed records from reaching storage.",
      },
      {
        id: "ch-fs-3",
        title: "SQL Top-N Skills Per Branch Query",
        difficulty: "Intermediate",
        skillTag: "SQL",
        prompt:
          "Given tables `students(id, branch)` and `student_skills(student_id, skill)`, write a SQL query returning the top 3 most common skills per branch.",
        hint: "Aggregate counts with GROUP BY branch, skill inside a CTE, then rank with ROW_NUMBER() OVER (PARTITION BY branch ORDER BY cnt DESC).",
        expectedOutcome: "Clean single-query ranking without N+1 round trips.",
      },
    ],
    industryInsight: {
      commonlyRequested: [
        "TypeScript / JavaScript",
        "React or Vue",
        "Node.js / Express or Python APIs",
        "PostgreSQL / SQL",
        "Git pull-request workflow",
        "Automated unit/integration tests",
      ],
      portfolioSignals: [
        "1–2 deployed projects with a working live demo",
        "Clear README explaining architecture and trade-offs",
        "Clean commit history without committed secrets",
      ],
      hiringTimeline:
        "North America & global summer internship applications commonly open August–November for the following summer, with a second wave January–March.",
    },
  },
  {
    title: "AI / Machine Learning Engineer",
    trait: "data-ai",
    keywords: [
      "ai",
      "ml",
      "machine learning",
      "data",
      "python",
      "deep learning",
      "nlp",
      "llm",
      "genai",
      "math",
      "research",
      "analytics",
    ],
    matchSummary:
      "Design, evaluate, and deploy machine learning models and LLM-powered workflows that solve real user problems.",
    dayInLife:
      "Curate and clean datasets, run reproducible model experiments, evaluate accuracy and latency benchmarks, and wrap models in reliable Python/API services.",
    requiredSkills: [
      "Python",
      "Data Structures",
      "Pandas & NumPy",
      "Machine Learning",
      "LLM Prompting & Evals",
      "SQL",
      "FastAPI / APIs",
      "Statistics",
    ],
    entryRoles: [
      "ML Engineering Intern",
      "Applied AI Engineer",
      "Junior Data Scientist",
    ],
    growthOutlook:
      "Rapidly expanding field across applied AI startups, research labs, and enterprise product teams.",
    missingReasons: {
      Python: {
        category: "Language",
        priority: "High",
        reason: "Primary language across ML frameworks, data processing, and AI tooling.",
      },
      "Pandas & NumPy": {
        category: "Data Processing",
        priority: "High",
        reason: "Core libraries for vectorized math and tabular data cleaning.",
      },
      "Machine Learning": {
        category: "Modeling",
        priority: "High",
        reason: "Foundational understanding of train/test splits, overfitting, and classical algorithms.",
      },
      "LLM Prompting & Evals": {
        category: "Applied AI",
        priority: "High",
        reason: "Essential for building reliable generative AI features with measurable quality.",
      },
      Statistics: {
        category: "Math",
        priority: "Medium",
        reason: "Underpins hypothesis testing, confidence intervals, and model evaluation.",
      },
      "FastAPI / APIs": {
        category: "Deployment",
        priority: "Medium",
        reason: "Turns notebook experiments into usable web services.",
      },
      SQL: {
        category: "Data",
        priority: "Medium",
        reason: "Required to extract training and analytics datasets from production databases.",
      },
      "Data Structures": {
        category: "CS Core",
        priority: "Low",
        reason: "Helps pass technical coding rounds alongside ML knowledge.",
      },
    },
    roadmapTemplate: [
      {
        title: "Python & Data Manipulation Fluency",
        duration: "Weeks 1–2 · 12 hrs",
        horizon: "Short-Term",
        cadenceGoal: "Weekly: Complete 2 Pandas cleaning notebooks + 10 SQL drills",
        summary:
          "Build speed with Python, NumPy arrays, Pandas dataframes, and SQL aggregations.",
        learningTasks: [
          "Practice vectorized operations in NumPy and dataframe joins/cleaning in Pandas",
          "Review probability distributions, variance, and correlation metrics",
          "Write clean SQL queries using GROUP BY and window functions",
        ],
        practicalExercises: [
          "Clean and summarize a messy public university admissions or transit dataset",
          "Write a reproducible exploratory analysis notebook with 3 clear visual takeaways",
        ],
      },
      {
        title: "Supervised Learning & Evaluation Rigor",
        duration: "Weeks 3–4 · 14 hrs",
        horizon: "Short-Term",
        cadenceGoal: "Monthly: Train 1 baseline-benchmarked model without leakage",
        summary:
          "Train baseline models and avoid data leakage using proper cross-validation.",
        learningTasks: [
          "Compare linear/logistic regression, random forests, and gradient boosting",
          "Understand precision, recall, F1, ROC-AUC, and RMSE trade-offs",
          "Learn scikit-learn pipelines to prevent preprocessing leakage",
        ],
        practicalExercises: [
          "Train a course-dropout or energy-demand predictor with a strict baseline comparison",
          "Document error analysis on the 10 worst model predictions",
        ],
      },
      {
        title: "Applied GenAI, Retrieval & Evals",
        duration: "Months 2–3 · 12 hrs",
        horizon: "Long-Term",
        cadenceGoal: "Monthly: Ship an LLM workflow backed by a 25-case eval suite",
        summary:
          "Build structured LLM workflows with schema validation and automated grading checks.",
        learningTasks: [
          "Design structured JSON outputs and deterministic evaluation rubrics",
          "Learn chunking, embeddings, and retrieval-augmented generation (RAG) basics",
          "Measure latency, token cost, and failure modes across test cases",
        ],
        practicalExercises: [
          "Build a syllabus Q&A assistant grounded in course PDFs with citation checks",
          "Create a 25-prompt evaluation test suite measuring answer accuracy",
        ],
      },
      {
        title: "Model Serving & Portfolio Packaging",
        duration: "Months 4–6 · 10 hrs",
        horizon: "Long-Term",
        cadenceGoal: "Monthly: Publish 2 reproducible ML APIs + model cards",
        summary:
          "Expose your model via an API and publish clear reproducible documentation.",
        learningTasks: [
          "Wrap an ML/AI pipeline behind a FastAPI or Express endpoint",
          "Add input validation, timeout handling, and clear error responses",
          "Write a concise model card explaining limitations and intended use",
        ],
        practicalExercises: [
          "Deploy a live web interface calling your prediction endpoint",
          "Write a 500-word technical case study detailing your metrics and iterations",
        ],
      },
    ],
    projectTemplates: [
      {
        title: "Automated Resume-to-Role Rubric Scorer",
        problemStatement:
          "First-time applicants get vague feedback on why their resume misses technical screening.",
        summary:
          "Transparent rubric engine combining keyword coverage with semantic alignment and concrete rewrite suggestions.",
        objectives: [
          "Build a labeled test set of 20 sample resumes",
          "Compare rule-based baseline vs ML/LLM rubric alignment",
        ],
        difficulty: "Beginner",
        estimatedTime: "2 weeks",
        targetSkills: ["Python", "Machine Learning", "SQL"],
        deliverables: [
          "Rubric scoring dataset with labeled examples",
          "Calibration report comparing human vs model scores",
          "Clean comparison UI",
        ],
      },
      {
        title: "Academic Paper & Syllabus Concept Mapper",
        problemStatement:
          "Students reading dense research PDFs struggle to connect prerequisites and key claims quickly.",
        summary:
          "An AI-assisted document analyzer that extracts structured prerequisite graphs and testable review questions.",
        objectives: [
          "Enforce strict JSON schema extraction and citation verification",
          "Measure extraction accuracy across 20 course documents",
        ],
        difficulty: "Intermediate",
        estimatedTime: "2–3 weeks",
        targetSkills: ["Python", "LLM Prompting & Evals", "FastAPI / APIs"],
        deliverables: [
          "Structured extraction pipeline with schema validation",
          "20-document evaluation benchmark measuring accuracy",
          "Interactive web viewer for prerequisite concepts",
        ],
      },
      {
        title: "Campus Energy & Peak Lab Demand Forecaster",
        problemStatement:
          "Facilities teams lack short-term forecasts for lab HVAC and power spikes during exam weeks.",
        summary:
          "Tabular time-series forecasting pipeline comparing baseline heuristics against gradient-boosted trees.",
        objectives: [
          "Implement strict temporal train/validation splits with zero leakage",
          "Serve 7-day forecasts through a typed FastAPI endpoint",
        ],
        difficulty: "Advanced",
        estimatedTime: "3 weeks",
        targetSkills: ["Python", "Pandas & NumPy", "Machine Learning", "Statistics"],
        deliverables: [
          "Leakage-free cross-validation notebook",
          "Error breakdown across weekday vs weekend patterns",
          "Lightweight API returning 7-day forecasts",
        ],
      },
    ],
    resources: [
      {
        id: "res-ai-1",
        title: "Kaggle Learn: Intro to Machine Learning & Pandas",
        provider: "Kaggle (Sample Resource)",
        format: "Interactive Notebooks",
        cost: "Free",
        skillTag: "Pandas & ML",
        summary: "Concise hands-on micro-courses with browser notebooks and validation checks.",
      },
      {
        id: "res-ai-2",
        title: "fast.ai Practical Deep Learning",
        provider: "fast.ai (Sample Resource)",
        format: "Video + Notebooks",
        cost: "Free",
        skillTag: "Machine Learning",
        summary: "Top-down practical approach to training and evaluating real models quickly.",
      },
      {
        id: "res-ai-3",
        title: "Google Gemini API Structured Outputs Guide",
        provider: "Google AI Docs (Sample Resource)",
        format: "Developer Guide",
        cost: "Open Docs",
        skillTag: "LLM Prompting & Evals",
        summary: "Patterns for schema-constrained JSON generation and reliable evaluation.",
      },
      {
        id: "res-ai-4",
        title: "StatQuest Fundamentals",
        provider: "StatQuest (Sample Resource)",
        format: "Visual Explanations",
        cost: "Free",
        skillTag: "Statistics",
        summary: "Crystal-clear intuition for bias-variance, ROC curves, and cross-validation.",
      },
    ],
    challenges: [
      {
        id: "ch-ai-1",
        title: "Leakage-Free Train/Test Pipeline",
        difficulty: "Beginner",
        skillTag: "Machine Learning",
        prompt:
          "Given a CSV with missing numeric ages and skewed incomes, build a scikit-learn `Pipeline` that imputes medians and scales features ONLY on the training fold.",
        hint: "Wrap `SimpleImputer` and `StandardScaler` inside `ColumnTransformer` + `Pipeline` before calling `cross_val_score`.",
        expectedOutcome: "Validation scores that reflect true unseen generalization without leakage.",
      },
      {
        id: "ch-ai-2",
        title: "20-Case Prompt Evaluation Harness",
        difficulty: "Intermediate",
        skillTag: "LLM Prompting & Evals",
        prompt:
          "Write a Python script that reads 20 labeled question-answer pairs, runs a structured prompt, and computes exact JSON schema validity + rubric pass rate.",
        hint: "Separate deterministic format checks (valid JSON + required keys) from semantic accuracy checks.",
        expectedOutcome: "Reproducible pass/fail metrics whenever you edit a system prompt.",
      },
      {
        id: "ch-ai-3",
        title: "FastAPI Prediction Endpoint with Validation",
        difficulty: "Intermediate",
        skillTag: "FastAPI / APIs",
        prompt:
          "Create a `/predict` FastAPI endpoint using Pydantic validation that rejects out-of-range numeric inputs with HTTP 422 and returns predicted probability + model version.",
        hint: "Use `Field(ge=0, le=100)` on your Pydantic input schema.",
        expectedOutcome: "Clean API contract safe for frontend consumption.",
      },
    ],
    industryInsight: {
      commonlyRequested: [
        "Python (Pandas, NumPy, scikit-learn / PyTorch)",
        "SQL data extraction",
        "Evaluation metrics & A/B experimentation",
        "Structured LLM workflows & retrieval",
        "FastAPI / Docker basics",
      ],
      portfolioSignals: [
        "Error analysis and baseline comparisons (not just 99% accuracy claims)",
        "Reproducible repo with requirements.txt and sample data",
        "Working API or interactive demo instead of notebook-only code",
      ],
      hiringTimeline:
        "Research/ML intern roles recruit early (September–November), while applied AI startup internships hire year-round.",
    },
  },
  {
    title: "Product Designer (UI/UX)",
    trait: "design-ux",
    keywords: [
      "design",
      "ui",
      "ux",
      "figma",
      "product",
      "visual",
      "research",
      "prototype",
      "creative",
      "accessibility",
      "frontend",
    ],
    matchSummary:
      "Shape intuitive digital products through user research, information architecture, prototyping, and visual craft.",
    dayInLife:
      "Interview users to uncover workflow friction, map user flows, build interactive Figma prototypes, refine design system tokens, and partner closely with engineers.",
    requiredSkills: [
      "Figma",
      "User Research",
      "Wireframing & Flows",
      "Design Systems",
      "Usability Testing",
      "Accessibility (WCAG)",
      "HTML & CSS Basics",
      "Visual Hierarchy",
    ],
    entryRoles: [
      "Product Design Intern",
      "Associate UX Designer",
      "UI/UX Designer",
    ],
    growthOutlook:
      "Strong demand for designers who pair clear systems thinking with practical front-end awareness.",
    missingReasons: {
      Figma: {
        category: "Tooling",
        priority: "High",
        reason: "Primary workspace for collaborative UI design, components, and prototyping.",
      },
      "User Research": {
        category: "Discovery",
        priority: "High",
        reason: "Prevents building polished solutions to the wrong user problem.",
      },
      "Design Systems": {
        category: "Systems",
        priority: "High",
        reason: "Enables consistent spacing, typography, and reusable components at scale.",
      },
      "Accessibility (WCAG)": {
        category: "Standards",
        priority: "High",
        reason: "Ensures contrast, keyboard flow, and legibility for every user.",
      },
      "Wireframing & Flows": {
        category: "Architecture",
        priority: "Medium",
        reason: "Clarifies navigation and edge cases before spending hours on visuals.",
      },
      "Usability Testing": {
        category: "Validation",
        priority: "Medium",
        reason: "Reveals real friction points within 5 short user sessions.",
      },
      "Visual Hierarchy": {
        category: "Craft",
        priority: "Medium",
        reason: "Guides user attention naturally through type scale, spacing, and contrast.",
      },
      "HTML & CSS Basics": {
        category: "Handoff",
        priority: "Low",
        reason: "Improves collaboration with engineers and feasibility judgment.",
      },
    },
    roadmapTemplate: [
      {
        title: "UX Thinking & Information Architecture",
        duration: "Weeks 1–2 · 10 hrs",
        horizon: "Short-Term",
        cadenceGoal: "Weekly: Conduct 2 user interviews + map 1 end-to-end task flow",
        summary:
          "Learn how to frame user problems, conduct interviews, and structure clear task flows.",
        learningTasks: [
          "Study task-flow mapping, jobs-to-be-done, and edge-case states (empty, loading, error)",
          "Learn how to write non-leading user interview questions",
          "Audit 3 everyday student apps for friction and cognitive load",
        ],
        practicalExercises: [
          "Interview 4 classmates about how they plan semester schedules and synthesize 5 insights",
          "Sketch low-fidelity user flows for a simplified course registration workflow",
        ],
      },
      {
        title: "Figma Craft & Design Systems",
        duration: "Weeks 3–4 · 14 hrs",
        horizon: "Short-Term",
        cadenceGoal: "Monthly: Publish a 12-component WCAG AA Figma token kit",
        summary:
          "Master Auto Layout, typography scales, color tokens, and reusable component variants.",
        learningTasks: [
          "Build fluency with Figma Auto Layout, constraints, and component properties",
          "Define a 4px/8px spacing grid and accessible type hierarchy",
          "Check color contrast ratios against WCAG AA standards (4.5:1 text)",
        ],
        practicalExercises: [
          "Create a mini design system with buttons, form inputs, tables, and focus states",
          "Redesign a cluttered campus portal page into a clean desktop + mobile layout",
        ],
      },
      {
        title: "Interactive Prototyping & Usability Testing",
        duration: "Months 2–3 · 12 hrs",
        horizon: "Long-Term",
        cadenceGoal: "Monthly: Run 5 moderated usability tests & log iterations",
        summary:
          "Validate your designs with real clickable prototypes and structured user testing.",
        learningTasks: [
          "Link multi-screen interactive flows in Figma with realistic data",
          "Design a 15-minute usability test script with concrete tasks",
          "Prioritize design fixes by severity and user frequency",
        ],
        practicalExercises: [
          "Run 5 usability tests on your prototype and document every hesitation",
          "Ship a 'before & after' iteration log showing how testing changed the UI",
        ],
      },
      {
        title: "Case Study Storytelling & Handoff",
        duration: "Months 4–6 · 10 hrs",
        horizon: "Long-Term",
        cadenceGoal: "Monthly: Publish 2 deep case studies + present 1 design critique",
        summary:
          "Package your design decisions into concise, outcome-driven portfolio case studies.",
        learningTasks: [
          "Structure case studies around problem, constraints, trade-offs, and outcome",
          "Learn developer handoff specs (spacing tokens, states, responsive breakpoints)",
          "Refine portfolio scannability for 60-second recruiter reviews",
        ],
        practicalExercises: [
          "Publish 2 complete case studies with clear annotated decision callouts",
          "Present a 5-minute walkthrough of one project to a peer or mentor",
        ],
      },
    ],
    projectTemplates: [
      {
        title: "Accessible Campus Transit & Shuttle Companion",
        problemStatement:
          "Students miss night shuttles because route maps are buried in static PDFs with poor mobile contrast.",
        summary:
          "High-contrast mobile-first transit experience designed around one-handed stop lookup and clear disruption states.",
        objectives: [
          "Meet WCAG AA contrast across dark and sunlight screens",
          "Validate stop-lookup speed with 5 student riders",
        ],
        difficulty: "Beginner",
        estimatedTime: "2 weeks",
        targetSkills: [
          "Figma",
          "Accessibility (WCAG)",
          "Wireframing & Flows",
          "Usability Testing",
        ],
        deliverables: [
          "Research synthesis from 5 student riders",
          "WCAG AA color & typography token sheet",
          "Clickable mobile prototype tested with real tasks",
        ],
      },
      {
        title: "Research Lab Collaboration & Spec Workspace",
        problemStatement:
          "Interdisciplinary student research teams lose track of dataset versions and experiment notes across chat apps.",
        summary:
          "A calm desktop SaaS workspace uniting experiment logs, structured tables, and review checklists.",
        objectives: [
          "Design complex data tables with empty, loading, and error states",
          "Build reusable Auto Layout component variants for engineering handoff",
        ],
        difficulty: "Intermediate",
        estimatedTime: "2–3 weeks",
        targetSkills: [
          "Design Systems",
          "Visual Hierarchy",
          "Figma",
          "User Research",
        ],
        deliverables: [
          "Component library with surface discipline",
          "Empty, loading, error, and populated table states",
          "Engineer-ready handoff annotations",
        ],
      },
      {
        title: "First-Gen Scholarship Discovery Simplifier",
        problemStatement:
          "Complex eligibility jargon causes qualified students to abandon scholarship applications early.",
        summary:
          "Plain-language guided eligibility checker and document checklist reducing application drop-off.",
        objectives: [
          "Measure completion time improvement in usability testing",
          "Prototype responsive forms with CSS Flexbox/Grid parity",
        ],
        difficulty: "Advanced",
        estimatedTime: "2–3 weeks",
        targetSkills: ["User Research", "Usability Testing", "HTML & CSS Basics"],
        deliverables: [
          "Before/after usability test completion metrics",
          "Plain-language content hierarchy audit",
          "Responsive interactive prototype",
        ],
      },
    ],
    resources: [
      {
        id: "res-ux-1",
        title: "Figma Learn: Design Systems & Auto Layout",
        provider: "Figma (Sample Resource)",
        format: "Interactive Tutorials",
        cost: "Free",
        skillTag: "Figma",
        summary: "Official walkthroughs on variables, component properties, and responsive frames.",
      },
      {
        id: "res-ux-2",
        title: "Laws of UX & Cognitive Load",
        provider: "Laws of UX (Sample Resource)",
        format: "Visual Reference",
        cost: "Open Docs",
        skillTag: "Visual Hierarchy",
        summary: "Concise heuristics grounded in psychology for clear interface decisions.",
      },
      {
        id: "res-ux-3",
        title: "WebAIM Contrast & WCAG 2.2 Checklist",
        provider: "WebAIM (Sample Resource)",
        format: "Tool & Checklist",
        cost: "Free",
        skillTag: "Accessibility (WCAG)",
        summary: "Practical contrast checking and keyboard accessibility verification.",
      },
      {
        id: "res-ux-4",
        title: "NN/g Usability Testing 101",
        provider: "Nielsen Norman Group (Sample Resource)",
        format: "Articles",
        cost: "Free",
        skillTag: "Usability Testing",
        summary: "Evidence-backed guides on writing task scenarios and running 5-user tests.",
      },
    ],
    challenges: [
      {
        id: "ch-ux-1",
        title: "4-State Component Audit",
        difficulty: "Beginner",
        skillTag: "Design Systems",
        prompt:
          "Take any student dashboard screen and design all 4 missing states: Empty, Loading Skeleton, Validation Error, and Long-Text Overflow.",
        hint: "Use realistic student names and long course titles so truncation and wrapping behavior is obvious.",
        expectedOutcome: "Production-ready screens engineers can implement without guessing.",
      },
      {
        id: "ch-ux-2",
        title: "15-Minute Unbiased Usability Script",
        difficulty: "Beginner",
        skillTag: "Usability Testing",
        prompt:
          "Write 3 realistic task prompts for testing a course planner without using any UI button labels inside the prompt.",
        hint: "Instead of 'Click Filter', say 'Find a 3-credit Tuesday morning lab that fits your schedule.'",
        expectedOutcome: "Honest behavioral feedback revealing real discoverability gaps.",
      },
      {
        id: "ch-ux-3",
        title: "CSS Grid Responsive Card Parity",
        difficulty: "Intermediate",
        skillTag: "HTML & CSS Basics",
        prompt:
          "Implement one of your Figma card grids in clean HTML + CSS Grid shifting smoothly from 1 column (mobile) to 3 columns (desktop).",
        hint: "Use `grid-template-columns: repeat(auto-fit, minmax(260px, 1fr))` with consistent `gap`.",
        expectedOutcome: "Stronger design-to-engineering handoff fluency.",
      },
    ],
    industryInsight: {
      commonlyRequested: [
        "Figma prototyping & Auto Layout",
        "Design systems & token hygiene",
        "User research & usability testing",
        "Accessibility (WCAG AA)",
        "Case study storytelling",
      ],
      portfolioSignals: [
        "2–3 deep case studies showing trade-offs and iterations (not just Dribbble shots)",
        "Before/after evidence from real user feedback",
        "Clean typography and realistic content",
      ],
      hiringTimeline:
        "Design intern portfolios are typically reviewed October–February; keep a scannable 2-case-study site ready early.",
    },
  },
  {
    title: "Data Analyst & Business Intelligence",
    trait: "data-ai",
    keywords: [
      "data",
      "analyst",
      "sql",
      "excel",
      "business",
      "finance",
      "analytics",
      "bi",
      "tableau",
      "powerbi",
      "statistics",
    ],
    matchSummary:
      "Turn messy operational and product data into clear dashboards, SQL metrics, and strategic decisions.",
    dayInLife:
      "Write SQL queries to answer product or business questions, clean datasets, maintain KPI dashboards, investigate funnel drops, and present crisp recommendations to stakeholders.",
    requiredSkills: [
      "SQL",
      "Excel / Sheets",
      "Python or R",
      "Data Visualization",
      "Statistics",
      "Business Metrics",
      "Data Cleaning",
      "Storytelling",
    ],
    entryRoles: [
      "Data Analyst Intern",
      "Business Intelligence Analyst",
      "Product Analyst",
    ],
    growthOutlook:
      "Steady demand across tech, fintech, e-commerce, and consulting firms.",
    missingReasons: {
      SQL: {
        category: "Querying",
        priority: "High",
        reason: "Non-negotiable skill tested in nearly every analytics interview.",
      },
      "Excel / Sheets": {
        category: "Analysis",
        priority: "High",
        reason: "Fastest tool for ad-hoc modeling, pivot tables, and stakeholder sharing.",
      },
      "Data Visualization": {
        category: "BI",
        priority: "High",
        reason: "Communicates trends clearly without overwhelming executives.",
      },
      "Business Metrics": {
        category: "Domain",
        priority: "High",
        reason: "Connects raw rows to retention, conversion, and revenue impact.",
      },
      Statistics: {
        category: "Math",
        priority: "Medium",
        reason: "Essential for A/B test significance and avoiding misleading averages.",
      },
      "Python or R": {
        category: "Automation",
        priority: "Medium",
        reason: "Scales repetitive cleaning and statistical analysis beyond spreadsheets.",
      },
      "Data Cleaning": {
        category: "Preparation",
        priority: "Medium",
        reason: "80% of real analytics work is handling missing, duplicate, or skewed records.",
      },
      Storytelling: {
        category: "Communication",
        priority: "Low",
        reason: "Turns charts into concrete next-step recommendations.",
      },
    },
    roadmapTemplate: [
      {
        title: "SQL Mastery & Relational Thinking",
        duration: "Weeks 1–2 · 12 hrs",
        horizon: "Short-Term",
        cadenceGoal: "Weekly: Solve 10 SQL join/CTE problems",
        summary:
          "Write confident SQL queries involving joins, CTEs, and cohort aggregations.",
        learningTasks: [
          "Master INNER/LEFT JOINs, GROUP BY, HAVING, and CASE statements",
          "Learn CTEs and window functions (ROW_NUMBER, LAG, running totals)",
          "Practice translating plain-English business questions into SQL",
        ],
        practicalExercises: [
          "Solve 20 realistic e-commerce & retention SQL queries",
          "Calculate 7-day and 30-day user retention cohorts on a sample dataset",
        ],
      },
      {
        title: "Spreadsheet Modeling & Statistical Rigor",
        duration: "Weeks 3–4 · 10 hrs",
        horizon: "Short-Term",
        cadenceGoal: "Monthly: Complete 1 A/B test evaluation & sensitivity model",
        summary:
          "Build clean models in Sheets/Excel and interpret A/B test results accurately.",
        learningTasks: [
          "Use XLOOKUP, pivot tables, and dynamic summary formulas",
          "Understand median vs mean, percentiles, and statistical significance",
          "Learn how to spot survivorship bias and Simpson's paradox",
        ],
        practicalExercises: [
          "Build a sensitivity model for a student event budget or SaaS pricing tier",
          "Evaluate a mock A/B test dataset and write a 1-page ship/no-ship memo",
        ],
      },
      {
        title: "Dashboard Design & Python Cleaning",
        duration: "Months 2–3 · 14 hrs",
        horizon: "Long-Term",
        cadenceGoal: "Monthly: Publish 1 cleaned dataset + executive BI dashboard",
        summary:
          "Automate messy CSV cleanup in Python and build decision-ready visual reports.",
        learningTasks: [
          "Clean inconsistent dates, nulls, and categories with Pandas",
          "Choose the right chart type (bar, line, scatter) and eliminate visual clutter",
          "Design KPI hierarchies anchored around clear stakeholder questions",
        ],
        practicalExercises: [
          "Build an executive funnel & retention dashboard in Power BI, Tableau, or Looker Studio",
          "Write a Python cleaning script validating data quality assertions",
        ],
      },
      {
        title: "Case Interviews & Portfolio Memos",
        duration: "Months 4–6 · 10 hrs",
        horizon: "Long-Term",
        cadenceGoal: "Monthly: Write 2 executive case memos + 3 SQL mock sessions",
        summary:
          "Practice product sense metrics questions and publish executive case memos.",
        learningTasks: [
          "Practice diagnosing sudden metric drops systematically",
          "Summarize analyses in 'Headline -> Evidence -> Recommendation' format",
          "Prepare 3 data project walkthroughs for behavioral interviews",
        ],
        practicalExercises: [
          "Publish 2 end-to-end analytics case studies with SQL scripts and executive memos",
          "Complete 2 timed SQL + product metrics mock interviews",
        ],
      },
    ],
    projectTemplates: [
      {
        title: "Student Subscription & Retention Cohort Analysis",
        problemStatement:
          "EdTech teams often measure signups while missing where learners churn in week two.",
        summary:
          "SQL + dashboard deep dive identifying onboarding drop-offs and high-retention study habits.",
        objectives: [
          "Write cohort retention queries using SQL CTEs",
          "Synthesize findings into a 1-page recommendation memo",
        ],
        difficulty: "Beginner",
        estimatedTime: "2 weeks",
        targetSkills: ["SQL", "Business Metrics", "Data Visualization"],
        deliverables: [
          "Annotated SQL repository with cohort & funnel queries",
          "Clean 3-chart executive dashboard",
          "1-page recommendation memo",
        ],
      },
      {
        title: "E-Commerce Checkout Funnel & A/B Experiment Audit",
        problemStatement:
          "Teams celebrate higher click-through rates even when net checkout revenue stays flat.",
        summary:
          "End-to-end experiment evaluation balancing conversion lift against cart value and refund rate.",
        objectives: [
          "Calculate statistical confidence intervals and guardrail impacts",
          "Recommend clear ship/iterate/rollback decision",
        ],
        difficulty: "Intermediate",
        estimatedTime: "1–2 weeks",
        targetSkills: ["Excel / Sheets", "Statistics", "Business Metrics"],
        deliverables: [
          "Hypothesis & guardrail metrics sheet",
          "Confidence interval calculation",
          "Clear stakeholder decision brief",
        ],
      },
      {
        title: "City Bike-Share Rebalancing Optimization Study",
        problemStatement:
          "Commuter bike stations empty out at 9 AM while uphill docks stay full.",
        summary:
          "Demand pattern analysis across weather, day-of-week, and transit hubs to prioritize truck rebalancing.",
        objectives: [
          "Automate messy CSV validation in Python",
          "Rank peak-hour station deficits clearly for operations",
        ],
        difficulty: "Advanced",
        estimatedTime: "2–3 weeks",
        targetSkills: ["Python or R", "Data Cleaning", "Statistics", "Storytelling"],
        deliverables: [
          "Reproducible cleaning & outlier-handling pipeline",
          "Peak-hour station deficit ranking table",
          "Actionable rebalancing schedule proposal",
        ],
      },
    ],
    resources: [
      {
        id: "res-da-1",
        title: "Mode Analytics SQL Tutorial (Basic to Window Functions)",
        provider: "Mode (Sample Resource)",
        format: "Interactive SQL",
        cost: "Free",
        skillTag: "SQL",
        summary: "Industry-favorite progression from basic queries to analytical window functions.",
      },
      {
        id: "res-da-2",
        title: "Storytelling with Data — Chart Critique Archive",
        provider: "Storytelling with Data (Sample Resource)",
        format: "Case Examples",
        cost: "Free",
        skillTag: "Data Visualization",
        summary: "Learn how to remove chart junk and highlight the key takeaway.",
      },
      {
        id: "res-da-3",
        title: "Google Sheets & Excel Pivot Modeling",
        provider: "Coursera / Open Guides (Sample Resource)",
        format: "Guided Lab",
        cost: "Freemium",
        skillTag: "Excel / Sheets",
        summary: "Practical lookup formulas, pivot tables, and clean summary sheets.",
      },
    ],
    challenges: [
      {
        id: "ch-da-1",
        title: "7-Day Retention Cohort SQL Query",
        difficulty: "Intermediate",
        skillTag: "SQL",
        prompt:
          "From an `events(user_id, event_date)` table, compute each user's signup week and the % of users still active 7 days later.",
        hint: "Find `MIN(event_date)` per `user_id` first in a CTE, then LEFT JOIN back to `events` matching `event_date = signup_date + 7`.",
        expectedOutcome: "Accurate cohort retention percentages without double-counting repeat daily events.",
      },
      {
        id: "ch-da-2",
        title: "Metric Drop Diagnosis Framework",
        difficulty: "Beginner",
        skillTag: "Business Metrics",
        prompt:
          "Daily active users fell 18% overnight on Tuesday. List the 5 structured slices you would check first to isolate whether it is a tracking bug, platform outage, or user behavior shift.",
        hint: "Segment by: logging health, OS/browser, geography, acquisition channel, and new vs returning users.",
        expectedOutcome: "Crisp structured diagnostic flow for product analytics interviews.",
      },
    ],
    industryInsight: {
      commonlyRequested: [
        "SQL (joins, CTEs, window functions)",
        "Excel / Google Sheets modeling",
        "Tableau, Power BI, or Looker Studio",
        "Python (Pandas) for cleaning",
        "Clear stakeholder communication",
      ],
      portfolioSignals: [
        "Business question -> SQL/analysis -> concrete recommendation",
        "Clean dashboards with annotated takeaways instead of 12 cramped charts",
      ],
      hiringTimeline:
        "Analytics internships recruit heavily September–March across tech, consulting, and finance.",
    },
  },
  {
    title: "Product Manager (APM)",
    trait: "product-biz",
    keywords: [
      "product",
      "pm",
      "strategy",
      "management",
      "business",
      "startup",
      "growth",
      "marketing",
      "leadership",
      "operations",
    ],
    matchSummary:
      "Bridge user insight, business strategy, and engineering execution to ship products people rely on.",
    dayInLife:
      "Synthesize user feedback and usage metrics, write crisp product specs (PRDs), prioritize roadmaps with engineering/design leads, and coordinate launches.",
    requiredSkills: [
      "Product Discovery",
      "PRD Writing",
      "SQL & Metrics",
      "Prioritization",
      "UX Empathy",
      "Technical Literacy",
      "Stakeholder Comms",
      "A/B Testing",
    ],
    entryRoles: [
      "Associate Product Manager (APM)",
      "Product Management Intern",
      "Product Operations Analyst",
    ],
    growthOutlook:
      "Competitive entry-level path rewarding students who ship real side projects and demonstrate user empathy.",
    missingReasons: {
      "Product Discovery": {
        category: "Strategy",
        priority: "High",
        reason: "Separates real user pain points from feature wishlists.",
      },
      "PRD Writing": {
        category: "Execution",
        priority: "High",
        reason: "Aligns engineering and design around clear scope, edge cases, and success metrics.",
      },
      "SQL & Metrics": {
        category: "Analytics",
        priority: "High",
        reason: "Lets you validate hypotheses directly instead of guessing.",
      },
      Prioritization: {
        category: "Decision Making",
        priority: "High",
        reason: "Helps you say no to low-impact ideas under tight deadlines.",
      },
      "Technical Literacy": {
        category: "Collaboration",
        priority: "Medium",
        reason: "Builds trust with engineers when scoping APIs and trade-offs.",
      },
      "UX Empathy": {
        category: "Design",
        priority: "Medium",
        reason: "Sharpens your eye for intuitive onboarding and frictionless flows.",
      },
      "A/B Testing": {
        category: "Experimentation",
        priority: "Medium",
        reason: "Tests whether launches genuinely improve user behavior.",
      },
      "Stakeholder Comms": {
        category: "Leadership",
        priority: "Low",
        reason: "Keeps teams aligned with concise, structured updates.",
      },
    },
    roadmapTemplate: [
      {
        title: "Product Sense & User Discovery",
        duration: "Weeks 1–2 · 10 hrs",
        horizon: "Short-Term",
        cadenceGoal: "Weekly: Write 1 product teardown + 3 user discovery notes",
        summary:
          "Learn to dissect products, segment users, and uncover root pain points.",
        learningTasks: [
          "Practice deconstructing 3 products into user segments, core loop, and monetization",
          "Learn structured user interview techniques",
          "Understand north-star metrics vs guardrail metrics",
        ],
        practicalExercises: [
          "Write a 2-page product teardown of a campus or productivity app you use weekly",
          "Conduct 5 discovery interviews and synthesize top 3 unmet needs",
        ],
      },
      {
        title: "Specs, Wireframes & Technical Scoping",
        duration: "Weeks 3–4 · 12 hrs",
        horizon: "Short-Term",
        cadenceGoal: "Monthly: Author 1 complete PRD with non-goals & wireframes",
        summary:
          "Write clear PRDs and partner smoothly with designers and developers.",
        learningTasks: [
          "Learn how APIs, databases, and frontend states affect scope estimates",
          "Practice writing concise user stories with acceptance criteria and non-goals",
          "Sketch low-fidelity wireframes to clarify requirements visually",
        ],
        practicalExercises: [
          "Author a complete 1-page PRD for a real feature improvement",
          "Map out error, empty, and edge-case states for your spec",
        ],
      },
      {
        title: "Data Fluency & Experiment Design",
        duration: "Months 2–3 · 12 hrs",
        horizon: "Long-Term",
        cadenceGoal: "Monthly: Build 1 funnel metric model & prioritization matrix",
        summary:
          "Use SQL funnels and experimentation metrics to back product decisions.",
        learningTasks: [
          "Write basic SQL queries to measure activation and retention",
          "Design A/B tests with clear hypotheses and sample size awareness",
          "Apply RICE and effort-vs-impact prioritization frameworks thoughtfully",
        ],
        practicalExercises: [
          "Build a funnel metric model for a hypothetical feature launch",
          "Prioritize a 10-item backlog with written rationale for cuts",
        ],
      },
      {
        title: "Ship a Real Mini-Product & APM Prep",
        duration: "Months 4–6 · 12 hrs",
        horizon: "Long-Term",
        cadenceGoal: "Monthly: Launch a team hackathon/campus build + 4 case drills",
        summary:
          "Demonstrate execution by shipping something tangible and rehearsing product cases.",
        learningTasks: [
          "Launch a no-code, low-code, or teamed hackathon build to real student users",
          "Collect post-launch usage feedback and write a retrospective",
          "Practice product design, execution, and estimation interview prompts",
        ],
        practicalExercises: [
          "Ship a lightweight tool or campus micro-product to at least 15 peers",
          "Record 2 structured 5-minute product case responses",
        ],
      },
    ],
    projectTemplates: [
      {
        title: "PRD + Prototype: Campus Textbook & Lab Kit Exchange",
        problemStatement:
          "Students overpay for single-semester lab kits that sit unused after finals.",
        summary:
          "Full discovery-to-prototype product case including user interviews, pricing model, PRD, and clickable flow.",
        objectives: [
          "Validate demand via 6 structured student interviews",
          "Define crisp V1 scope and explicit non-goals",
        ],
        difficulty: "Beginner",
        estimatedTime: "2 weeks",
        targetSkills: [
          "Product Discovery",
          "PRD Writing",
          "UX Empathy",
          "Prioritization",
        ],
        deliverables: [
          "Interview synthesis from 6 students",
          "Scoped V1 vs V2 PRD with explicit non-goals",
          "Clickable Figma prototype and launch metric plan",
        ],
      },
      {
        title: "Product Analytics Teardown: Onboarding Activation Fix",
        problemStatement:
          "New users sign up for a student planner but abandon before creating their second task.",
        summary:
          "Data-backed redesign proposal pairing SQL funnel diagnosis with an A/B test specification.",
        objectives: [
          "Define activation north-star and guardrail metrics",
          "Write an A/B test hypothesis with clear success criteria",
        ],
        difficulty: "Intermediate",
        estimatedTime: "1–2 weeks",
        targetSkills: ["SQL & Metrics", "A/B Testing", "UX Empathy"],
        deliverables: [
          "Funnel drop-off breakdown",
          "A/B test hypothesis & guardrail metrics doc",
          "Annotated wireframe of proposed onboarding flow",
        ],
      },
      {
        title: "Live Micro-Launch: Club Event RSVP & Check-In Tool",
        problemStatement:
          "Student orgs struggle to estimate food and seating accurately from vague interest forms.",
        summary:
          "Built and shipped lightweight RSVP confirmation tool with real peer feedback.",
        objectives: [
          "Coordinate design + build with 1+ campus club",
          "Measure post-event attendance accuracy improvement",
        ],
        difficulty: "Advanced",
        estimatedTime: "2–3 weeks",
        targetSkills: ["Technical Literacy", "Stakeholder Comms", "Product Discovery"],
        deliverables: [
          "Working prototype used by 1+ student group",
          "Post-launch iteration summary",
          "Stakeholder retrospective brief",
        ],
      },
    ],
    resources: [
      {
        id: "res-pm-1",
        title: "Lenny's Newsletter — Classic PM Frameworks",
        provider: "Lenny's Archive (Sample Resource)",
        format: "Essays & Templates",
        cost: "Freemium",
        skillTag: "PRD Writing",
        summary: "Real-world PRD templates, prioritization lessons, and growth benchmarks.",
      },
      {
        id: "res-pm-2",
        title: "Exponent PM Case Practice Library",
        provider: "Exponent (Sample Resource)",
        format: "Sample Cases",
        cost: "Freemium",
        skillTag: "Product Discovery",
        summary: "Structured examples for product design, execution, and metrics prompts.",
      },
    ],
    challenges: [
      {
        id: "ch-pm-1",
        title: "1-Page PRD With Explicit Non-Goals",
        difficulty: "Beginner",
        skillTag: "PRD Writing",
        prompt:
          "Write a concise 1-page PRD for adding 'Peer Study Buddy Matching' to a campus app, including user problem, 3 acceptance criteria, 2 non-goals, and 1 guardrail metric.",
        hint: "Strong non-goals prevent scope creep (e.g. 'No real-time video calling in V1').",
        expectedOutcome: "Engineering-ready spec readable in under 3 minutes.",
      },
      {
        id: "ch-pm-2",
        title: "Trade-Off Prioritization Exercise",
        difficulty: "Intermediate",
        skillTag: "Prioritization",
        prompt:
          "You have 2 engineering weeks before demo day. Rank these 4 requests and justify what gets cut: Dark mode, CSV export, Password reset bugfix, AI summary.",
        hint: "Reliability/blocker bugs and core workflow completion usually outrank cosmetic polish.",
        expectedOutcome: "Clear impact-vs-effort justification.",
      },
    ],
    industryInsight: {
      commonlyRequested: [
        "Product sense & user discovery",
        "Structured PRD writing",
        "SQL / funnel analytics",
        "Cross-functional communication",
        "Evidence of shipping something real",
      ],
      portfolioSignals: [
        "Launched campus product, hackathon build, or published teardown",
        "Quantified outcomes even at small campus scale",
      ],
      hiringTimeline:
        "Major APM & PM intern cohorts open August–October; startup PM/ops internships hire continuously.",
    },
  },
];

function extractTraitCounts(
  assessment: DiscoveryAssessment
): Record<string, number> {
  if (assessment.traitCounts) return assessment.traitCounts;
  const counts: Record<string, number> = {
    systems: 0,
    "data-ai": 0,
    "design-ux": 0,
    "product-biz": 0,
  };
  for (const q of INTEREST_QUIZ_QUESTIONS) {
    const opt = q.options.find(
      (o) => o.id === assessment.interestAnswers?.[q.id]
    );
    if (opt) counts[opt.trait] += 1;
  }
  return counts;
}

function scoreBlueprint(
  bp: CareerBlueprint,
  profile: StudentProfile,
  assessment?: DiscoveryAssessment | null
): number {
  const haystack = [
    profile.branch,
    profile.careerGoal,
    profile.targetCareer,
    ...profile.interests,
    ...profile.skills,
  ]
    .join(" ")
    .toLowerCase();

  let score = 0;
  for (const kw of bp.keywords) {
    if (haystack.includes(kw)) score += 2;
  }

  const interestText = profile.interests.join(" ").toLowerCase();
  for (const kw of bp.keywords) {
    if (interestText.includes(kw)) score += 1.5;
  }

  const goalText = `${profile.careerGoal} ${profile.targetCareer}`.toLowerCase();
  if (goalText.includes(bp.title.toLowerCase())) {
    score += 4;
  }

  for (const reqSkill of bp.requiredSkills) {
    if (
      profile.skills.some(
        (s) =>
          s.toLowerCase().includes(reqSkill.toLowerCase()) ||
          reqSkill.toLowerCase().includes(s.toLowerCase())
      )
    ) {
      score += 1.5;
    }
  }

  if (assessment) {
    const counts = extractTraitCounts(assessment);
    const matchingQuizCount = counts[bp.trait] ?? 0;
    score += matchingQuizCount * 2.75;

    const style = assessment.dominantStyle.toLowerCase();
    if (bp.trait === "systems" && style.includes("systems")) score += 2;
    if (bp.trait === "data-ai" && style.includes("analytical")) score += 2;
    if (bp.trait === "design-ux" && style.includes("designer")) score += 2;
    if (bp.trait === "product-biz" && style.includes("strategist")) score += 2;

    const apt = assessment.aptitudeAnswers ?? {};
    if (apt["aq-1"] === "a") {
      if (bp.trait === "systems") score += 1.5;
      if (bp.trait === "data-ai") score += 0.75;
    }
    if (apt["aq-2"] === "b") {
      if (bp.trait === "data-ai") score += 2;
      if (bp.trait === "product-biz") score += 1;
    }
    if (apt["aq-3"] === "b") {
      if (bp.trait === "systems") score += 1.75;
      if (bp.trait === "data-ai") score += 1.25;
    }
    if (apt["aq-4"] === "b") {
      if (bp.trait === "design-ux") score += 2;
      if (bp.trait === "product-biz") score += 1.5;
    }
  }

  return score;
}

export function findBestBlueprint(
  targetCareer: string,
  profile: StudentProfile
): CareerBlueprint {
  const q = targetCareer.toLowerCase();
  const exact = CAREER_BLUEPRINTS.find(
    (bp) =>
      bp.title.toLowerCase() === q || bp.keywords.some((kw) => q.includes(kw))
  );
  if (exact) return exact;
  const sorted = [...CAREER_BLUEPRINTS].sort(
    (a, b) => scoreBlueprint(b, profile) - scoreBlueprint(a, profile)
  );
  return sorted[0];
}

export function generateDemoCareerRecommendations(
  profile: StudentProfile,
  assessment?: DiscoveryAssessment | null
): CareerPathRecommendation[] {
  const ranked = [...CAREER_BLUEPRINTS]
    .sort(
      (a, b) =>
        scoreBlueprint(b, profile, assessment) -
        scoreBlueprint(a, profile, assessment)
    )
    .slice(0, 3);

  const traitCounts = assessment ? extractTraitCounts(assessment) : null;

  return ranked.map((bp, idx) => {
    const overlappingSkills = bp.requiredSkills.filter((req) =>
      profile.skills.some(
        (s) =>
          s.toLowerCase() === req.toLowerCase() ||
          req.toLowerCase().includes(s.toLowerCase()) ||
          s.toLowerCase().includes(req.toLowerCase())
      )
    );
    const matchingInterests = profile.interests.filter((interest) => {
      const lower = interest.toLowerCase();
      return (
        bp.title.toLowerCase().includes(lower) ||
        bp.keywords.some((kw) => lower.includes(kw) || kw.includes(lower))
      );
    });

    const profileParts: string[] = [];
    if (overlappingSkills.length > 0) {
      profileParts.push(
        `you already have relevant skills in ${overlappingSkills.slice(0, 3).join(", ")}`
      );
    }
    if (matchingInterests.length > 0) {
      profileParts.push(
        `it aligns directly with your stated interest in ${matchingInterests.slice(0, 2).join(" & ")}`
      );
    }
    const overlapText =
      profileParts.length > 0
        ? `Specifically, ${profileParts.join(" and ")}.`
        : `Your ${profile.branch} background provides transferable problem-solving foundations.`;

    let quizText = "";
    if (assessment) {
      const countForTrait = traitCounts?.[bp.trait] ?? 0;
      const strengths =
        assessment.aptitudeStrengths && assessment.aptitudeStrengths.length > 0
          ? assessment.aptitudeStrengths
          : APTITUDE_QUESTIONS.filter(
              (q) => assessment.aptitudeAnswers?.[q.id] === q.correctOptionId
            ).map((q) => q.domain);
      const strengthNote =
        strengths.length > 0
          ? ` with verified strengths in ${strengths.slice(0, 2).join(" & ")}`
          : "";
      const quizSignal =
        countForTrait > 0
          ? `${countForTrait} of ${INTEREST_QUIZ_QUESTIONS.length} quiz responses pointed toward ${TRAIT_STYLE_LABELS[bp.trait]}`
          : `your overall style (${assessment.dominantStyle}) complements this track`;
      quizText = ` In your Discovery Assessment (${assessment.aptitudeScore}/${assessment.aptitudeTotal} aptitude${strengthNote}), ${quizSignal}.`;
    }

    return {
      id: `demo-career-${idx}-${bp.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      title: bp.title,
      matchSummary: bp.matchSummary,
      whyItSuitsYou: `Matched to your ${profile.educationYear} ${profile.branch} profile and goal ("${profile.careerGoal}"). ${overlapText}${quizText}`,
      dayInLife: bp.dayInLife,
      requiredSkills: bp.requiredSkills,
      entryRoles: bp.entryRoles,
      growthOutlook: bp.growthOutlook,
    };
  });
}

function tokenizeSkill(value: string): string[] {
  return value
    .toLowerCase()
    .split(/[^a-z0-9+#.]+/)
    .map((t) => t.trim())
    .filter(Boolean);
}

export function skillsMatch(skillA: string, skillB: string): boolean {
  const a = skillA.trim().toLowerCase();
  const b = skillB.trim().toLowerCase();
  if (!a || !b) return false;
  if (a === b) return true;

  const tokensA = tokenizeSkill(a);
  const tokensB = tokenizeSkill(b);

  if (a.length <= 2 || b.length <= 2) {
    return tokensA.some((t) => tokensB.includes(t));
  }

  if (tokensA.some((t) => t.length >= 3 && tokensB.includes(t))) {
    return true;
  }

  return (a.length >= 3 && b.includes(a)) || (b.length >= 3 && a.includes(b));
}

export function hasMatchingBlueprint(targetCareer: string): boolean {
  const q = targetCareer.trim().toLowerCase();
  if (!q) return false;
  return CAREER_BLUEPRINTS.some(
    (bp) =>
      bp.title.toLowerCase() === q || bp.keywords.some((kw) => q.includes(kw))
  );
}

export interface SkillReadinessSummary {
  hasData: boolean;
  isOutdated: boolean;
  percent: number | null;
  existingCount: number;
  missingCount: number;
  totalEvaluated: number;
}

export function calculateSkillReadiness(
  report: SkillGapReport | null,
  targetCareer?: string,
  isStaleFlag?: boolean
): SkillReadinessSummary {
  if (!report) {
    return {
      hasData: false,
      isOutdated: false,
      percent: null,
      existingCount: 0,
      missingCount: 0,
      totalEvaluated: 0,
    };
  }

  const existingCount = report.existingSkills.length;
  const missingCount = report.missingSkills.length;
  const totalEvaluated = existingCount + missingCount;
  const targetMismatch = Boolean(
    targetCareer &&
      targetCareer.trim() &&
      report.targetCareer.trim().toLowerCase() !== targetCareer.trim().toLowerCase()
  );

  if (totalEvaluated === 0) {
    return {
      hasData: false,
      isOutdated: true,
      percent: null,
      existingCount: 0,
      missingCount: 0,
      totalEvaluated: 0,
    };
  }

  return {
    hasData: true,
    isOutdated: Boolean(isStaleFlag) || targetMismatch,
    percent: Math.round((existingCount / totalEvaluated) * 100),
    existingCount,
    missingCount,
    totalEvaluated,
  };
}

export function buildPriorityAreasFromMissing(
  missingSkills: MissingSkillItem[],
  targetCareer: string
): SkillGapReport["priorityAreas"] {
  const highMissing = missingSkills.filter((m) => m.priority === "High");
  const topMissing = (highMissing.length > 0 ? highMissing : missingSkills).slice(
    0,
    3
  );

  return topMissing.length > 0
    ? topMissing.map((item) => ({
        title: `Build fluency in ${item.name}`,
        action: `${item.reason} Complete one focused daily block and challenge this week.`,
      }))
    : [
        {
          title: "Deepen portfolio proof",
          action: `You already cover the core checklist for ${targetCareer}. Focus on shipping a measurable capstone project.`,
        },
        {
          title: "Practice mock interviews",
          action: "Use Professional Identity to rehearse role-specific behavioral and technical prompts.",
        },
        {
          title: "Apply with clear positioning",
          action: "Track target internships in Internships & Jobs.",
        },
      ];
}

export function reconcileSkillGapWithSkills(
  report: SkillGapReport,
  updatedSkills: string[],
  profile: StudentProfile
): SkillGapReport {
  const bp = hasMatchingBlueprint(report.targetCareer)
    ? findBestBlueprint(report.targetCareer, profile)
    : null;

  const nextExisting: string[] = [];
  const nextMissing: MissingSkillItem[] = [];

  for (const existing of report.existingSkills) {
    const stillHas = updatedSkills.some((s) => skillsMatch(s, existing));
    if (stillHas) {
      if (!nextExisting.some((x) => x.toLowerCase() === existing.toLowerCase())) {
        nextExisting.push(existing);
      }
    } else {
      const bpMeta = bp?.missingReasons[existing];
      const isBlueprintRequired = bp
        ? bp.requiredSkills.some((req) => skillsMatch(req, existing))
        : true;
      if (isBlueprintRequired) {
        nextMissing.push({
          name: existing,
          priority: bpMeta?.priority ?? "High",
          category: bpMeta?.category ?? "Core Skill",
          reason:
            bpMeta?.reason ??
            `Removed from your active skill profile; needed for ${report.targetCareer}.`,
        });
      }
    }
  }

  for (const item of report.missingSkills) {
    const nowHas = updatedSkills.some((s) => skillsMatch(s, item.name));
    if (nowHas) {
      if (!nextExisting.some((x) => x.toLowerCase() === item.name.toLowerCase())) {
        nextExisting.push(item.name);
      }
    } else if (
      !nextMissing.some((m) => m.name.toLowerCase() === item.name.toLowerCase())
    ) {
      nextMissing.push(item);
    }
  }

  if (bp) {
    for (const req of bp.requiredSkills) {
      const covered =
        nextExisting.some((e) => skillsMatch(e, req)) ||
        nextMissing.some((m) => skillsMatch(m.name, req));
      if (!covered) {
        const hasSkill = updatedSkills.some((s) => skillsMatch(s, req));
        if (hasSkill) {
          nextExisting.push(req);
        } else {
          const meta = bp.missingReasons[req] ?? {
            category: "Core",
            priority: "Medium" as const,
            reason: `Expected competency for entry-level ${report.targetCareer} roles.`,
          };
          nextMissing.push({
            name: req,
            priority: meta.priority,
            category: meta.category,
            reason: meta.reason,
          });
        }
      }
    }
  }

  return {
    ...report,
    existingSkills: nextExisting,
    missingSkills: nextMissing,
    priorityAreas: buildPriorityAreasFromMissing(nextMissing, report.targetCareer),
    generatedAt: new Date().toISOString(),
  };
}

export function mergeRoadmapPreservingProgress(
  prevRoadmap: RoadmapMilestone[],
  freshRoadmap: RoadmapMilestone[],
  sameCareer: boolean
): RoadmapMilestone[] {
  const customMilestones = prevRoadmap.filter((m) => m.isCustom);

  const completedTaskLabels = new Set<string>();
  for (const m of prevRoadmap) {
    for (const t of m.tasks) {
      if (t.completed) {
        completedTaskLabels.add(t.label.trim().toLowerCase());
      }
    }
  }

  const prevByTitle = new Map(
    prevRoadmap.map((m) => [m.title.trim().toLowerCase(), m])
  );

  const mergedFresh = freshRoadmap.map((m) => {
    const prevMatch = prevByTitle.get(m.title.trim().toLowerCase());
    const customTasks =
      sameCareer && prevMatch
        ? prevMatch.tasks.filter(
            (t) =>
              (t.id.startsWith("task-add-") || t.id.startsWith("task-custom-")) &&
              !m.tasks.some(
                (ft) => ft.label.trim().toLowerCase() === t.label.trim().toLowerCase()
              )
          )
        : [];

    const tasks = [
      ...m.tasks.map((t) => {
        const labelLower = t.label.trim().toLowerCase();
        const wasDone =
          (sameCareer && completedTaskLabels.has(labelLower)) ||
          Boolean(
            prevMatch?.tasks.some(
              (pt) =>
                pt.completed && pt.label.trim().toLowerCase() === labelLower
            )
          );
        return wasDone ? { ...t, completed: true } : t;
      }),
      ...customTasks,
    ];

    return {
      ...m,
      tasks,
    };
  });

  const freshTitleSet = new Set(
    mergedFresh.map((m) => m.title.trim().toLowerCase())
  );

  const preservedProgressMilestones: RoadmapMilestone[] = [];
  for (const prevM of prevRoadmap) {
    if (prevM.isCustom) continue;
    const prevTitleLower = prevM.title.trim().toLowerCase();
    if (freshTitleSet.has(prevTitleLower)) continue;

    const completedTasks = prevM.tasks.filter((t) => t.completed);
    const customTasks = prevM.tasks.filter(
      (t) => t.id.startsWith("task-add-") || t.id.startsWith("task-custom-")
    );
    if (completedTasks.length === 0 && !(sameCareer && customTasks.length > 0)) {
      continue;
    }

    const allCompleted =
      prevM.tasks.length > 0 && completedTasks.length === prevM.tasks.length;

    if (allCompleted || sameCareer) {
      preservedProgressMilestones.push(prevM);
    } else {
      preservedProgressMilestones.push({
        ...prevM,
        summary: `${prevM.summary} (Preserved completed progress)`,
        tasks: completedTasks,
      });
    }
  }

  const uniqueCustom = customMilestones.filter(
    (cm) => !freshTitleSet.has(cm.title.trim().toLowerCase())
  );

  return [
    ...mergedFresh,
    ...preservedProgressMilestones,
    ...uniqueCustom,
  ];
}

export function generateDemoSkillGap(
  profile: StudentProfile,
  targetCareer: string
): SkillGapReport {
  const bp = findBestBlueprint(targetCareer, profile);

  const existingSkills: string[] = [];
  const missingSkills: MissingSkillItem[] = [];

  for (const req of bp.requiredSkills) {
    const matched = profile.skills.find((s) => skillsMatch(s, req));
    if (matched) {
      existingSkills.push(req);
    } else {
      const meta = bp.missingReasons[req] ?? {
        category: "Core",
        priority: "Medium" as const,
        reason: `Expected competency for entry-level ${targetCareer} roles.`,
      };
      missingSkills.push({
        name: req,
        priority: meta.priority,
        category: meta.category,
        reason: meta.reason,
      });
    }
  }

  const priorityAreas = buildPriorityAreasFromMissing(missingSkills, targetCareer);

  return {
    targetCareer,
    existingSkills,
    missingSkills,
    priorityAreas,
    generatedAt: new Date().toISOString(),
  };
}

export function generateDemoLearningPlan(
  profile: StudentProfile,
  targetCareer: string,
  missingSkills: string[]
): LearningPlanBundle {
  const bp = findBestBlueprint(targetCareer, profile);
  const focusList =
    missingSkills.length > 0
      ? missingSkills
      : bp.requiredSkills.slice(0, 4);

  const dailyPlan: DailyLearningDay[] = [
    {
      day: "Day 1 · Mon",
      focusTopic: focusList[0] ?? bp.requiredSkills[0],
      duration: "45 mins",
      activity: `Read core fundamentals on ${focusList[0] ?? bp.requiredSkills[0]} and write 3 concise summary notes.`,
    },
    {
      day: "Day 2 · Tue",
      focusTopic: focusList[0] ?? bp.requiredSkills[0],
      duration: "60 mins",
      activity: `Complete a hands-on mini exercise applying ${focusList[0] ?? bp.requiredSkills[0]} from scratch.`,
    },
    {
      day: "Day 3 · Wed",
      focusTopic: focusList[1] ?? bp.requiredSkills[1],
      duration: "45 mins",
      activity: `Explore ${focusList[1] ?? bp.requiredSkills[1]} documentation and inspect a real open-source example.`,
    },
    {
      day: "Day 4 · Thu",
      focusTopic: focusList[2] ?? bp.requiredSkills[2],
      duration: "60 mins",
      activity: `Tackle one coding/practice challenge below and document edge cases.`,
    },
    {
      day: "Day 5 · Fri",
      focusTopic: "Review & Portfolio Integration",
      duration: "50 mins",
      activity: `Push a clean commit or project update showing what you practiced this week.`,
    },
  ];

  return {
    targetCareer,
    dailyPlan,
    resources: bp.resources,
    challenges: bp.challenges,
    generatedAt: new Date().toISOString(),
  };
}

export function generateDemoRoadmap(
  profile: StudentProfile,
  targetCareer: string
): RoadmapMilestone[] {
  const bp = findBestBlueprint(targetCareer, profile);
  return bp.roadmapTemplate.map((m, mIdx) => ({
    id: `ms-${Date.now()}-${mIdx}`,
    title: m.title,
    duration: m.duration,
    horizon: m.horizon,
    cadenceGoal: m.cadenceGoal,
    summary: m.summary,
    tasks: [
      ...m.learningTasks.map((label, tIdx) => ({
        id: `task-l-${mIdx}-${tIdx}`,
        label,
        kind: "learning" as const,
        completed: false,
      })),
      ...m.practicalExercises.map((label, eIdx) => ({
        id: `task-e-${mIdx}-${eIdx}`,
        label,
        kind: "exercise" as const,
        completed: false,
      })),
    ],
  }));
}

export function generateDemoProjects(
  profile: StudentProfile,
  targetCareer: string
): PortfolioProject[] {
  const bp = findBestBlueprint(targetCareer, profile);
  return bp.projectTemplates.map((p, idx) => ({
    id: `proj-demo-${Date.now()}-${idx}`,
    title: p.title,
    problemStatement: p.problemStatement,
    summary: p.summary,
    objectives: p.objectives,
    difficulty: p.difficulty,
    estimatedTime: p.estimatedTime,
    targetSkills: p.targetSkills,
    deliverables: p.deliverables,
    status: "Suggested",
  }));
}

export const DEFAULT_GITHUB_CHECKLIST: GitHubChecklistItem[] = [
  {
    id: "gh-1",
    label: "Pin 3–4 strongest repositories on your GitHub profile",
    detail: "Order them so your best project aligned with your target career sits first.",
    completed: false,
  },
  {
    id: "gh-2",
    label: "Write problem-first READMEs with screenshots or architecture notes",
    detail: "Include problem statement, stack, setup commands, and what you learned.",
    completed: false,
  },
  {
    id: "gh-3",
    label: "Add live demo links or short walkthrough GIFs",
    detail: "Recruiters spend ~30 seconds scanning; make output visible immediately.",
    completed: false,
  },
  {
    id: "gh-4",
    label: "Verify zero leaked keys and clean `.gitignore` hygiene",
    detail: "Never commit `.env`, `node_modules`, or build artifacts.",
    completed: false,
  },
  {
    id: "gh-5",
    label: "Add unit tests and a concise profile bio matching your target role",
    detail: "Even 4–5 focused tests signal engineering discipline.",
    completed: false,
  },
];

export const SAMPLE_OPEN_SOURCE_STARTERS: OpenSourceStarterItem[] = [
  {
    id: "oss-1",
    projectName: "CampusDocs Accessibility Kit (Sample Track)",
    domain: "Frontend & Accessibility",
    issueType: "good first issue · Keyboard navigation & ARIA labels",
    skills: ["React", "TypeScript", "HTML & CSS", "Accessibility (WCAG)"],
    whyGoodFirstIssue:
      "Small scoped UI components with clear visual test cases and mentor review notes.",
    isDemoData: true,
  },
  {
    id: "oss-2",
    projectName: "PyData Student Benchmarks (Sample Track)",
    domain: "Python & Data Tooling",
    issueType: "good first issue · Add dataset validation unit tests",
    skills: ["Python", "Pandas & NumPy", "Testing"],
    whyGoodFirstIssue:
      "Well-documented test suite where you can practice pytest fixtures and edge-case checks.",
    isDemoData: true,
  },
  {
    id: "oss-3",
    projectName: "OpenSyllabus API Schema (Sample Track)",
    domain: "Backend & Documentation",
    issueType: "good first issue · OpenAPI docs & input validation errors",
    skills: ["Node.js", "REST APIs", "SQL", "Git & GitHub"],
    whyGoodFirstIssue:
      "Helps you learn clean PR workflow, schema validation, and API error formatting.",
    isDemoData: true,
  },
];

export const SAMPLE_OPPORTUNITIES: OpportunityItem[] = [
  {
    id: "opp-1",
    title: "CampusBuild AI & Product Hackathon",
    organizer: "University Innovation Collective (Sample)",
    category: "Hackathon",
    mode: "Hybrid",
    eligibility: "1st–4th Year Undergraduates · Teams of 2–4",
    deadlineDate: "2026-12-18",
    deadlineLabel: "Demo Deadline: Dec 18, 2026",
    focusSkills: ["React", "TypeScript", "Python", "LLM Prompting & Evals", "Figma"],
    summary:
      "Build a working campus utility or student productivity tool in 48 hours with mentor office hours from alumni engineers and designers.",
    prepChecklist: [
      "Form a balanced team (frontend, backend/AI, design/pitch)",
      "Scope an MVP solvable in 24 hours so you have time for polish",
      "Prepare a crisp 3-minute live demo without slide overload",
    ],
    sourceType: "demo",
    isDemoData: true,
  },
  {
    id: "opp-2",
    title: "Civic Sustainability Ideathon",
    organizer: "GreenCampus Student Alliance (Sample)",
    category: "Ideathon",
    mode: "Remote",
    eligibility: "All Branches · Individuals or Teams of 3",
    deadlineDate: "2026-12-22",
    deadlineLabel: "Demo Deadline: Dec 22, 2026",
    focusSkills: ["Product Discovery", "User Research", "Figma", "Storytelling"],
    summary:
      "Pitch an evidence-backed product concept solving campus waste, transit, or energy inefficiencies with a 5-slide deck and user validation quotes.",
    prepChecklist: [
      "Interview 4 peers to ground your problem statement in real quotes",
      "Define clear impact metrics and V1 feasibility constraints",
      "Sketch 2–3 low-fidelity flow screens",
    ],
    sourceType: "demo",
    isDemoData: true,
  },
  {
    id: "opp-3",
    title: "Summer Software Engineering Intern Cohort",
    organizer: "Northstar Cloud Systems (Sample)",
    category: "Internship",
    mode: "Hybrid",
    eligibility: "2nd & 3rd Year CS / Engineering Students",
    deadlineDate: "2027-01-15",
    deadlineLabel: "Demo Deadline: Jan 15, 2027",
    focusSkills: ["TypeScript", "React", "Node.js", "SQL", "Git & GitHub"],
    summary:
      "Paid summer engineering internship pairing students with production product squads to ship customer-facing features and automated tests.",
    prepChecklist: [
      "Ensure 2 deployed full-stack projects are linked cleanly on your resume",
      "Practice explaining REST API error handling and SQL schema choices",
      "Review data structures & clean code fundamentals",
    ],
    sourceType: "demo",
    isDemoData: true,
  },
  {
    id: "opp-4",
    title: "First-Gen STEM & Design Builders Scholarship",
    organizer: "Horizon Education Foundation (Sample)",
    category: "Scholarship",
    mode: "Remote",
    eligibility: "1st–3rd Year Full-Time College Students",
    deadlineDate: "2027-01-30",
    deadlineLabel: "Demo Deadline: Jan 30, 2027",
    focusSkills: ["Leadership", "Portfolio Projects", "Academic Progress"],
    summary:
      "Annual tuition & hardware micro-grant supporting undergraduate builders creating community-focused technical or design projects.",
    prepChecklist: [
      "Draft a concise 350-word personal statement on a problem you care about",
      "Attach 1–2 documented project summaries from Professional Identity",
      "Confirm unofficial transcript & mentor reference readiness",
    ],
    sourceType: "demo",
    isDemoData: true,
  },
  {
    id: "opp-5",
    title: "Applied ML & Evaluation Research Externship",
    organizer: "Meridian Labs (Sample)",
    category: "Internship",
    mode: "Remote",
    eligibility: "3rd–4th Year & Postgrad Students",
    deadlineDate: "2027-01-20",
    deadlineLabel: "Demo Deadline: Jan 20, 2027",
    focusSkills: ["Python", "Machine Learning", "LLM Prompting & Evals", "Statistics"],
    summary:
      "Part-time mentored externship focused on designing structured model evaluation benchmarks and reproducible error analysis.",
    prepChecklist: [
      "Share a GitHub notebook demonstrating leakage-free cross-validation",
      "Be ready to discuss precision/recall trade-offs on real examples",
      "Highlight technical writing clarity",
    ],
    sourceType: "demo",
    isDemoData: true,
  },
  {
    id: "opp-6",
    title: "Open Accessibility & UX Designathon",
    organizer: "DesignForAll Student Guild (Sample)",
    category: "Hackathon",
    mode: "Remote",
    eligibility: "Design & Engineering Students",
    deadlineDate: "2027-02-05",
    deadlineLabel: "Demo Deadline: Feb 5, 2027",
    focusSkills: ["Figma", "Accessibility (WCAG)", "User Research", "Usability Testing"],
    summary:
      "Redesign an everyday civic or educational workflow to meet WCAG AA accessibility standards and validate with real screen-reader checks.",
    prepChecklist: [
      "Audit color contrast and keyboard tab order early",
      "Include at least 3 rapid user feedback quotes in your pitch",
      "Show interactive before/after flows in Figma",
    ],
    sourceType: "demo",
    isDemoData: true,
  },
];

export function generateDemoIdentity(
  profile: StudentProfile,
  projects: PortfolioProject[],
  tone: "Concise" | "Technical" | "Story-Driven"
): ProfessionalIdentityDraft {
  const target = profile.targetCareer || profile.careerGoal;
  const topSkills =
    profile.skills.slice(0, 5).join(", ") ||
    "problem solving and foundational engineering";
  const topInterests =
    profile.interests.slice(0, 2).join(" & ") || "building practical tools";

  let headline = `${profile.educationYear} ${profile.branch} Student | Aspiring ${target} | ${profile.skills.slice(0, 3).join(" · ") || "Builder"}`;
  let elevatorPitch = "";
  let linkedInAbout = "";

  if (tone === "Technical") {
    headline = `Aspiring ${target} · ${profile.branch} (${profile.educationYear}) · ${profile.skills.slice(0, 4).join(" / ")}`;
    elevatorPitch = `I am a ${profile.educationYear} ${profile.branch} student focused on ${target}, working primarily with ${topSkills}. My current work centers on building verifiable, well-tested projects around ${topInterests}.`;
    linkedInAbout = `I'm a ${profile.educationYear} ${profile.branch} student building hands-on depth toward ${target}. My technical toolkit centers on ${topSkills}, with an emphasis on clean architecture, measurable outcomes, and clear documentation.\n\nRight now, I'm focused on closing practical skill gaps through milestone-driven engineering projects and collaborative builds. I'm actively looking for internships, research collaborations, and hackathon teams focused on ${topInterests}.`;
  } else if (tone === "Story-Driven") {
    elevatorPitch = `As a ${profile.educationYear} ${profile.branch} student, I'm drawn to ${target} because it turns curiosity in ${topInterests} into tools people can actually use. I pair academic foundations with ${topSkills} to ship real student-led projects.`;
    linkedInAbout = `Every project I take on starts with a question I've seen classmates or teams run into firsthand. Studying ${profile.branch} (${profile.educationYear}) gave me the structured foundation, and exploring ${topInterests} pushed me toward ${target}.\n\nAlong the way, I've built practical fluency in ${topSkills}—turning ideas from rough notes into working prototypes and documented builds. I enjoy working with curious peers and mentors, and I'm eager to contribute to an internship team where I can learn fast and ship meaningful work.`;
  } else {
    elevatorPitch = `I'm ${profile.name}, a ${profile.educationYear} ${profile.branch} student preparing for ${target} roles. I bring hands-on experience with ${topSkills} and a strong focus on ${topInterests}.`;
    linkedInAbout = `${profile.educationYear} ${profile.branch} student working toward ${target}. Currently focused on applying ${topSkills} to build reliable, user-centered projects.\n\nGoal: ${profile.careerGoal}. Open to internships, hackathons, and technical collaborations.`;
  }

  const activeProjects =
    projects.length > 0
      ? projects.slice(0, 3)
      : generateDemoProjects(profile, target).slice(0, 2);

  const projectDescriptions = activeProjects.map((p) => ({
    title: p.title,
    readmeSummary: `${p.summary} Designed to address: ${p.problemStatement}`,
    resumeBullets: [
      `Built ${p.title} using ${p.targetSkills.slice(0, 3).join(", ")} to solve ${p.problemStatement.charAt(0).toLowerCase() + p.problemStatement.slice(1)}`,
      ...p.deliverables
        .slice(0, 2)
        .map(
          (d) =>
            `Delivered ${d.charAt(0).toLowerCase() + d.slice(1)} within a ${p.estimatedTime} build cycle.`
        ),
    ],
  }));

  return {
    headline,
    elevatorPitch,
    linkedInAbout,
    projectDescriptions,
    tone,
    generatedAt: new Date().toISOString(),
  };
}

export function getSampleInterviewQuestions(
  targetCareer: string
): MockInterviewQuestion[] {
  return [
    {
      id: "iq-beh-1",
      category: "Behavioral",
      question:
        "Tell me about a time a technical or team project hit an unexpected blocker. How did you unblock it?",
      focusTip: "Use Situation -> Action -> Measurable Outcome in 3–5 clear sentences.",
    },
    {
      id: "iq-tech-1",
      category: "Technical",
      question: `Walk me through a project you built or plan to build for ${targetCareer}. What trade-off did you make in your stack or design?`,
      focusTip: "Explain why you picked your approach over an alternative and what you'd improve next.",
    },
    {
      id: "iq-role-1",
      category: "Role Sense",
      question: `Why are you interested in ${targetCareer} right now, and how does your current coursework prepare you for it?`,
      focusTip: "Connect your academic background + 1–2 concrete skills + genuine curiosity.",
    },
  ];
}

export function generateDemoInterviewFeedback(
  profile: StudentProfile,
  question: string,
  answer: string
): InterviewFeedback {
  const wordCount = answer.trim().split(/\s+/).filter(Boolean).length;
  const mentionsSkill = profile.skills.some((s) =>
    answer.toLowerCase().includes(s.toLowerCase())
  );
  const mentionsOutcome =
    /\d+|percent|%|faster|tested|built|shipped|reduced|improved/i.test(answer);

  const strengths: string[] = [];
  if (wordCount >= 30) {
    strengths.push("Good substance and context—your answer gives the interviewer real detail to follow up on.");
  } else {
    strengths.push("Direct and concise phrasing—easy to follow without filler.");
  }
  if (mentionsSkill) {
    strengths.push("Effective mention of concrete skills from your toolkit, grounding your answer in practice.");
  } else {
    strengths.push("Clear personal perspective aligned with your student experience.");
  }

  const improvements: string[] = [];
  if (!mentionsOutcome) {
    improvements.push("Add a measurable outcome or concrete verification step (e.g., tests added, time saved, or peer feedback).");
  }
  if (wordCount < 35) {
    improvements.push("Expand slightly on *why* you chose your approach and what trade-off you considered.");
  } else {
    improvements.push("Tighten your closing sentence so the takeaway lands crisply in under 60 seconds spoken.");
  }

  return {
    question,
    answer,
    strengths,
    improvements,
    sampleUpgrade: `In my ${profile.branch} project, we needed to solve [specific blocker]. Using ${profile.skills.slice(0, 2).join(" and ") || "a structured approach"}, I isolated the bottleneck, tested two alternatives, and shipped a cleaner solution that improved reliability and cut manual effort.`,
    mode: "demo",
    createdAt: new Date().toISOString(),
  };
}

export const SAMPLE_ROLE_ARCHETYPES: RoleMatchProfile[] = [
  {
    id: "role-swe-intern",
    roleTitle: "Software Engineering Intern",
    track: "Engineering",
    requiredSkills: ["TypeScript", "React", "Node.js", "SQL", "Git & GitHub", "REST APIs"],
    typicalResponsibilities:
      "Ship scoped frontend/backend features, write unit tests, debug API edge cases, and participate in code reviews.",
    hiringWindowNote: "Sample Role Archetype · Typical summer intake opens Aug–Nov & Jan–Feb",
    isSampleArchetype: true,
  },
  {
    id: "role-ai-intern",
    roleTitle: "Applied AI / ML Intern",
    track: "AI & Data",
    requiredSkills: ["Python", "Pandas & NumPy", "Machine Learning", "LLM Prompting & Evals", "SQL"],
    typicalResponsibilities:
      "Clean evaluation datasets, run baseline experiments, build structured AI workflows, and monitor quality metrics.",
    hiringWindowNote: "Sample Role Archetype · Hiring cycles in Fall & Spring semesters",
    isSampleArchetype: true,
  },
  {
    id: "role-ux-intern",
    roleTitle: "Product Design (UI/UX) Intern",
    track: "Design",
    requiredSkills: ["Figma", "User Research", "Design Systems", "Usability Testing", "Accessibility (WCAG)"],
    typicalResponsibilities:
      "Conduct user interviews, create interactive Figma prototypes, maintain design tokens, and partner on handoff.",
    hiringWindowNote: "Sample Role Archetype · Portfolio reviews run Oct–Feb",
    isSampleArchetype: true,
  },
  {
    id: "role-da-intern",
    roleTitle: "Data & Business Intelligence Intern",
    track: "Analytics",
    requiredSkills: ["SQL", "Excel / Sheets", "Data Visualization", "Statistics", "Python or R"],
    typicalResponsibilities:
      "Write SQL cohort queries, maintain executive KPI dashboards, and investigate funnel conversion shifts.",
    hiringWindowNote: "Sample Role Archetype · Recruiting across Fall, Winter & Spring",
    isSampleArchetype: true,
  },
  {
    id: "role-apm-intern",
    roleTitle: "Associate Product Manager Intern",
    track: "Product",
    requiredSkills: ["Product Discovery", "PRD Writing", "SQL & Metrics", "Prioritization", "UX Empathy"],
    typicalResponsibilities:
      "Synthesize customer feedback, draft feature specs, define success metrics, and coordinate launch readiness.",
    hiringWindowNote: "Sample Role Archetype · Major APM programs open early Fall",
    isSampleArchetype: true,
  },
];

export function getIndustryInsightsForTarget(
  profile: StudentProfile
) {
  const bp = findBestBlueprint(profile.targetCareer || profile.careerGoal, profile);
  return {
    roleTitle: bp.title,
    ...bp.industryInsight,
  };
}

export function generateDemoWeeklyPlan(state: PathoraState): WeeklyActionPlan {
  const profile = state.profile!;
  const target = profile.targetCareer || profile.careerGoal;
  const pendingRoadmapTasks = state.roadmap.flatMap((m) =>
    m.tasks.filter((t) => !t.completed).map((t) => ({ milestone: m.title, task: t.label }))
  );
  const reportAligned =
    state.skillGapReport &&
    state.skillGapReport.targetCareer.trim().toLowerCase() === target.trim().toLowerCase() &&
    !state.syncMeta?.staleModules?.skillGap;
  const missingSkills = reportAligned
    ? state.skillGapReport?.missingSkills ?? []
    : [];
  const activeInterviewApps = state.jobApplications.filter(
    (a) => a.status === "Interview"
  );
  const savedApps = state.jobApplications.filter((a) => a.status === "Saved");
  const incompleteGh = state.githubChecklist.filter((g) => !g.completed);
  const inProgressProjects = state.projects.filter(
    (p) => p.status === "In Progress" || p.status === "Planned"
  );

  let nextBestAction: WeeklyActionPlan["nextBestAction"];
  if (!state.discoveryAssessment) {
    nextBestAction = {
      title: "Complete the Interest Quiz & Aptitude Check",
      reason:
        "You haven't completed the Discover assessment yet. Finishing it calibrates your career matches and weekly guidance.",
      targetModule: "discovery",
      ctaLabel: "Take Discover Quiz",
    };
  } else if (activeInterviewApps.length > 0) {
    nextBestAction = {
      title: `Practice Mock Interview for ${activeInterviewApps[0].company}`,
      reason: `You have an active Interview stage logged for ${activeInterviewApps[0].roleTitle}. Rehearsing structured answers now yields immediate returns.`,
      targetModule: "identity",
      ctaLabel: "Open Mock Interview",
    };
  } else if (missingSkills.length > 0 && state.learningPlan === null) {
    nextBestAction = {
      title: `Start Daily Learning Plan for ${missingSkills[0].name}`,
      reason: `${missingSkills[0].name} is a ${missingSkills[0].priority}-priority skill gap for ${target}. Generate your 5-day plan and practice challenge.`,
      targetModule: "skill-gap",
      ctaLabel: "Open Learn & Upskill",
    };
  } else if (inProgressProjects.length === 0) {
    nextBestAction = {
      title: "Move one recommended project to In Progress",
      reason: `Hands-on proof separates candidates targeting ${target}. Pick one project and start its first deliverable.`,
      targetModule: "projects",
      ctaLabel: "Open Build & Showcase",
    };
  } else if (incompleteGh.length > 2) {
    nextBestAction = {
      title: "Tighten your GitHub Portfolio Checklist",
      reason: `${incompleteGh.length} portfolio polish items remain before sharing your repos with recruiters.`,
      targetModule: "projects",
      ctaLabel: "Review GitHub Checklist",
    };
  } else {
    nextBestAction = {
      title: "Advance your next Career Roadmap milestone",
      reason:
        pendingRoadmapTasks[0]?.task ??
        `Keep momentum on your ${target} milestones and log applications.`,
      targetModule: "roadmap",
      ctaLabel: "Open Roadmap",
    };
  }

  const items: Array<{
    id: string;
    dayOrBlock: string;
    task: string;
    linkedModule: SectionId;
    completed: boolean;
  }> = [
    {
      id: "wp-1",
      dayOrBlock: "Mon – Tue · Skill Focus",
      task:
        missingSkills[0]
          ? `Study ${missingSkills[0].name} (${missingSkills[0].priority} priority) and complete 1 practice challenge.`
          : `Complete a focused coding or design challenge in Learn & Upskill.`,
      linkedModule: "skill-gap",
      completed: false,
    },
    {
      id: "wp-2",
      dayOrBlock: "Wed · Roadmap Execution",
      task: pendingRoadmapTasks[0]
        ? `Complete roadmap task: "${pendingRoadmapTasks[0].task}"`
        : `Generate or review your next short-term milestone for ${target}.`,
      linkedModule: "roadmap",
      completed: false,
    },
    {
      id: "wp-3",
      dayOrBlock: "Thu – Fri · Portfolio Proof",
      task: inProgressProjects[0]
        ? `Ship one deliverable for "${inProgressProjects[0].title}" and check off 1 GitHub Checklist item.`
        : `Start a beginner or intermediate project in Build & Showcase aligned with ${target}.`,
      linkedModule: "projects",
      completed: false,
    },
    {
      id: "wp-4",
      dayOrBlock: "Sat · Identity & Interview Prep",
      task:
        activeInterviewApps.length > 0
          ? `Run 2 mock interview answers tailored to ${activeInterviewApps[0].company}.`
          : `Update your resume draft and practice 1 mock interview question.`,
      linkedModule: "identity",
      completed: false,
    },
    {
      id: "wp-5",
      dayOrBlock: "Sun · Applications & Deadlines",
      task:
        savedApps.length > 0
          ? `Move "${savedApps[0].roleTitle} at ${savedApps[0].company}" from Saved to Applied.`
          : `Review 1 hackathon/internship deadline and log a target role in Internships & Jobs.`,
      linkedModule: savedApps.length > 0 ? "jobs" : "opportunities",
      completed: false,
    },
  ];

  return {
    nextBestAction,
    items,
    generatedAt: new Date().toISOString(),
    mode: "demo",
  };
}

export function mergeWeeklyPlanPreservingProgress(
  prevPlan: WeeklyActionPlan | null,
  freshPlan: WeeklyActionPlan
): WeeklyActionPlan {
  if (!prevPlan) return freshPlan;
  const completedPrev = prevPlan.items.filter((item) => item.completed);
  if (completedPrev.length === 0) return freshPlan;

  const normalizeTask = (text: string) =>
    text.trim().replace(/\s+/g, " ").toLowerCase();

  const completedTaskSet = new Set(
    completedPrev.map((item) => normalizeTask(item.task))
  );

  const mergedItems = freshPlan.items.map((item) => {
    const key = normalizeTask(item.task);
    return completedTaskSet.has(key) ? { ...item, completed: true } : item;
  });

  const presentTaskSet = new Set(
    mergedItems.map((item) => normalizeTask(item.task))
  );
  const usedIds = new Set(mergedItems.map((item) => item.id));

  const preservedExtras = completedPrev
    .filter((prevItem) => !presentTaskSet.has(normalizeTask(prevItem.task)))
    .map((prevItem, idx) => {
      let id = prevItem.id;
      if (usedIds.has(id)) {
        id = `${prevItem.id}-preserved-${idx}`;
      }
      usedIds.add(id);
      return { ...prevItem, id, completed: true };
    });

  return {
    ...freshPlan,
    items: [...mergedItems, ...preservedExtras],
  };
}

export function generateDemoAgentReply(
  state: PathoraState,
  message: string,
  contextSummary: string
): string {
  const profile = state.profile!;
  const q = message.toLowerCase();
  const target = profile.targetCareer || profile.careerGoal;
  const skillsList =
    profile.skills.slice(0, 6).join(", ") || "no skills added yet";
  const readiness = calculateSkillReadiness(
    state.skillGapReport,
    target,
    state.syncMeta?.staleModules?.skillGap
  );
  const missingNames =
    readiness.hasData && !readiness.isOutdated
      ? state.skillGapReport?.missingSkills.slice(0, 3).map((m) => m.name).join(", ") ||
        "none remaining"
      : "skill gap reassessment pending for current target";
  const activeProjects = state.projects
    .filter((p) => p.status !== "Suggested")
    .map((p) => `${p.title} (${p.status})`);
  const appsCount = state.jobApplications.length;
  const completedTasks = state.roadmap.reduce(
    (acc, m) => acc + m.tasks.filter((t) => t.completed).length,
    0
  );
  const totalTasks = state.roadmap.reduce((acc, m) => acc + m.tasks.length, 0);

  if (q.includes("week") || q.includes("focus") || q.includes("next") || q.includes("plan")) {
    return `[Demo Mode — Connected Profile Guidance]\n\nBased on your current workspace for ${target} (${profile.educationYear} ${profile.branch}):\n\n• Skills (${profile.skills.length}): ${skillsList}${readiness.hasData && !readiness.isOutdated ? ` · Readiness: ${readiness.percent}%` : ""}; gaps: ${missingNames}.\n• Roadmap Progress: ${completedTasks}/${totalTasks} tasks complete.\n• Active Projects: ${activeProjects.join(", ") || "None started yet — pick one in Build & Showcase"}.\n• Applications Tracked: ${appsCount}.\n\nRecommended 7-day priority: ${readiness.isOutdated || !readiness.hasData ? "Run Reassess Career / Skill Gap Analysis for " + target + ", then " : "Focus first on closing one gap in Learn & Upskill, "}push one deliverable on your active project, and review your Weekly Action Plan card on this page.`;
  }

  if (
    q.includes("interview") ||
    q.includes("explain") ||
    q.includes("resume") ||
    q.includes("project")
  ) {
    return `[Demo Mode — Connected Profile Guidance]\n\nFor ${target} interviews, frame your ${activeProjects[0] || "portfolio"} work using 3 crisp steps:\n\n1. Problem: What friction did users or teams face?\n2. Technical/Design Decision: Why did you use ${skillsList} and what trade-off did you make?\n3. Verification: What tests, user checks, or metrics prove it works?\n\nTip: Practice your exact answer in Professional Identity -> Mock Interview Practice for structured feedback.`;
  }

  if (q.includes("application") || q.includes("job") || q.includes("intern")) {
    return `[Demo Mode — Connected Profile Guidance]\n\nYou currently have ${appsCount} application(s) logged in Internships & Jobs. Before applying widely for ${target}, check two readiness levers:\n\n1. Ensure your GitHub Portfolio Checklist has pinned repos and live demos (${state.githubChecklist.filter((g) => g.completed).length}/${state.githubChecklist.length} checked).\n2. Compare your current skills (${skillsList}) against the role archetypes in Internships & Jobs so your resume highlights matching skills first.`;
  }

  return `[Demo Mode — Connected Profile Guidance]\n\nAs a ${profile.educationYear} ${profile.branch} student targeting ${target} (Goal: ${profile.careerGoal}), here is your live workspace snapshot:\n\n${contextSummary}\n\nYour strongest next move is to use your Weekly Action Plan on this page—every task links directly to your pending roadmap milestones, missing skills, active projects, and application tracker.`;
}

export function createEvaluatorDemoState(): PathoraState {
  const now = new Date().toISOString();
  const targetCareer = "Full-Stack Software Engineer";

  const profile: StudentProfile = {
    name: "Aarav Mehta",
    educationYear: "3rd Year",
    branch: "Computer Science & Engineering",
    skills: [
      "TypeScript",
      "React",
      "Python",
      "SQL",
      "HTML & CSS",
      "Git & GitHub",
    ],
    interests: [
      "Web Development",
      "Applied AI & ML",
      "Developer Tools",
      "Open Source",
    ],
    careerGoal:
      "Land a Full-Stack Software Engineer internship and ship two deployed production web apps.",
    targetCareer,
    onboardedAt: now,
  };

  const discoveryAssessment = scoreDiscoveryAssessment(
    {
      "iq-1": "a",
      "iq-2": "a",
      "iq-3": "a",
      "iq-4": "a",
    },
    {
      "aq-1": "a",
      "aq-2": "b",
      "aq-3": "b",
      "aq-4": "b",
    },
    profile
  );

  const careerRecommendations = generateDemoCareerRecommendations(profile);
  const skillGapReport = generateDemoSkillGap(profile, targetCareer);
  const learningPlan = generateDemoLearningPlan(
    profile,
    targetCareer,
    skillGapReport.missingSkills.map((m) => m.name)
  );

  const rawRoadmap = generateDemoRoadmap(profile, targetCareer);
  const roadmap = rawRoadmap.map((milestone, mIdx) => {
    if (mIdx === 0) {
      return {
        ...milestone,
        tasks: milestone.tasks.map((t) => ({ ...t, completed: true })),
      };
    }
    if (mIdx === 1) {
      return {
        ...milestone,
        tasks: milestone.tasks.map((t, tIdx) => ({
          ...t,
          completed: tIdx === 0,
        })),
      };
    }
    return milestone;
  });

  const rawProjects = generateDemoProjects(profile, targetCareer);
  const projects: PortfolioProject[] = rawProjects.map((proj, idx) => {
    if (idx === 0) {
      return {
        ...proj,
        status: "Completed",
        notes:
          "SAMPLE DEMO PROJECT — Deployed prototype with README walkthrough & smoke tests.",
      };
    }
    if (idx === 1) {
      return {
        ...proj,
        status: "In Progress",
        notes:
          "SAMPLE DEMO PROJECT — Implementing backend validation & unit tests.",
      };
    }
    return proj;
  });

  const githubChecklist = DEFAULT_GITHUB_CHECKLIST.map((item, idx) => ({
    ...item,
    completed: idx < 3,
  }));

  const identityDraft = generateDemoIdentity(profile, projects, "Concise");
  const resumeData = {
    fullName: "Aarav Mehta (Sample Demo Profile)",
    email: "aarav.mehta.demo@example.edu",
    location: "Bengaluru, India",
    links: "github.com/aarav-demo · linkedin.com/in/aarav-demo",
    summary: identityDraft.elevatorPitch,
    educationLine: `${profile.branch} — ${profile.educationYear}`,
    coursework: profile.interests.join(", "),
    experienceNotes:
      "Web Lead, Campus Builders Club (Sample) — mentored 18 peers on Git workflows and TypeScript fundamentals.",
  };

  const interviewQuestion = getSampleInterviewQuestions(targetCareer)[1];
  const sampleAnswer =
    "On my deployed campus tracker project, I chose TypeScript with a relational SQL schema instead of schemaless JSON so API payloads stay validated end-to-end. Next, I am adding automated integration tests around auth edge cases.";
  const interviewFeedbackHistory = [
    generateDemoInterviewFeedback(
      profile,
      interviewQuestion.question,
      sampleAnswer
    ),
  ];

  const completedDailyKeys = learningPlan.dailyPlan
    .slice(0, 2)
    .map((d) => d.day);
  const completedChallengeIds = learningPlan.challenges[0]
    ? [learningPlan.challenges[0].id]
    : [];

  const skillsHash = [...profile.skills]
    .map((s) => s.trim().toLowerCase())
    .sort()
    .join("|");
  const interestsHash = [...profile.interests]
    .map((i) => i.trim().toLowerCase())
    .sort()
    .join("|");
  const profileSig = [
    profile.educationYear,
    profile.branch.trim().toLowerCase(),
    profile.careerGoal.trim().toLowerCase(),
    skillsHash,
    interestsHash,
    discoveryAssessment.completedAt,
  ].join("::");

  const draftState: PathoraState = {
    profile,
    discoveryAssessment,
    careerRecommendations,
    skillGapReport,
    learningPlan,
    completedChallengeIds,
    completedDailyKeys,
    roadmap,
    cadenceGoals: [
      {
        id: "cg-w1",
        label: "Complete 2 focused learning blocks and 1 practice challenge",
        cadence: "Weekly",
        completed: true,
      },
      {
        id: "cg-m1",
        label: "Ship 1 measurable portfolio deliverable and update GitHub README",
        cadence: "Monthly",
        completed: false,
      },
    ],
    projects,
    githubChecklist,
    bookmarkedOpportunityIds: ["opp-1", "opp-3"],
    identityDraft,
    resumeData,
    interviewFeedbackHistory,
    jobApplications: [
      {
        id: "demo-app-1",
        company: "Northstar Cloud Systems (Sample)",
        roleTitle: "Software Engineering Intern",
        status: "Applied",
        sourceNote: "Sample Demo Entry",
        deadlineOrDate: "Jan 15, 2027",
        notes: "Sample application entry — attached portfolio & README link.",
        updatedAt: now,
      },
      {
        id: "demo-app-2",
        company: "Meridian Labs (Sample)",
        roleTitle: "Full-Stack Product Intern",
        status: "Saved",
        sourceNote: "Sample Demo Entry",
        deadlineOrDate: "Jan 25, 2027",
        notes: "Sample application entry — finish REST API tests before applying.",
        updatedAt: now,
      },
    ],
    weeklyActionPlan: null,
    agentMessages: [],
    preferDemoMode: true,
    isDemoProfile: true,
    syncMeta: {
      recommendationsTarget: targetCareer,
      recommendationsProfileHash: profileSig,
      skillGapTarget: skillGapReport.targetCareer,
      skillGapSkillsHash: skillsHash,
      learningPlanTarget: learningPlan.targetCareer,
      learningPlanSkillsHash: skillsHash,
      roadmapTarget: targetCareer,
      projectsTarget: targetCareer,
      identityTarget: targetCareer,
      weeklyPlanSignature: `${targetCareer}::${skillsHash}`,
      staleModules: {},
      lastSyncedAt: now,
    },
  };

  const weeklyPlan = generateDemoWeeklyPlan(draftState);
  if (weeklyPlan.items.length > 0) {
    weeklyPlan.items[0] = { ...weeklyPlan.items[0], completed: true };
  }
  draftState.weeklyActionPlan = weeklyPlan;

  const samplePrompt =
    "What should I focus on this week based on my roadmap and applications?";
  draftState.agentMessages = [
    {
      id: "demo-msg-u1",
      role: "user",
      content: samplePrompt,
      timestamp: now,
    },
    {
      id: "demo-msg-a1",
      role: "assistant",
      content: generateDemoAgentReply(
        draftState,
        samplePrompt,
        `Sample Demo Profile: ${profile.name} (${profile.educationYear}, ${profile.branch}) targeting ${targetCareer}`
      ),
      timestamp: now,
      mode: "demo",
    },
  ];

  return draftState;
}

