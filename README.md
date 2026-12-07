# PrepNexa AI

> Conversational AI placement-interview studio for practicing Technical, HR, and Mixed rounds with resume-grounded questions, adaptive follow-ups, rubric-calibrated scoring, 7-day preparation plans, and progress heatmaps.

---

## Overview

**PrepNexa AI** is a full-stack placement preparation platform built to simulate realistic campus-placement and early-career software interviews.

Candidates can upload a text-based PDF resume (or enter setup manually), choose **Practice Mode** (hints allowed) or **Real Mode**, select company style presets (**General**, **Product**, **Service**, **Startup**, **FinTech**), answer via **Web Speech voice** or **keyboard**, and review post-session coaching reports with spoken rewrites, **Retry 3 Weakest** drills, **Share-Safe** PDF exports, and cross-session **Topic Heatmaps**.

---

## Demo & Screenshots

> Add links or screenshots before final submission:
> - **Setup & Resume Analyzer:** `docs/screenshots/setup.png` (placeholder)
> - **Live Conversational Cockpit:** `docs/screenshots/live-session.png` (placeholder)
> - **Executive Report & 7-Day Plan:** `docs/screenshots/report.png` (placeholder)
> - **Progress & Topic Heatmap:** `docs/screenshots/progress-heatmap.png` (placeholder)

---

## Tech Stack

### Frontend
- **React 19** + **Vite 7**
- **Redux Toolkit** & **React Router**
- **Tailwind CSS** (Light & Executive Dark themes)
- **Axios**
- **Firebase Auth** (Google Sign-In ID token verification)
- **Recharts** (Score Trajectory & Topic Breakdown charts)
- **jsPDF** + **jspdf-autotable** (Full & Share-Safe PDF reports)
- **Motion** & **React Icons**
- **Vitest** + **React Testing Library**

### Backend
- **Node.js** + **Express 5**
- **MongoDB** + **Mongoose 9** (`sanitizeFilter: true`, indexed queries)
- **OpenRouter API** (`openai/gpt-4o-mini` / `google/gemini-2.5-flash` via structured JSON gateway)
- **Zod** (Startup env validation, request/param validation, LLM contract validation)
- **Pino** + **pino-http** (Structured logging with token/cookie/answer/resume redaction)
- **Helmet**, **CORS**, **express-rate-limit**, CSRF header guard
- **Firebase Admin SDK** (`verifyIdToken`) + **JWT** HTTP-only cookies
- **Razorpay** (Idempotent verification + raw-body HMAC webhook)
- **Multer** + **pdfjs-dist** (Text-PDF extraction + startup temp cleanup)
- **Vitest** + **Supertest**

---

## Architecture Flow

```text
React + Vite UI (ErrorBoundary + Cold-Start Probe)
   │  REST + Credentials (HTTP-only JWT Cookie + X-Requested-With)
   ▼
Express 5 API (Helmet -> CORS -> Webhook Raw -> JSON 100kb -> Pino -> Rate Limit -> CSRF)
   │
   ├──▶ Routes (Zod body/query/ObjectId validation)
   │      └──▶ Controllers
   │             └──▶ Services (sessionService / questionService / reportService / scoring / resume)
   │                    ├──▶ OpenRouter LLM Gateway (Zod schema repair + timeout/retry)
   │                    ├──▶ Razorpay API (Order + Signature + Payment Fetch + Webhook)
   │                    └──▶ MongoDB Atlas (Mongoose models & indexes)
```

---

## Project Structure

