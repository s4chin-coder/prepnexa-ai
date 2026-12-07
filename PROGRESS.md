# PrepNexa AI — Placement Coach Progress

Use this file as the compact handoff between fresh Google Antigravity sessions. Read only the phase you are starting. At the end of a phase, record the checkbox, verification command result, changed behavior, and any blocker.

- [x] Phase 1 — Contracts, named errors, logging foundation
- [x] Phase 2 — Safe resume intake and reusable validated ResumeProfile
- [x] Phase 3 — Resume-linked session record, route integrity, ownership, and server wiring
- [x] Phase 4 — Gateway, deterministic scoring, grounded runs, and adaptive follow-up
- [x] Phase 5 — Placement setup, resume reuse, and timed voice/text session
- [x] Phase 6 — Placement report, retry drill, and PDF export
- [x] Phase 7 — Tests, configuration, and interview walkthrough

## Product contract

**PrepNexa AI — Your Personal AI Interviewer & Placement Coach. Practice like you're in a real interview. Improve like you have a personal mentor.**

- Exactly three modes: Technical, HR, Mixed.
- Pacing: rapid_15 (5 questions), standard_30 (8, default), full_45 (12), flexible (8, untimed).
- Timed sessions use server-started expiresAt; flexible sessions have no countdown.
- Follow-ups: one per main question, three maximum per session.
- Resume upload persists an owned validated ResumeProfile and returns resumeId. New runs send resumeId or bounded manualSetup only; no browser-posted profile is trusted.
- Browser microphone lifecycle lives in useSpeechRecognition so Step2 remains a concise session presenter.
- Retry Weakest Question writes a separate drill attempt and never deducts a full interview credit.
- Scores are coaching signals, not automated hiring judgments.

## Baseline audit facts

- Client: React/Vite; server: Express/Mongoose/MongoDB; OpenRouter via Axios; PDF extraction through pdfjs-dist.
- Existing Step2 has browser Web Speech recognition and TTS plus per-question timers. It needs server-authoritative session pacing, mute/replay controls, and a safe scratchpad enhancement.
- Existing Step1 has only Technical/HR choices and advertises DOC/DOCX despite server PDF parsing.
- Existing resume analysis returns profile data directly; target behavior stores the validated snapshot once and reuses it by owned resumeId across sessions.
- Existing report has legacy score fields/jsPDF foundation but no rubric, citations, follow-up chain, JD gaps, seven-day plan, or retry drill.
- Existing client lint baseline: 21 errors and 2 warnings. Do not silence lint; repair it in a separate hygiene task after core implementation.
- Preserve current user changes in README, client App/Step2, and Razorpay service unless a phase explicitly authorizes overlap.

## Current handoff

All 7 phases complete: created `server/tests/aiPipeline.test.js` (11 mocked Vitest tests covering contracts, ownership 404, citation grounding, expiry, STAR, `improvedUserAnswer` + `rewriteImprovements`, `too_short` deterministic rewrite, 3-follow-up cap, credit-free retry drill, and capped gateway retry), added root `.env.example`, and updated `README.md` with PDF/voice limitations, coaching-only boundary, and `Interview Walkthrough & Architecture Defense`.
Verified `cd server; npm test` (1 test file, 11 tests passed) and `cd client; npm run build` (`✓ built in 29.17s`, exit code 0). Pre-existing client lint debt (21 errors, 2 warnings noted in baseline) remains separated for a dedicated hygiene pass.
