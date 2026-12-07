import React, { useCallback, useEffect, useMemo, useState } from "react";
import { FaArrowLeft, FaChartLine, FaDownload, FaRedo, FaShareAlt } from "react-icons/fa";
import { HiSparkles } from "react-icons/hi2";
import { useNavigate, useParams } from "react-router-dom";
import { motion as Motion } from "motion/react";
import { buildStyles, CircularProgressbar } from "react-circular-progressbar";
import "react-circular-progressbar/dist/styles.css";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import axios from "axios";
import { ServerUrl } from "../App";
import { useSpeechRecognition } from "../hooks/useSpeechRecognition";
import { getApiErrorMessage } from "../utils/apiError";
import { downloadReportPdf, downloadShareSafeRecruiterPdf } from "../utils/reportPdf";
import RetryWeakestModal from "./report/RetryWeakestModal";
import QuestionReviewList from "./report/QuestionReviewList";
import PrepPlanSection from "./report/PrepPlanSection";

function readSavedActions(storageKey) {
  if (typeof window === "undefined") return {};
  try {
    const saved = localStorage.getItem(storageKey);
    return saved ? JSON.parse(saved) : {};
  } catch {
    return {};
  }
}

function Step3Report({ report }) {
  const navigate = useNavigate();
  const { id: routeInterviewId } = useParams();
  const [isDownloading, setIsDownloading] = useState(false);

  const [questionFilter, setQuestionFilter] = useState("all");
  const [expandedQuestionId, setExpandedQuestionId] = useState(null);

  const [drillOpen, setDrillOpen] = useState(false);
  const [drillLoading, setDrillLoading] = useState(false);
  const [weakestQuestions, setWeakestQuestions] = useState([]);
  const [drillQuestion, setDrillQuestion] = useState(null);
  const [drillAnswer, setDrillAnswer] = useState("");
  const [drillResult, setDrillResult] = useState(null);
  const [drillError, setDrillError] = useState("");
  const [drillMicOn, setDrillMicOn] = useState(false);

  const handleDrillTranscript = useCallback((finalChunk) => {
    if (!finalChunk) return;
    setDrillAnswer((prev) => (prev ? `${prev} ${finalChunk}` : finalChunk));
  }, []);

  const {
    isSupported: drillMicSupported,
    isListening: drillMicListening,
    interimTranscript: drillInterim,
    audioLevel: drillAudioLevel,
    micError: drillMicError,
    stop: stopDrillMic,
  } = useSpeechRecognition({
    onTranscript: handleDrillTranscript,
    enabled:
      drillOpen && Boolean(drillQuestion) && !drillResult && drillMicOn && !drillLoading,
    paused: !drillOpen || Boolean(drillResult) || drillLoading || !drillMicOn,
    expired: false,
  });

  const speakDrillRewrite = (text) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window) || !text) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-US";
      utterance.rate = 0.98;
      window.speechSynthesis.speak(utterance);
    } catch {
      // Ignore TTS errors
    }
  };

  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof document === "undefined") return false;
    return document.documentElement.classList.contains("dark");
  });

  useEffect(() => {
    if (typeof document === "undefined") return;
    const updateTheme = () => {
      setIsDarkMode(document.documentElement.classList.contains("dark"));
    };
    updateTheme();
    const observer = new MutationObserver(updateTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, []);

  const {
    interviewId: reportInterviewId,
    finalScore = 0,
    confidence = 0,
    communication = 0,
    correctness = 0,
    readiness = null,
    placementPrepPlan = null,
    questionWiseScore = [],
    endedEarly = false,
    evaluatedCount: reportEvaluatedCount,
  } = report || {};

  const evaluatedCount =
    reportEvaluatedCount ??
    questionWiseScore.filter(
      (q) => q?.evaluation?.status && q.evaluation.status !== "not_attempted"
    ).length;

  const activeInterviewId = reportInterviewId || report?._id || routeInterviewId || "";
  const storageKey = `prepnexa_prep_plan_${activeInterviewId || "default"}`;

  const [completedActionsByKey, setCompletedActionsByKey] = useState({});
  const completedActions =
    completedActionsByKey[storageKey] ?? readSavedActions(storageKey);

  const toggleActionCheckbox = (dayNum, actionIdx) => {
    const key = `${dayNum}-${actionIdx}`;
    const current = completedActionsByKey[storageKey] ?? readSavedActions(storageKey);
    const next = { ...current, [key]: !current[key] };
    setCompletedActionsByKey((prev) => ({ ...prev, [storageKey]: next }));
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const questionScoreData = useMemo(
    () =>
      questionWiseScore.map((item, index) => ({
        name: item?.isFollowUp ? `Q${index + 1}*` : `Q${index + 1}`,
        score: item?.evaluation?.score ?? item?.score ?? 0,
      })),
    [questionWiseScore]
  );

  const topicChartData = useMemo(() => {
    const topicScores = readiness?.topicScores || {};
    return Object.entries(topicScores).map(([topic, score]) => ({
      topic: topic.replace("_", " "),
      score: Number(score || 0),
    }));
  }, [readiness]);

  const rubricDimensions = useMemo(() => {
    if (readiness?.criteria) {
      return [
        { label: "Clarity", value: readiness.criteria.clarity ?? 0, max: 5 },
        { label: "Depth", value: readiness.criteria.depth ?? 0, max: 5 },
        { label: "Accuracy", value: readiness.criteria.accuracy ?? 0, max: 5 },
        { label: "Relevance", value: readiness.criteria.relevance ?? 0, max: 5 },
      ];
    }
    return [
      { label: "Confidence", value: confidence, max: 10 },
      { label: "Communication", value: communication, max: 10 },
      { label: "Correctness", value: correctness, max: 10 },
    ];
  }, [readiness, confidence, communication, correctness]);

  const jdSkillGaps = useMemo(() => {
    const fromPlan = placementPrepPlan?.jdSkillGaps || [];
    const fromReadiness = readiness?.jdSkillGaps || [];
    return fromPlan.length > 0 ? fromPlan : fromReadiness;
  }, [placementPrepPlan, readiness]);

  const filteredQuestions = useMemo(() => {
    return questionWiseScore
      .map((q, idx) => ({ q, idx, key: q?.id || `q-${idx}` }))
      .filter(({ q }) => {
        const qScore = q?.evaluation?.score ?? q?.score ?? 0;
        if (questionFilter === "needs_improvement") return qScore < 7;
        if (questionFilter === "follow_ups") return Boolean(q?.isFollowUp);
        return true;
      });
  }, [questionWiseScore, questionFilter]);

  const effectiveExpandedId =
    expandedQuestionId === null ? filteredQuestions[0]?.key ?? "" : expandedQuestionId;

  if (!report) {
    return (
      <div className="relative min-h-screen bg-slate-50 text-slate-900 dark:bg-zinc-950 dark:text-white">
        <div className="flex min-h-screen items-center justify-center px-4 py-10">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white px-8 py-10 text-center shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
            <div className="mx-auto mb-5 h-12 w-12 animate-pulse rounded-2xl bg-emerald-500/20" />
            <p className="text-lg font-semibold">Loading Executive Report...</p>
            <p className="mt-2 text-sm text-slate-600 dark:text-zinc-400">
              Preparing your readiness gauge, coaching rewrites, and 7-day plan.
            </p>
          </div>
        </div>
      </div>
    );
  }

  let performanceText = "";
  let shortTagline = "";
  let advice = "";
  let scoreColor = "#ef4444";

  if (finalScore >= 8) {
    performanceText = "Strong readiness across evaluated competencies.";
    shortTagline = "Clear structure, solid depth, and strong relevance.";
    advice =
      placementPrepPlan?.readinessSummary ||
      "Strong performance. Keep refining your examples and practicing concise, structured responses.";
    scoreColor = "#10b981";
  } else if (finalScore >= 5) {
    performanceText = "Solid foundation with targeted areas to sharpen.";
    shortTagline = "Good baseline; improve depth, missing concepts, and structure.";
    advice =
      placementPrepPlan?.readinessSummary ||
      "Good foundation shown. Focus on missed concepts, STAR structure, and concrete trade-offs.";
    scoreColor = "#f59e0b";
  } else {
    performanceText = "Focused practice recommended before upcoming rounds.";
    shortTagline = "Build clarity, key concept coverage, and structured delivery.";
    advice =
      placementPrepPlan?.readinessSummary ||
      "Focus on structured thinking, covering key technical/behavioral points, and practicing aloud.";
    scoreColor = "#ef4444";
  }

  const percentage = Math.min((finalScore / 10) * 100, 100);
  const hasQuestions = questionWiseScore.length > 0;

  const handleCloseDrill = () => {
    stopDrillMic();
    setDrillMicOn(false);
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speechSynthesis cancel errors
      }
    }
    setDrillOpen(false);
  };

  const handleOpenDrill = async () => {
    if (!activeInterviewId) return;
    setDrillOpen(true);
    setDrillError("");
    setDrillResult(null);
    setDrillAnswer("");
    setDrillMicOn(false);
    setDrillLoading(true);

    try {
      const res = await axios.post(
        `${ServerUrl}/api/interview/${activeInterviewId}/retry-weakest`,
        {},
        { withCredentials: true }
      );
      setDrillQuestion(res.data);
      setWeakestQuestions(
        Array.isArray(res.data?.weakestQuestions) ? res.data.weakestQuestions : []
      );
    } catch (err) {
      setDrillError(
        getApiErrorMessage(err, "Unable to load weakest question for retry.")
      );
    } finally {
      setDrillLoading(false);
    }
  };

  const handleSubmitDrill = async () => {
    const combinedAnswer = [drillAnswer.trim(), drillInterim.trim()]
      .filter(Boolean)
      .join(" ")
      .trim();
    if (!activeInterviewId || !combinedAnswer || drillLoading) return;
    stopDrillMic();
    setDrillMicOn(false);
    setDrillError("");
    setDrillLoading(true);

    try {
      const res = await axios.post(
        `${ServerUrl}/api/interview/${activeInterviewId}/retry-weakest`,
        {
          questionId: drillQuestion?.questionId,
          answer: combinedAnswer,
        },
        { withCredentials: true }
      );
      setDrillResult(res.data?.drillAttempt || null);
      if (Array.isArray(res.data?.weakestQuestions)) {
        setWeakestQuestions(res.data.weakestQuestions);
      }
    } catch (err) {
      setDrillError(getApiErrorMessage(err, "Failed to evaluate retry drill."));
    } finally {
      setDrillLoading(false);
    }
  };

  const handleDownloadPdf = () => {
    try {
      setIsDownloading(true);
      downloadReportPdf({
        role: report?.role || "Placement Candidate",
        mode: report?.mode || "Technical",
        date: report?.createdAt
          ? new Date(report.createdAt).toLocaleDateString()
          : new Date().toLocaleDateString(),
        finalScore,
        shortTagline,
        rubricDimensions,
        questionWiseScore,
        placementPrepPlan,
      });
    } finally {
      setTimeout(() => setIsDownloading(false), 500);
    }
  };

  const handleShareSafeExport = () => {
    downloadShareSafeRecruiterPdf({
      role: report?.role || "Placement Candidate",
      mode: report?.mode || "Technical",
      date: report?.createdAt
        ? new Date(report.createdAt).toLocaleDateString()
        : new Date().toLocaleDateString(),
      finalScore,
      rubricDimensions,
      topicScores: readiness?.topicScores || {},
    });
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-slate-50 text-slate-900 transition-colors duration-300 dark:bg-[#090d16] dark:text-slate-100">
      <div className="relative z-10 px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-4">
              <button
                onClick={() => navigate("/history")}
                className="mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white dark:hover:bg-zinc-800"
              >
                <FaArrowLeft />
              </button>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-300">
                    <HiSparkles />
                    EXECUTIVE PLACEMENT REPORT
                  </div>
                  {endedEarly && (
                    <span className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300">
                      Ended Early • {evaluatedCount} Question{evaluatedCount === 1 ? "" : "s"} Evaluated
                    </span>
                  )}
                </div>

                <h1 className="mt-2.5 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
                  Placement Readiness & Coaching
                </h1>
                <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-zinc-400">
                  Rubric breakdown, side-by-side answer rewrites, weakest-question drill, and interactive 7-day plan.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {Boolean(activeInterviewId) && hasQuestions && (
                <button
                  type="button"
                  onClick={handleOpenDrill}
                  className="inline-flex items-center gap-2 rounded-2xl border border-indigo-300 bg-indigo-50 px-4 py-3 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300"
                >
                  <FaRedo size={12} />
                  Retry 3 Weakest
                </button>
              )}

              <button
                type="button"
                onClick={handleShareSafeExport}
                className="inline-flex items-center gap-2 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
              >
                <FaShareAlt size={12} />
                Share-Safe Export
              </button>

              <button
                onClick={handleDownloadPdf}
                disabled={isDownloading}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-md transition hover:opacity-95 disabled:opacity-60"
              >
                <FaDownload size={13} />
                {isDownloading ? "Generating PDF..." : "Download PDF"}
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs leading-5 text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
            <strong>Coaching Signal Only:</strong> Scores, rewrites, and preparation plans are AI-assisted practice signals and do not constitute automated hiring or placement judgments.
          </div>

          <Motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/90 sm:p-8"
          >
            <div className="grid items-center gap-8 lg:grid-cols-[1.3fr_280px]">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  <FaChartLine size={11} />
                  Executive Summary
                </div>
                <h2 className="mt-3 text-2xl font-bold">{performanceText}</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-zinc-400">
                  {advice}
                </p>

                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  {rubricDimensions.map((dim) => {
                    const pct = Math.min(100, Math.round((dim.value / dim.max) * 100));
                    return (
                      <div
                        key={dim.label}
                        className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/60"
                      >
                        <div className="mb-2 flex items-center justify-between text-xs font-semibold">
                          <span className="text-slate-700 dark:text-zinc-300">{dim.label}</span>
                          <span className="text-emerald-600 dark:text-emerald-400">
                            {dim.value}/{dim.max}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-zinc-800">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-indigo-500 transition-all duration-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50/70 p-6 text-center dark:border-zinc-800 dark:bg-zinc-950/60">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Readiness Gauge
                </p>
                <div className="mt-4 h-36 w-36">
                  <CircularProgressbar
                    value={percentage}
                    text={`${finalScore}/10`}
                    styles={buildStyles({
                      textSize: "17px",
                      pathColor: scoreColor,
                      textColor: isDarkMode ? "#ffffff" : "#0f172a",
                      trailColor: isDarkMode ? "#27272a" : "#e2e8f0",
                    })}
                  />
                </div>
                <p className="mt-3 text-xs text-slate-500 dark:text-zinc-400">
                  {shortTagline}
                </p>
              </div>
            </div>
          </Motion.div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/90">
              <h3 className="text-base font-semibold">Question Score Trajectory</h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">* indicates adaptive follow-up</p>
              <div className="mt-4 h-60">
                {questionScoreData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={questionScoreData}>
                      <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? "#1e293b" : "#e2e8f0"} />
                      <XAxis dataKey="name" tick={{ fill: isDarkMode ? "#94a3b8" : "#475569", fontSize: 12 }} />
                      <YAxis domain={[0, 10]} tick={{ fill: isDarkMode ? "#94a3b8" : "#475569", fontSize: 12 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: isDarkMode ? "#0f172a" : "#ffffff",
                          borderColor: isDarkMode ? "#1e293b" : "#e2e8f0",
                          color: isDarkMode ? "#f1f5f9" : "#0f172a",
                          borderRadius: "12px",
                        }}
                      />
                      <Area type="monotone" dataKey="score" stroke="#10b981" fill="#10b98128" strokeWidth={2.5} />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                    No trend data available.
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/90">
              <h3 className="text-base font-semibold">Topic Breakdown</h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Average score by topic area</p>
              <div className="mt-4 h-60">
                {topicChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={topicChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? "#1e293b" : "#e2e8f0"} />
                      <XAxis dataKey="topic" tick={{ fill: isDarkMode ? "#94a3b8" : "#475569", fontSize: 11 }} />
                      <YAxis domain={[0, 10]} tick={{ fill: isDarkMode ? "#94a3b8" : "#475569", fontSize: 12 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: isDarkMode ? "#0f172a" : "#ffffff",
                          borderColor: isDarkMode ? "#1e293b" : "#e2e8f0",
                          color: isDarkMode ? "#f1f5f9" : "#0f172a",
                          borderRadius: "12px",
                        }}
                      />
                      <Bar dataKey="score" fill="#6366f1" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                    Topic breakdown available for placement sessions.
                  </div>
                )}
              </div>
            </div>
          </div>

          <RetryWeakestModal
            drillOpen={drillOpen}
            drillLoading={drillLoading}
            drillError={drillError}
            weakestQuestions={weakestQuestions}
            onSelectWeakestQuestion={(wq) => {
              setDrillQuestion(wq);
              setDrillResult(null);
              setDrillAnswer("");
              setDrillError("");
            }}
            drillQuestion={drillQuestion}
            drillAnswer={drillAnswer}
            onChangeDrillAnswer={setDrillAnswer}
            drillResult={drillResult}
            drillMicOn={drillMicOn}
            onToggleDrillMic={() => setDrillMicOn((prev) => !prev)}
            drillMicSupported={drillMicSupported}
            drillMicListening={drillMicListening}
            drillInterim={drillInterim}
            drillAudioLevel={drillAudioLevel}
            drillMicError={drillMicError}
            onClose={handleCloseDrill}
            onSubmit={handleSubmitDrill}
            onSpeakRewrite={speakDrillRewrite}
          />

          <QuestionReviewList
            questionFilter={questionFilter}
            onSelectFilter={setQuestionFilter}
            filteredQuestions={filteredQuestions}
            expandedQuestionId={effectiveExpandedId}
            onToggleExpand={setExpandedQuestionId}
          />

          <PrepPlanSection
            jdSkillGaps={jdSkillGaps}
            placementPrepPlan={placementPrepPlan}
            completedActions={completedActions}
            onToggleAction={toggleActionCheckbox}
          />
        </div>
      </div>
    </div>
  );
}

export default Step3Report;
