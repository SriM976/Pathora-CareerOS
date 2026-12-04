import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = "gemini-4-hydrogen";
const AI_REQUEST_TIMEOUT_MS = 35_000;
const AI_RATE_LIMIT_WINDOW_MS = 60_000;
const AI_RATE_LIMIT_MAX_REQUESTS = 30;

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

interface SanitizedProfile {
  name: string;
  educationYear: string;
  branch: string;
  skills: string[];
  interests: string[];
  careerGoal: string;
  targetCareer: string;
}

function cleanText(value: unknown, maxLen = 200): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

function cleanList(value: unknown, maxItems = 25, maxItemLen = 60): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim().slice(0, maxItemLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function sanitizeProfile(raw: unknown): SanitizedProfile | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const name = cleanText(obj.name, 80);
  const educationYear = cleanText(obj.educationYear, 40);
  const branch = cleanText(obj.branch, 100);
  const careerGoal = cleanText(obj.careerGoal, 240);
  const targetCareer = cleanText(obj.targetCareer, 120) || careerGoal;
  const skills = cleanList(obj.skills, 30, 50);
  const interests = cleanList(obj.interests, 20, 50);

  if (!name || !branch || !careerGoal) return null;
  return {
    name,
    educationYear: educationYear || "Undergraduate",
    branch,
    skills,
    interests,
    careerGoal,
    targetCareer,
  };
}

class InvalidAiOutputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidAiOutputError";
  }
}

class AiTimeoutError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AiTimeoutError";
  }
}

async function generateWithTimeout<T>(
  runner: (signal: AbortSignal) => Promise<T>,
  timeoutMs = AI_REQUEST_TIMEOUT_MS
): Promise<T> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new AiTimeoutError("Live Gemini AI request timed out."));
    }, timeoutMs);
  });

  try {
    return await Promise.race([runner(controller.signal), timeoutPromise]);
  } catch (err) {
    if (
      controller.signal.aborted &&
      !(err instanceof AiTimeoutError)
    ) {
      throw new AiTimeoutError("Live Gemini AI request timed out.");
    }
    throw err;
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

function parseStructuredResponse(rawText: string | undefined): Record<string, unknown> {
  const trimmed = (rawText ?? "").trim();
  if (!trimmed) {
    throw new InvalidAiOutputError("Live AI returned an empty structured response.");
  }
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  let parsed: unknown;
  try {
    parsed = JSON.parse(unfenced);
  } catch {
    throw new InvalidAiOutputError("Live AI returned malformed JSON output.");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new InvalidAiOutputError("Live AI response was not a JSON object.");
  }
  return parsed as Record<string, unknown>;
}

function reqObject(value: unknown, fieldName: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new InvalidAiOutputError(`Missing or invalid object for "${fieldName}".`);
  }
  return value as Record<string, unknown>;
}

function reqString(value: unknown, fieldName: string, maxLen = 1200): string {
  if (typeof value !== "string") {
    throw new InvalidAiOutputError(`Missing or invalid string for "${fieldName}".`);
  }
  const clean = value.trim().slice(0, maxLen);
  if (!clean) {
    throw new InvalidAiOutputError(`Empty string for required field "${fieldName}".`);
  }
  return clean;
}

function reqStringArray(
  value: unknown,
  fieldName: string,
  { minItems = 1, maxItems = 30, maxItemLen = 200 } = {}
): string[] {
  if (!Array.isArray(value)) {
    throw new InvalidAiOutputError(`Missing or invalid array for "${fieldName}".`);
  }
  const cleaned = value
    .map((item) => {
      if (typeof item !== "string") {
        throw new InvalidAiOutputError(`Invalid non-string item inside "${fieldName}".`);
      }
      return item.trim().slice(0, maxItemLen);
    })
    .filter(Boolean)
    .slice(0, maxItems);

  if (cleaned.length < minItems) {
    throw new InvalidAiOutputError(
      `Expected at least ${minItems} item(s) in "${fieldName}".`
    );
  }
  return cleaned;
}

const ALLOWED_WEEKLY_SECTIONS = new Set([
  "discovery",
  "roadmap",
  "skill-gap",
  "projects",
  "opportunities",
  "identity",
  "jobs",
]);

function normalizeSectionId(value: string): string {
  const clean = value.trim().toLowerCase();
  return ALLOWED_WEEKLY_SECTIONS.has(clean) ? clean : "roadmap";
}

