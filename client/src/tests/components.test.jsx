import React from "react";
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { MemoryRouter } from "react-router-dom";
import axios from "axios";

vi.mock("axios");

vi.mock("../hooks/useSpeechRecognition", () => ({
  useSpeechRecognition: () => ({
    isSupported: false,
    isListening: false,
    interimTranscript: "",
    audioLevel: 0,
    micError: "",
    start: vi.fn(),
    stop: vi.fn(),
    abort: vi.fn(),
  }),
}));

vi.mock("recharts", () => ({
  ResponsiveContainer: ({ children }) => <div data-testid="chart">{children}</div>,
  AreaChart: ({ children }) => <div>{children}</div>,
  BarChart: ({ children }) => <div>{children}</div>,
  Area: () => null,
  Bar: () => null,
  CartesianGrid: () => null,
  Tooltip: () => null,
  XAxis: () => null,
  YAxis: () => null,
}));

import userReducer from "../redux/userSlice";
import Step1SetUp from "../components/Step1SetUp";
import Step3Report from "../components/Step3Report";

function makeStore(userData = { _id: "u1", name: "Test User", credits: 100 }) {
  return configureStore({
    reducer: { user: userReducer },
    preloadedState: { user: { userData } },
  });
}

describe("Client Component Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    axios.get.mockResolvedValue({ data: { resume: null } });
  });

  afterEach(() => {
    cleanup();
  });

  it("Step1SetUp validates manual role/experience and displays user credit balance & cost", async () => {
    const store = makeStore({ _id: "u1", name: "Asha", credits: 100 });
    render(
      <Provider store={store}>
        <Step1SetUp onStart={vi.fn()} />
      </Provider>
    );

    expect(screen.getByText(/100 Credits/i)).toBeInTheDocument();
    expect(screen.getByText(/Cost: 50 Credits/i)).toBeInTheDocument();

    const startBtn = screen.getByRole("button", { name: /Start Interview/i });
    expect(startBtn).toBeDisabled();

    fireEvent.change(screen.getByPlaceholderText("Backend Developer"), {
      target: { value: "Backend Engineer" },
    });
    expect(startBtn).toBeDisabled();

    fireEvent.change(screen.getByPlaceholderText("Fresher / 2 Years"), {
      target: { value: "2 Years" },
    });
    expect(startBtn).toBeEnabled();
  });

  it("Step3Report renders readiness score, coaching boundary, Retry 3 Weakest, Share-Safe Export, and 7-day plan", () => {
    const mockReport = {
      interviewId: "507f1f77bcf86cd799439033",
      role: "Backend Engineer",
      mode: "Technical",
      finalScore: 8.2,
      evaluatedCount: 2,
      readiness: {
        criteria: { clarity: 4.5, depth: 4.0, accuracy: 4.0, relevance: 4.0 },
        topicScores: { core_cs: 8.0, project: 8.4 },
        jdSkillGaps: [],
      },
      placementPrepPlan: {
        readinessSummary: "Strong performance across technical fundamentals.",
        jdSkillGaps: [],
        days: Array.from({ length: 7 }, (_, i) => ({
          day: i + 1,
          focus: `Day ${i + 1} Focus`,
          why: "Targeted reinforcement.",
          actions: ["Complete 5 practice questions", "Review rewrite"],
          practiceQuestionIds: [],
        })),
      },
      questionWiseScore: [
        {
          id: "q-1",
          text: "Explain database indexing.",
          topic: "core_cs",
          answer: "Indexes use B-trees.",
          evaluation: {
            status: "evaluated",
            score: 8.2,
            feedback: "Clear answer.",
            improvedUserAnswer: "Database indexes use B+ trees to speed up range and point lookups.",
            rewriteImprovements: ["Added range scan detail"],
            deterministic: {
              wordCount: 4,
              communicationSignals: {
                wordCount: 4,
                charCount: 21,
                fillerCount: 0,
                wpm: 48,
                longPauseCount: 0,
              },
            },
          },
        },
      ],
    };

    render(
      <MemoryRouter>
        <Step3Report report={mockReport} />
      </MemoryRouter>
    );

    expect(screen.getByText(/Placement Readiness & Coaching/i)).toBeInTheDocument();
    expect(screen.getAllByText("8.2/10").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Coaching Signal Only:/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Retry 3 Weakest/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Share-Safe Export/i })).toBeInTheDocument();
    expect(screen.getByText(/Interactive 7-Day Placement Plan/i)).toBeInTheDocument();
    expect(screen.getByText(/Communication Signals \(transcript-only\):/i)).toBeInTheDocument();
  });
});