```text
prepnexa-ai-main/
├── .github/
│   └── workflows/
│       └── ci.yml                 # Lint, server tests, client tests, production build
├── client/
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── components/
│       │   ├── interview/         # InterviewOrbPanel, AnswerComposer, EndSessionModal, MicLevelBars
│       │   ├── report/            # RetryWeakestModal, QuestionReviewList, PrepPlanSection
│       │   ├── setup/             # SetupConfigPanel, ResumeSourceCard, setupConstants
│       │   ├── ErrorBoundary.jsx
│       │   ├── Navbar.jsx
│       │   ├── Step1SetUp.jsx
│       │   ├── Step2Interview.jsx
│       │   └── Step3Report.jsx
│       ├── hooks/                 # useSpeechRecognition, useTextToSpeech
│       ├── pages/                 # Home, Auth, InterviewPage, InterviewHistory, InterviewReport, Pricing
│       ├── redux/                 # userSlice, store
│       ├── tests/                 # components.test.jsx (React Testing Library)
│       ├── utils/                 # apiError, firebase, reportPdf, sentry
│       ├── App.jsx
│       └── main.jsx
├── server/
│   ├── config/                    # connectDb, env (Zod), token
│   ├── controllers/               # auth, interview, payment, user
│   ├── lib/                       # errors, logger (Pino), sentry
│   ├── middlewares/               # csrf, isAuth, multer, rateLimit, validate
│   ├── models/                    # interview, payment, resumeProfile, user
│   ├── routes/                    # auth, interview, payment, user
│   ├── schemas/                   # aiContracts (Zod)
│   ├── services/                  # interview, sessionService, questionService, reportService, scoring, resume, openRouter, razorpay
│   ├── tests/                     # aiPipeline, apiSecurity, authSecurity, paymentSecurity, serverHardening
│   └── index.js
├── .env.example
├── .gitignore
└── README.md
```

---

## Local Setup

### 1. Install Dependencies
```bash
cd server && npm install
cd ../client && npm install
```

### 2. Configure Environment Variables
Copy `.env.example` values into `server/.env` and `client/.env` (never commit `.env` files).

### 3. Run Locally
```bash
# Terminal 1 (Backend on http://localhost:5000)
cd server && npm run dev

# Terminal 2 (Frontend on http://localhost:5173)
cd client && npm run dev
```

---

## Deployment Guide (Render + Vercel + MongoDB Atlas)

### 1. MongoDB Atlas
- Create an Atlas cluster and a **least-privilege database user** (`readWrite` on the `prepnexa` database only—not `atlasAdmin`).
- Configure **Network Access (IP Allowlist)** to allow Render's outbound IPs (or `0.0.0.0/0` only if required by Render free tier, paired with a strong password and TLS).

### 2. Backend on Render
- Create a **Web Service** pointing to `server/`:
  - **Build Command:** `npm ci`
  - **Start Command:** `node index.js`
  - **Health Check Path:** `/health`
- Set environment variables:
  - `NODE_ENV=production`
  - `PORT=5000` (or Render's injected `PORT`)
  - `MONGO_URI=<atlas-connection-string>`
  - `JWT_SECRET=<strong-random-secret>`
  - `CLIENT_URL=https://your-app.vercel.app` (comma-separated if multiple origins)
  - `OPENROUTER_API_KEY`, `FIREBASE_PROJECT_ID`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
  - Optional: `SENTRY_DSN`
- Cross-site cookies in production automatically use `secure: true` and `sameSite: "none"` so Vercel (`https://`) can send HTTP-only auth cookies to Render (`https://`).

### 3. Frontend on Vercel
- Import the repo with **Root Directory** set to `client`.
- **Build Command:** `npm run build` | **Output Directory:** `dist`
- Set `VITE_SERVER_URL=https://your-api.onrender.com`, Firebase `VITE_FIREBASE_*` keys, `VITE_RAZORPAY_KEY_ID`, and optional `VITE_SENTRY_DSN`.
- If Render's free tier is sleeping on cold start, the client automatically probes `GET /health` and shows a `"Waking up the server..."` banner after 3 seconds.

---

## Known Limitations

- **Text-Based PDFs Only:** Resume parsing uses `pdfjs-dist` text extraction. Scanned or image-only PDFs are rejected (`UNREADABLE_OR_SCANNED_PDF`) because OCR is not included.
- **Browser Speech Support:** `Web Speech API` (`SpeechRecognition` / `SpeechSynthesis`) is best supported in Chromium desktop browsers; Firefox and some mobile browsers lack `SpeechRecognition` and automatically fall back to keyboard input.
- **Coaching Signal Only:** Scores, spoken rewrites, transcript-only communication signals (WPM, filler count, pauses), and 7-day prep plans are AI-assisted practice signals and do not constitute automated hiring or placement judgments.
- **Test-Mode Payments:** Razorpay integration runs in test mode for demonstration; no real money is charged.

---

## Verification Commands

```bash
cd server && npm test
cd client && npm run lint
cd client && npm test -- --run
cd client && npm run build
```