function handleAiError(res: express.Response, err: unknown) {
  if (err instanceof InvalidAiOutputError) {
    res.status(502).json({
      error: err.message,
      code: "AI_INVALID_SCHEMA",
    });
    return;
  }

  if (err instanceof AiTimeoutError) {
    res.status(504).json({
      error:
        "Live Gemini AI request timed out. Retry in a moment or click Use Demo Mode.",
      code: "AI_TIMEOUT",
    });
    return;
  }

  const rawMessage =
    err instanceof Error ? err.message : "Failed to generate AI response.";
  const lowerMessage = rawMessage.toLowerCase();
  const isTimeoutError =
    lowerMessage.includes("timeout") ||
    lowerMessage.includes("timed out") ||
    lowerMessage.includes("aborted");
  const isAuthError =
    rawMessage.includes("API_KEY_INVALID") ||
    rawMessage.includes("PERMISSION_DENIED") ||
    rawMessage.includes("403") ||
    rawMessage.includes("401");
  const isQuotaError =
    rawMessage.includes("RESOURCE_EXHAUSTED") || rawMessage.includes("429");
  const isBusyError =
    rawMessage.includes("UNAVAILABLE") ||
    rawMessage.includes("503") ||
    lowerMessage.includes("high demand");

  const status = isTimeoutError
    ? 504
    : isAuthError
      ? 403
      : isQuotaError
        ? 429
        : isBusyError
          ? 503
          : 502;

  if (status === 502) {
    const safeName = err instanceof Error ? err.name : "UnknownError";
    console.error(`[PATHORA AI] Upstream AI request failed (${safeName}).`);
  }

  res.status(status).json({
    error: isTimeoutError
      ? "Live Gemini AI request timed out. Retry in a moment or click Use Demo Mode."
      : isAuthError
        ? "Gemini API key is invalid or unauthorized. Check Settings > Secrets or switch to Demo Mode."
        : isQuotaError
          ? "Gemini API rate limit reached. Try again shortly or use Demo Mode."
          : isBusyError
            ? "Live Gemini AI is experiencing temporary high demand. Retry in a moment or click Use Demo Mode."
            : "Unable to complete live Gemini AI request right now. Retry in a moment or click Use Demo Mode.",
    code: isTimeoutError
      ? "AI_TIMEOUT"
      : isAuthError
        ? "AI_AUTH_ERROR"
        : isQuotaError
          ? "AI_QUOTA_ERROR"
          : isBusyError
            ? "AI_BUSY"
            : "AI_ERROR",
  });
}

function createAiRateLimiter() {
  const buckets = new Map<string, { count: number; resetAt: number }>();

  return (
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    const now = Date.now();
    if (buckets.size > 500) {
      for (const [key, entry] of buckets.entries()) {
        if (entry.resetAt <= now) {
          buckets.delete(key);
        }
      }
    }

    const clientIp = req.ip || req.socket.remoteAddress || "unknown";
    const existing = buckets.get(clientIp);
    if (!existing || existing.resetAt <= now) {
      buckets.set(clientIp, {
        count: 1,
        resetAt: now + AI_RATE_LIMIT_WINDOW_MS,
      });
      next();
      return;
    }

    if (existing.count >= AI_RATE_LIMIT_MAX_REQUESTS) {
      const retryAfterSec = Math.max(
        1,
        Math.ceil((existing.resetAt - now) / 1000)
      );
      res.setHeader("Retry-After", String(retryAfterSec));
      res.status(429).json({
        error:
          "Too many AI requests from this client. Wait a moment or click Use Demo Mode.",
        code: "RATE_LIMITED",
      });
      return;
    }

    existing.count += 1;
    next();
  };
}

