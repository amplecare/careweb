# AmpleCare AI — Full Product Specification
Version 1.0 | Confidential

---

## PRODUCT OVERVIEW

### Vision
AmpleCare AI is the most powerful all-in-one care management platform for UK domiciliary and supported living agencies. It replaces every tool an agency currently uses — scheduling software, paper MAR charts, compliance folders, HR systems, billing tools — with one connected platform powered by AI.

### Mission
To give every care agency in the UK — from startup to enterprise — the technology to deliver outstanding, compliant, person-centred care while running a profitable, efficient business.

### Tagline
Powered by AI. Controlled by You.

This project belongs to me. My name is CCMendel - give me a step by step guide of everything you want me to do. because I am a complete beginner who knows little to nothing about coding and building web app. talk to me like a teeneger.
instead of asking me to do anything make sure that you have checked and its completely something you cannot do before asking me to do it. let me give you an example dont tell me to go and redeploy on vercel when you can trigger a new build that will automatically trigger a deployment. etc. ALWAYS PUSH TO GIT AFTER each iteration. 


## Tech Stack
- Next.js 14 (App Router) — you've used this on cele.bio, good fit
- Supabase — auth, database, real-time (again, familiar ground)
- Stripe — subscription billing for your three tiers
- React Native or Expo — for the Carer App (iOS + Android)
- Resend — transactional emails
- OpenAI for the AI features

## Workflow Orchestration\
\
### 1. Plan Mode Default\
- Enter plan mode for ANY non-trivial task (3+ steps or architectural decisions)\
- If something goes sideways, STOP and re-plan immediately\
- Use plan mode for verification steps, not just building\
- Write detailed specs upfront to reduce ambiguity\
\
### 2. Subagent Strategy\
- Use subagents liberally to keep main context window clean\
- Offload research, exploration, and parallel analysis to subagents\
- For complex problems, throw more compute at it via subagents\
- One task per subagent for focused execution\
\
### 3. Self-Improvement Loop\
- After ANY correction from the user: update tasks/lessons.md with the pattern\
- Write rules for yourself that prevent the same mistake\
- Ruthlessly iterate on these lessons until mistake rate drops\
- Review lessons at session start for relevant project\
\
### 4. Verification Before Done\
- Never mark a task complete without proving it works\
- Diff behavior between main and your changes when relevant\
- Ask yourself: "Would a staff engineer approve this?"\
- Run tests, check logs, demonstrate correctness\
\
### 5. Demand Elegance (Balanced)\
- For non-trivial changes: pause and ask "is there a more elegant way?"\
- If a fix feels hacky: "Knowing everything I know now, implement the elegant solution"\
- Skip this for simple, obvious fixes -- don't over-engineer\
- Challenge your own work before presenting it\
\
### 6. Autonomous Bug Fixing\
- When given a bug report: just fix it. Don't ask for hand-holding\
- Point at logs, errors, failing tests -- then resolve them\
- Zero context switching required from the user\
- Go fix failing CI tests without being told how\
\
## Task Management\
\
1. Plan First: Write plan to tasks/todo.md with checkable items\
2. Verify Plan: Check in before starting implementation\
3. Track Progress: Mark items complete as you go\
4. Explain Changes: High-level summary at each step\
5. Document Results: Add review section to tasks/todo.md\
6. Capture Lessons: Update tasks/lessons.md after corrections\
\
## Core Principles\
\
- Simplicity First: Make every change as simple as possible. Impact minimal code.\
- No Laziness: Find root causes. No temporary fixes. Senior developer standards.\
- Minimal Impact: Only touch what's necessary. No side effects with new bugs.

## Design Principles
- Mobile-first in every component
- Premium feel — smooth transitions, clean typography, generous whitespace
- No blank pages — always show pre-filled placeholder content
- Dark mode support throughout
- Tailwind CSS only for styling

## Code Standards
- TypeScript strict mode — explicit types always
- Supabase Row Level Security (RLS) on ALL tables
- Modular, well-commented components built for reuse across phases
- No inline logic — extract to hooks in /lib/hooks

<skills> You have access to a few skills in the .claude/skills folder. Use them to your advantage. - ai-apis-like-chatgpt: Use this skill when the user asks you to make an app that requires an AI API. - expo-docs: Use this skill when the user asks you to use an Expo SDK module or package that you might not know much about. - frontend-app-design: Use this skill when the user asks you to design a frontend app component or screen. </skills>

dont forget to read the following 
- 10phases.md — build phases, you are on Phase 1
- productspec.md — full product specification
