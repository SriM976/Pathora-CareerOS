# PATHORA — From Confusion to Career Clarity

**PATHORA** is an AI-powered Career Operating System designed to help students discover career paths, identify skill gaps, build learning roadmaps, showcase projects, and prepare for internships and jobs.

## Problem Statement

Students often struggle to connect their interests, current skills, learning activities, and career goals. Career guidance is fragmented across multiple platforms, making it difficult to follow a clear and actionable career path.

## Our Solution

PATHORA brings essential career-development activities into one platform, helping students move from career uncertainty to structured action.

## Core Modules

1. **Discover** — Explore suitable career paths.
2. **Roadmap** — Follow a structured career-development roadmap.
3. **Learn & Upskill** — Identify skill gaps and generate learning plans.
4. **Build & Showcase** — Track projects and practical work.
5. **Opportunities** — Explore relevant career opportunities.
6. **Professional Identity** — Develop a professional profile and resume content.
7. **Internships & Jobs** — Explore internship and job opportunities.
8. **AI Career Agent** — Get career guidance based on profile information and progress.

## Approach and Logic

PATHORA uses a student profile containing skills, interests, goals, and target career information.

The platform uses this information to:
- Recommend relevant career directions.
- Compare existing skills against career requirements.
- Generate learning plans and roadmaps.
- Connect projects and opportunities with career goals.
- Preserve completed tasks and user progress during reassessment.
- Update dependent modules when important profile information changes.

## AI Integration

PATHORA integrates Google's Gemini API through a server-side backend.

Structured responses are validated before being used by the application. When AI services are unavailable or return invalid responses, the application can fall back to clearly identified demo data.

The Gemini API key is configured on the server and is not intended to be exposed in the client bundle.

## Technology Stack

Refer to `package.json` and the source code for the exact dependencies and implementation details.

The application uses a TypeScript-based frontend and a server-side API for AI functionality.

## Running Locally

Requirements:
- Node.js 22.18+ (or 24+ LTS; tested on v22.23.5 — required for native TypeScript execution via `node server.ts`)
- npm
- Gemini API key for live AI functionality

Install dependencies:

```bash
npm install
```

Configure the server environment variable:

```env
GEMINI_API_KEY=your_gemini_api_key
PORT=3000
```

Build the application:

```bash
npm run build
```

Start the production server:

```bash
npm start
```

Without a Gemini API key, the application can operate in demo/fallback mode where supported.

## Security and Privacy

- Gemini API credentials are kept server-side.
- API requests use input validation and request-size limits.
- API rate limiting is implemented.
- Local profile and progress data are stored in browser storage.
- Demo data and AI-generated content are distinguished in the interface.

## Testing

The project includes TypeScript checks, production build verification, synchronization regression tests, and security regression tests.

Run the checks using the scripts available in `package.json`.

## Assumptions and Limitations

- Career recommendations depend on the completeness of the student profile.
- AI-generated responses depend on Gemini service availability.
- Some opportunity and internship listings may be demonstration data rather than live listings.
- Browser-local storage is used for user progress; cross-device synchronization is not provided.
- Demo mode is available to demonstrate the product when live AI services are unavailable.

## Live Demo

https://pathora-careeros.ai.studio

## Repository

https://github.com/SriM976/Pathora-CareerOS

---

**Built for PromptWars × InTheLoop — CareerOS**

#PromptWars #InTheLoop #CareerOS #BuildWithAI