async function startServer() {
  const app = express();
  const isProduction = process.env.NODE_ENV === "production";
  const PRODUCTION_CSP = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob:",
    "connect-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");

  app.disable("x-powered-by");
  // Trust the single immediate reverse proxy hop (e.g. Cloud Run ingress) so req.ip
  // and req.secure honor proxy headers without allowing client X-Forwarded-For spoofing.
  app.set("trust proxy", 1);

  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");

    if (isProduction) {
      res.setHeader("Content-Security-Policy", PRODUCTION_CSP);
      // Emit HSTS only when HTTPS is guaranteed (direct TLS or verified X-Forwarded-Proto: https)
      if (req.secure) {
        res.setHeader(
          "Strict-Transport-Security",
          "max-age=31536000; includeSubDomains"
        );
      }
    }
    next();
  });

  app.use(express.json({ limit: "256kb" }));
  app.use("/api/ai", createAiRateLimiter());

  app.get("/api/health", (_req, res) => {
    const ai = getAiClient();
    res.json({
      ok: true,
      aiAvailable: Boolean(ai),
      aiConfigured: Boolean(ai),
      aiStatus: ai ? "configured_unverified" : "unconfigured",
      demoFallbackAvailable: true,
    });
  });

  app.post("/api/ai/discover-careers", async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: "Live Gemini AI is not configured in this environment. Switch to Demo Mode for sample recommendations.",
        code: "AI_UNAVAILABLE",
      });
      return;
    }

    const profile = sanitizeProfile(req.body?.profile);
    const assessmentSummary = cleanText(req.body?.assessmentSummary, 1800);
    if (!profile) {
      res.status(400).json({ error: "Valid student profile is required." });
      return;
    }

    try {
      const prompt = `Analyze this college student profile and assessment results to recommend exactly 3 realistic, well-matched career paths.
Student Name: ${profile.name}
Education Year: ${profile.educationYear}
Branch / Major: ${profile.branch}
Current Skills: ${profile.skills.join(", ") || "None listed yet"}
Interests: ${profile.interests.join(", ") || "General"}
Stated Career Goal: ${profile.careerGoal}
${assessmentSummary ? `Interest Quiz & Aptitude Assessment Details:\n${assessmentSummary}` : ""}

Return exactly 3 career paths tailored to BOTH their student profile (skills, interests, branch, goal) AND their quiz/aptitude responses (if provided). Every required field must be populated: title, matchSummary, whyItSuitsYou (explicitly referencing their profile and assessment), dayInLife, requiredSkills (5-7 concise skills), entryRoles (2-3 entry-level titles), and growthOutlook.`;

      const response = await generateWithTimeout((abortSignal) =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            abortSignal,
            systemInstruction:
              "You are PATHORA's career advisor for college students. Be practical, encouraging, specific, and grounded in real early-career roles. Always populate every required schema field.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              careers: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    matchSummary: { type: Type.STRING },
                    whyItSuitsYou: { type: Type.STRING },
                    dayInLife: { type: Type.STRING },
                    requiredSkills: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    entryRoles: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    growthOutlook: { type: Type.STRING },
                  },
                  required: [
                    "title",
                    "matchSummary",
                    "whyItSuitsYou",
                    "dayInLife",
                    "requiredSkills",
                    "entryRoles",
                    "growthOutlook",
                  ],
                },
              },
            },
            required: ["careers"],
          },
        },
        })
      );

      const parsed = parseStructuredResponse(response.text);
      if (!Array.isArray(parsed.careers) || parsed.careers.length === 0) {
        throw new InvalidAiOutputError("Live AI returned no career recommendations.");
      }

      const careers = parsed.careers.slice(0, 3).map((item, idx) => {
        const obj = reqObject(item, `careers[${idx}]`);
        return {
          title: reqString(obj.title, `careers[${idx}].title`, 140),
          matchSummary: reqString(obj.matchSummary, `careers[${idx}].matchSummary`, 500),
          whyItSuitsYou: reqString(obj.whyItSuitsYou, `careers[${idx}].whyItSuitsYou`, 800),
          dayInLife: reqString(obj.dayInLife, `careers[${idx}].dayInLife`, 600),
          requiredSkills: reqStringArray(
            obj.requiredSkills,
            `careers[${idx}].requiredSkills`,
            { minItems: 1, maxItems: 12, maxItemLen: 60 }
          ),
          entryRoles: reqStringArray(
            obj.entryRoles,
            `careers[${idx}].entryRoles`,
            { minItems: 1, maxItems: 8, maxItemLen: 80 }
          ),
          growthOutlook: reqString(obj.growthOutlook, `careers[${idx}].growthOutlook`, 400),
        };
      });

      res.json({ careers });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post("/api/ai/skill-gap", async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: "Live Gemini AI is not configured in this environment.",
        code: "AI_UNAVAILABLE",
      });
      return;
    }

    const profile = sanitizeProfile(req.body?.profile);
    const targetCareer = cleanText(req.body?.targetCareer, 120) || profile?.targetCareer;
    if (!profile || !targetCareer) {
      res.status(400).json({ error: "Profile and target career are required." });
      return;
    }

    try {
      const prompt = `Compare this student's current skills against what is expected for an entry-level/intern candidate targeting "${targetCareer}".
Student Branch: ${profile.branch} (${profile.educationYear})
Current Skills: ${profile.skills.join(", ") || "None yet"}
Interests: ${profile.interests.join(", ")}

Return ALL four required top-level fields in your JSON response:
1. targetCareer: "${targetCareer}"
2. existingSkills: array of skills the student already has that transfer to ${targetCareer} (return [] only if none transfer).
3. missingSkills: array of 5-7 concrete missing skills, each with name, priority ("High", "Medium", or "Low"), category, and reason why it matters.
4. priorityAreas: array of 3 practical focus areas to study next, each with title and action.`;

      const response = await generateWithTimeout((abortSignal) =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            abortSignal,
            systemInstruction:
              "You are a technical & career curriculum designer. Keep skill names concise (1-4 words) and actionable for a college student. Always include every required JSON field: targetCareer, existingSkills, missingSkills, and priorityAreas.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              targetCareer: { type: Type.STRING },
              existingSkills: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              missingSkills: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    priority: { type: Type.STRING },
                    category: { type: Type.STRING },
                    reason: { type: Type.STRING },
                  },
                  required: ["name", "priority", "category", "reason"],
                },
              },
              priorityAreas: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    action: { type: Type.STRING },
                  },
                  required: ["title", "action"],
                },
              },
            },
            required: [
              "targetCareer",
              "existingSkills",
              "missingSkills",
              "priorityAreas",
            ],
          },
        },
        })
      );

      const parsed = parseStructuredResponse(response.text);
      const validatedTargetCareer = reqString(
        parsed.targetCareer,
        "targetCareer",
        140
      );
      const existingSkills = reqStringArray(
        parsed.existingSkills,
        "existingSkills",
        { minItems: 0, maxItems: 30, maxItemLen: 60 }
      );

      if (!Array.isArray(parsed.missingSkills)) {
        throw new InvalidAiOutputError(
          'Missing required array "missingSkills" in skill gap response.'
        );
      }
      const missingSkills = parsed.missingSkills.map((item, idx) => {
        const obj = reqObject(item, `missingSkills[${idx}]`);
        const rawPriority = reqString(
          obj.priority,
          `missingSkills[${idx}].priority`,
          20
        ).toLowerCase();
        const priority: "High" | "Medium" | "Low" =
          rawPriority === "high"
            ? "High"
            : rawPriority === "low"
              ? "Low"
              : "Medium";
        return {
          name: reqString(obj.name, `missingSkills[${idx}].name`, 80),
          priority,
          category: reqString(obj.category, `missingSkills[${idx}].category`, 60),
          reason: reqString(obj.reason, `missingSkills[${idx}].reason`, 400),
        };
      });

      if (existingSkills.length === 0 && missingSkills.length === 0) {
        throw new InvalidAiOutputError(
          "Skill gap response returned neither existingSkills nor missingSkills."
        );
      }

      if (!Array.isArray(parsed.priorityAreas) || parsed.priorityAreas.length === 0) {
        throw new InvalidAiOutputError(
          'Missing or empty required array "priorityAreas" in skill gap response.'
        );
      }
      const priorityAreas = parsed.priorityAreas.map((item, idx) => {
        const obj = reqObject(item, `priorityAreas[${idx}]`);
        return {
          title: reqString(obj.title, `priorityAreas[${idx}].title`, 140),
          action: reqString(obj.action, `priorityAreas[${idx}].action`, 400),
        };
      });

      res.json({
        report: {
          targetCareer: validatedTargetCareer,
          existingSkills,
          missingSkills,
          priorityAreas,
        },
      });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post("/api/ai/learn-plan", async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: "Live Gemini AI is not configured in this environment.",
        code: "AI_UNAVAILABLE",
      });
      return;
    }

    const profile = sanitizeProfile(req.body?.profile);
    const targetCareer = cleanText(req.body?.targetCareer, 120) || profile?.targetCareer;
    const missingSkills = cleanList(req.body?.missingSkills, 10, 50);
    if (!profile || !targetCareer) {
      res.status(400).json({ error: "Profile and target career are required." });
      return;
    }

    try {
      const prompt = `Create a personalized 5-day daily learning plan, 4 credible learning resources, and 3 coding/practical challenges for a ${profile.educationYear} ${profile.branch} student targeting "${targetCareer}".
Current Skills: ${profile.skills.join(", ") || "Foundational"}
Missing Skills to Prioritize: ${missingSkills.join(", ") || "Core role skills"}

Return realistic, well-known free/open resources (no fake URLs needed, just accurate titles and platforms like MDN, CS50, Kaggle, Figma Learn, freeCodeCamp, MIT OCW) and clear practice challenges. Populate all required fields across dailyPlan, resources, and challenges.`;

      const response = await generateWithTimeout((abortSignal) =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            abortSignal,
            systemInstruction:
              "You are a focused study coach for college students balancing coursework and career prep. Always populate every required schema field.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              dailyPlan: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    day: { type: Type.STRING },
                    focusTopic: { type: Type.STRING },
                    duration: { type: Type.STRING },
                    activity: { type: Type.STRING },
                  },
                  required: ["day", "focusTopic", "duration", "activity"],
                },
              },
              resources: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    provider: { type: Type.STRING },
                    format: { type: Type.STRING },
                    cost: { type: Type.STRING },
                    skillTag: { type: Type.STRING },
                    summary: { type: Type.STRING },
                  },
                  required: [
                    "title",
                    "provider",
                    "format",
                    "cost",
                    "skillTag",
                    "summary",
                  ],
                },
              },
              challenges: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    difficulty: { type: Type.STRING },
                    skillTag: { type: Type.STRING },
                    prompt: { type: Type.STRING },
                    hint: { type: Type.STRING },
                    expectedOutcome: { type: Type.STRING },
                  },
                  required: [
                    "title",
                    "difficulty",
                    "skillTag",
                    "prompt",
                    "hint",
                    "expectedOutcome",
                  ],
                },
              },
            },
            required: ["dailyPlan", "resources", "challenges"],
          },
        },
        })
      );

      const parsed = parseStructuredResponse(response.text);

      if (!Array.isArray(parsed.dailyPlan) || parsed.dailyPlan.length === 0) {
        throw new InvalidAiOutputError('Missing or empty "dailyPlan" array.');
      }
      const dailyPlan = parsed.dailyPlan.map((item, idx) => {
        const obj = reqObject(item, `dailyPlan[${idx}]`);
        return {
          day: reqString(obj.day, `dailyPlan[${idx}].day`, 60),
          focusTopic: reqString(obj.focusTopic, `dailyPlan[${idx}].focusTopic`, 140),
          duration: reqString(obj.duration, `dailyPlan[${idx}].duration`, 60),
          activity: reqString(obj.activity, `dailyPlan[${idx}].activity`, 400),
        };
      });

      if (!Array.isArray(parsed.resources) || parsed.resources.length === 0) {
        throw new InvalidAiOutputError('Missing or empty "resources" array.');
      }
      const resources = parsed.resources.map((item, idx) => {
        const obj = reqObject(item, `resources[${idx}]`);
        return {
          title: reqString(obj.title, `resources[${idx}].title`, 160),
          provider: reqString(obj.provider, `resources[${idx}].provider`, 100),
          format: reqString(obj.format, `resources[${idx}].format`, 80),
          cost: reqString(obj.cost, `resources[${idx}].cost`, 40),
          skillTag: reqString(obj.skillTag, `resources[${idx}].skillTag`, 60),
          summary: reqString(obj.summary, `resources[${idx}].summary`, 400),
        };
      });

      if (!Array.isArray(parsed.challenges) || parsed.challenges.length === 0) {
        throw new InvalidAiOutputError('Missing or empty "challenges" array.');
      }
      const challenges = parsed.challenges.map((item, idx) => {
        const obj = reqObject(item, `challenges[${idx}]`);
        return {
          title: reqString(obj.title, `challenges[${idx}].title`, 160),
          difficulty: reqString(obj.difficulty, `challenges[${idx}].difficulty`, 40),
          skillTag: reqString(obj.skillTag, `challenges[${idx}].skillTag`, 60),
          prompt: reqString(obj.prompt, `challenges[${idx}].prompt`, 600),
          hint: reqString(obj.hint, `challenges[${idx}].hint`, 400),
          expectedOutcome: reqString(
            obj.expectedOutcome,
            `challenges[${idx}].expectedOutcome`,
            400
          ),
        };
      });

      res.json({
        bundle: {
          dailyPlan,
          resources,
          challenges,
        },
      });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post("/api/ai/roadmap", async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: "Live Gemini AI is not configured in this environment.",
        code: "AI_UNAVAILABLE",
      });
      return;
    }

    const profile = sanitizeProfile(req.body?.profile);
    const targetCareer = cleanText(req.body?.targetCareer, 120) || profile?.targetCareer;
    if (!profile || !targetCareer) {
      res.status(400).json({ error: "Profile and target career are required." });
      return;
    }

    try {
      const prompt = `Create a structured 4-milestone learning roadmap (2 Short-Term milestones and 2 Long-Term milestones) for a ${profile.educationYear} ${profile.branch} student aiming for "${targetCareer}".
Current Skills: ${profile.skills.join(", ") || "Beginner"}
Career Goal: ${profile.careerGoal}

Each milestone must include every required field:
- title
- duration (e.g., "Weeks 1-2 · 12 hrs")
- horizon ("Short-Term" or "Long-Term")
- cadenceGoal (a crisp weekly or monthly target)
- summary
- 3 concrete learningTasks
- 2 hands-on practicalExercises`;

      const response = await generateWithTimeout((abortSignal) =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            abortSignal,
            systemInstruction:
              "You are a structured academic & career mentor. Design realistic short-term and long-term milestones that fit alongside college coursework. Always populate every required schema field.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              milestones: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    duration: { type: Type.STRING },
                    horizon: { type: Type.STRING },
                    cadenceGoal: { type: Type.STRING },
                    summary: { type: Type.STRING },
                    learningTasks: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    practicalExercises: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                  },
                  required: [
                    "title",
                    "duration",
                    "horizon",
                    "cadenceGoal",
                    "summary",
                    "learningTasks",
                    "practicalExercises",
                  ],
                },
              },
            },
            required: ["milestones"],
          },
        },
        })
      );

      const parsed = parseStructuredResponse(response.text);
      if (!Array.isArray(parsed.milestones) || parsed.milestones.length === 0) {
        throw new InvalidAiOutputError('Missing or empty "milestones" array.');
      }

      const milestones = parsed.milestones.map((item, idx) => {
        const obj = reqObject(item, `milestones[${idx}]`);
        const rawHorizon = reqString(obj.horizon, `milestones[${idx}].horizon`, 40);
        const horizon =
          rawHorizon.toLowerCase().includes("long") || idx >= 2
            ? "Long-Term"
            : "Short-Term";
        return {
          title: reqString(obj.title, `milestones[${idx}].title`, 160),
          duration: reqString(obj.duration, `milestones[${idx}].duration`, 80),
          horizon,
          cadenceGoal: reqString(
            obj.cadenceGoal,
            `milestones[${idx}].cadenceGoal`,
            200
          ),
          summary: reqString(obj.summary, `milestones[${idx}].summary`, 400),
          learningTasks: reqStringArray(
            obj.learningTasks,
            `milestones[${idx}].learningTasks`,
            { minItems: 1, maxItems: 8, maxItemLen: 240 }
          ),
          practicalExercises: reqStringArray(
            obj.practicalExercises,
            `milestones[${idx}].practicalExercises`,
            { minItems: 1, maxItems: 8, maxItemLen: 240 }
          ),
        };
      });

      res.json({ milestones });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post("/api/ai/projects", async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: "Live Gemini AI is not configured in this environment.",
        code: "AI_UNAVAILABLE",
      });
      return;
    }

    const profile = sanitizeProfile(req.body?.profile);
    const missingSkills = cleanList(req.body?.missingSkills, 15, 50);
    const skillLevel = cleanText(req.body?.skillLevel, 30) || "Intermediate";
    if (!profile) {
      res.status(400).json({ error: "Profile is required." });
      return;
    }

    try {
      const prompt = `Suggest 3 distinctive portfolio projects calibrated to "${skillLevel}" level for a ${profile.educationYear} ${profile.branch} student targeting "${profile.targetCareer}".
Current Skills: ${profile.skills.join(", ") || "Foundational"}
Missing Skills to Practice: ${missingSkills.join(", ") || "Core role competencies"}
Interests: ${profile.interests.join(", ")}

Avoid generic cliché clones. Each project must populate every required field: title, problemStatement, summary, objectives (2-3 learning objectives), difficulty, estimatedTime, targetSkills, and deliverables (3 concrete deliverables).`;

      const response = await generateWithTimeout((abortSignal) =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            abortSignal,
            systemInstruction:
              "You are a senior engineering & portfolio mentor helping college students build standout projects. Always populate every required schema field.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              projects: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    problemStatement: { type: Type.STRING },
                    summary: { type: Type.STRING },
                    objectives: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    difficulty: { type: Type.STRING },
                    estimatedTime: { type: Type.STRING },
                    targetSkills: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    deliverables: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                  },
                  required: [
                    "title",
                    "problemStatement",
                    "summary",
                    "objectives",
                    "difficulty",
                    "estimatedTime",
                    "targetSkills",
                    "deliverables",
                  ],
                },
              },
            },
            required: ["projects"],
          },
        },
        })
      );

      const parsed = parseStructuredResponse(response.text);
      if (!Array.isArray(parsed.projects) || parsed.projects.length === 0) {
        throw new InvalidAiOutputError('Missing or empty "projects" array.');
      }

      const projects = parsed.projects.map((item, idx) => {
        const obj = reqObject(item, `projects[${idx}]`);
        return {
          title: reqString(obj.title, `projects[${idx}].title`, 160),
          problemStatement: reqString(
            obj.problemStatement,
            `projects[${idx}].problemStatement`,
            400
          ),
          summary: reqString(obj.summary, `projects[${idx}].summary`, 500),
          objectives: reqStringArray(
            obj.objectives,
            `projects[${idx}].objectives`,
            { minItems: 1, maxItems: 6, maxItemLen: 220 }
          ),
          difficulty: reqString(obj.difficulty, `projects[${idx}].difficulty`, 40),
          estimatedTime: reqString(
            obj.estimatedTime,
            `projects[${idx}].estimatedTime`,
            60
          ),
          targetSkills: reqStringArray(
            obj.targetSkills,
            `projects[${idx}].targetSkills`,
            { minItems: 1, maxItems: 10, maxItemLen: 60 }
          ),
          deliverables: reqStringArray(
            obj.deliverables,
            `projects[${idx}].deliverables`,
            { minItems: 1, maxItems: 8, maxItemLen: 220 }
          ),
        };
      });

      res.json({ projects });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post("/api/ai/identity", async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: "Live Gemini AI is not configured in this environment.",
        code: "AI_UNAVAILABLE",
      });
      return;
    }

    const profile = sanitizeProfile(req.body?.profile);
    const tone = cleanText(req.body?.tone, 40) || "Concise";
    const projects = Array.isArray(req.body?.projects) ? req.body.projects.slice(0, 4) : [];

    if (!profile) {
      res.status(400).json({ error: "Profile is required." });
      return;
    }

    try {
      const projectSummary = projects
        .map((p: unknown) => {
          if (!p || typeof p !== "object") return "";
          const rec = p as Record<string, unknown>;
          return `- ${cleanText(rec.title, 100)}: ${cleanText(rec.summary, 240)} (Skills: ${cleanList(rec.targetSkills, 8, 40).join(", ")})`;
        })
        .filter(Boolean)
        .join("\n");

      const prompt = `Generate professional career identity copy for this college student in a "${tone}" tone:
Name: ${profile.name}
Education: ${profile.educationYear} student in ${profile.branch}
Target Career: ${profile.targetCareer}
Career Goal: ${profile.careerGoal}
Skills: ${profile.skills.join(", ")}
Interests: ${profile.interests.join(", ")}
Projects:
${projectSummary || "No saved projects yet — craft realistic starter project descriptions aligned with their target career."}

Return ALL four required fields:
1. headline: concise LinkedIn/portfolio headline
2. elevatorPitch: 2-sentence introduction
3. linkedInAbout: crisp 2-paragraph LinkedIn About section
4. projectDescriptions: array of { title, readmeSummary, resumeBullets (3 action-oriented bullets) }`;

      const response = await generateWithTimeout((abortSignal) =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            abortSignal,
            systemInstruction:
              "You are a career coach writing authentic, jargon-free student bios and resume project descriptions without exaggeration. Always populate every required schema field.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: { type: Type.STRING },
              elevatorPitch: { type: Type.STRING },
              linkedInAbout: { type: Type.STRING },
              projectDescriptions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    readmeSummary: { type: Type.STRING },
                    resumeBullets: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                  },
                  required: ["title", "readmeSummary", "resumeBullets"],
                },
              },
            },
            required: [
              "headline",
              "elevatorPitch",
              "linkedInAbout",
              "projectDescriptions",
            ],
          },
        },
        })
      );

      const parsed = parseStructuredResponse(response.text);
      const headline = reqString(parsed.headline, "headline", 240);
      const elevatorPitch = reqString(parsed.elevatorPitch, "elevatorPitch", 600);
      const linkedInAbout = reqString(parsed.linkedInAbout, "linkedInAbout", 1600);

      if (
        !Array.isArray(parsed.projectDescriptions) ||
        parsed.projectDescriptions.length === 0
      ) {
        throw new InvalidAiOutputError(
          'Missing or empty "projectDescriptions" array.'
        );
      }

      const projectDescriptions = parsed.projectDescriptions.map((item, idx) => {
        const obj = reqObject(item, `projectDescriptions[${idx}]`);
        return {
          title: reqString(obj.title, `projectDescriptions[${idx}].title`, 160),
          readmeSummary: reqString(
            obj.readmeSummary,
            `projectDescriptions[${idx}].readmeSummary`,
            500
          ),
          resumeBullets: reqStringArray(
            obj.resumeBullets,
            `projectDescriptions[${idx}].resumeBullets`,
            { minItems: 1, maxItems: 6, maxItemLen: 260 }
          ),
        };
      });

      res.json({
        identity: {
          headline,
          elevatorPitch,
          linkedInAbout,
          projectDescriptions,
        },
      });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post("/api/ai/interview-feedback", async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: "Live Gemini AI is not configured in this environment.",
        code: "AI_UNAVAILABLE",
      });
      return;
    }

    const profile = sanitizeProfile(req.body?.profile);
    const question = cleanText(req.body?.question, 400);
    const answer = cleanText(req.body?.answer, 2000);
    if (!profile || !question || !answer) {
      res.status(400).json({ error: "Profile, question, and answer are required." });
      return;
    }

    try {
      const prompt = `Evaluate this college student's mock interview answer for a "${profile.targetCareer}" role.
Student: ${profile.educationYear} ${profile.branch} (Skills: ${profile.skills.join(", ")})
Interview Question: ${question}
Student's Answer: ${answer}

Return all three required fields: 2 strengths, 2 specific improvements, and a concise upgraded example response (sampleUpgrade).`;

      const response = await generateWithTimeout((abortSignal) =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            abortSignal,
            systemInstruction:
              "You are a supportive early-career technical interviewer giving clear, actionable feedback. Always populate every required schema field.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              strengths: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              improvements: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              sampleUpgrade: { type: Type.STRING },
            },
            required: ["strengths", "improvements", "sampleUpgrade"],
          },
        },
        })
      );

      const parsed = parseStructuredResponse(response.text);
      const strengths = reqStringArray(parsed.strengths, "strengths", {
        minItems: 1,
        maxItems: 6,
        maxItemLen: 300,
      });
      const improvements = reqStringArray(parsed.improvements, "improvements", {
        minItems: 1,
        maxItems: 6,
        maxItemLen: 300,
      });
      const sampleUpgrade = reqString(parsed.sampleUpgrade, "sampleUpgrade", 900);

      res.json({
        feedback: {
          strengths,
          improvements,
          sampleUpgrade,
        },
      });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post("/api/ai/weekly-plan", async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: "Live Gemini AI is not configured in this environment.",
        code: "AI_UNAVAILABLE",
      });
      return;
    }

    const profile = sanitizeProfile(req.body?.profile);
    const contextSummary = cleanText(req.body?.contextSummary, 2500);
    if (!profile) {
      res.status(400).json({ error: "Profile is required." });
      return;
    }

    try {
      const prompt = `Generate a personalized Weekly Action Plan and the single Next Best Action for this student based on their entire saved PATHORA workspace state:
Student: ${profile.name} (${profile.educationYear}, ${profile.branch})
Target Career: ${profile.targetCareer}
Career Goal: ${profile.careerGoal}
Current Skills: ${profile.skills.join(", ") || "None"}
Workspace State Snapshot: ${contextSummary}

Return BOTH nextBestAction (title, reason, targetModule, ctaLabel) AND items (array of dayOrBlock, task, linkedModule).
For linkedModule / targetModule, use ONLY one of: "discovery", "roadmap", "skill-gap", "projects", "opportunities", "identity", "jobs".`;

      const response = await generateWithTimeout((abortSignal) =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            abortSignal,
            systemInstruction:
              "You are PATHORA's Career Operating System planner. Keep weekly actions specific, realistic for a student week, and strictly consistent with their saved state. Always populate every required schema field including nextBestAction and items.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              nextBestAction: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  reason: { type: Type.STRING },
                  targetModule: { type: Type.STRING },
                  ctaLabel: { type: Type.STRING },
                },
                required: ["title", "reason", "targetModule", "ctaLabel"],
              },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    dayOrBlock: { type: Type.STRING },
                    task: { type: Type.STRING },
                    linkedModule: { type: Type.STRING },
                  },
                  required: ["dayOrBlock", "task", "linkedModule"],
                },
              },
            },
            required: ["nextBestAction", "items"],
          },
        },
        })
      );

      const parsed = parseStructuredResponse(response.text);
      const rawNext = reqObject(parsed.nextBestAction, "nextBestAction");
      const nextBestAction = {
        title: reqString(rawNext.title, "nextBestAction.title", 180),
        reason: reqString(rawNext.reason, "nextBestAction.reason", 500),
        targetModule: normalizeSectionId(
          reqString(rawNext.targetModule, "nextBestAction.targetModule", 40)
        ),
        ctaLabel: reqString(rawNext.ctaLabel, "nextBestAction.ctaLabel", 60),
      };

      if (!Array.isArray(parsed.items) || parsed.items.length === 0) {
        throw new InvalidAiOutputError('Missing or empty "items" array.');
      }
      const items = parsed.items.map((item, idx) => {
        const obj = reqObject(item, `items[${idx}]`);
        return {
          dayOrBlock: reqString(obj.dayOrBlock, `items[${idx}].dayOrBlock`, 80),
          task: reqString(obj.task, `items[${idx}].task`, 350),
          linkedModule: normalizeSectionId(
            reqString(obj.linkedModule, `items[${idx}].linkedModule`, 40)
          ),
        };
      });

      res.json({
        plan: {
          nextBestAction,
          items,
        },
      });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post("/api/ai/agent", async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: "Live Gemini AI is not configured in this environment.",
        code: "AI_UNAVAILABLE",
      });
      return;
    }

    const profile = sanitizeProfile(req.body?.profile);
    const message = cleanText(req.body?.message, 1500);
    const contextSummary = cleanText(req.body?.contextSummary, 2500);
    const historyRaw = Array.isArray(req.body?.history) ? req.body.history.slice(-10) : [];

    if (!profile || !message) {
      res.status(400).json({ error: "Profile and message are required." });
      return;
    }

    try {
      const historyLines = historyRaw
        .map((m: unknown) => {
          if (!m || typeof m !== "object") return "";
          const item = m as Record<string, unknown>;
          const role = item.role === "assistant" ? "Advisor" : "Student";
          const content = cleanText(item.content, 600);
          return content ? `${role}: ${content}` : "";
        })
        .filter(Boolean)
        .join("\n");

      const prompt = `Current Authoritative Student Profile:
- Name: ${profile.name}
- Education: ${profile.educationYear}, ${profile.branch}
- Target Career: ${profile.targetCareer}
- Career Goal: ${profile.careerGoal}
- Current Skills: ${profile.skills.join(", ") || "None"}
- Interests: ${profile.interests.join(", ") || "None"}
- Full Workspace Context (Discovery, Learning, Roadmap, Projects, Applications): ${contextSummary || "Just getting started"}

Recent Conversation (for conversational continuity only — if the student's target career, skills, or goals above changed since earlier messages, always follow the Current Authoritative Student Profile and Full Workspace Context above):
${historyLines || "(New conversation)"}

Student Question: ${message}

Give clear, specific, actionable advice grounded in their latest profile and current workspace progress.`;

      const response = await generateWithTimeout((abortSignal) =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            abortSignal,
            systemInstruction:
              "You are PATHORA's AI Career Agent. Give concise, structured, practical advice tailored specifically to the student's latest education year, branch, target career, career goal, skills, projects, applications, and roadmap progress. Always treat the provided Current Authoritative Student Profile and Full Workspace Context as the latest source of truth over older chat turns. Avoid fluff.",
          },
        })
      );

      const reply = reqString(response.text, "reply", 6000);
      res.json({ reply });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.all("/api/*", (_req, res) => {
    res.status(404).json({
      error: "API endpoint not found.",
      code: "NOT_FOUND",
    });
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      const indexFile = path.join(distDir, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Build output not found.");
      }
    });
  }

  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      if (res.headersSent) {
        next(err);
        return;
      }
      if (
        err instanceof SyntaxError &&
        typeof err === "object" &&
        err !== null &&
        "body" in err
      ) {
        res.status(400).json({
          error: "Invalid JSON request body.",
          code: "INVALID_JSON",
        });
        return;
      }
      if (
        typeof err === "object" &&
        err !== null &&
        "type" in err &&
        (err as { type?: unknown }).type === "entity.too.large"
      ) {
        res.status(413).json({
          error: "Request payload exceeds the maximum allowed size.",
          code: "PAYLOAD_TOO_LARGE",
        });
        return;
      }
      console.error("[PATHORA Server] Unhandled request error.");
      res.status(500).json({
        error: "Internal server error.",
        code: "INTERNAL_ERROR",
      });
    }
  );

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`PATHORA server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start PATHORA server:", err);
  process.exit(1);
});
