import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { FaArrowLeft } from "react-icons/fa";
import { BsBarChart, BsClockHistory, BsArrowRight } from "react-icons/bs";
import { ServerUrl } from "../App";
import Navbar from "../components/Navbar";

function InterviewHistory() {
  const [interviews, setInterviews] = useState([]);
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const getMyInterviews = async () => {
      try {
        setLoading(true);
        setErrorMsg("");

        const [historyRes, progressRes] = await Promise.all([
          axios.get(`${ServerUrl}/api/interview/get-interview`, {
            withCredentials: true,
          }),
          axios
            .get(`${ServerUrl}/api/interview/progress`, { withCredentials: true })
            .catch(() => ({ data: null })),
        ]);

        setInterviews(historyRes.data || []);
        setProgress(progressRes?.data || null);
      } catch (error) {
        console.error(error);
        setErrorMsg("Unable to load your interview history. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    getMyInterviews();
  }, []);

  const getScoreBadge = (score) => {
    if (score >= 8) {
      return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300";
    }
    if (score >= 5) {
      return "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300";
    }
    return "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300";
  };

  const getModeBadge = (mode) => {
    if (mode === "Technical") {
      return "border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/40 dark:text-indigo-300";
    }
    if (mode === "HR") {
      return "border-cyan-200 bg-cyan-50 text-cyan-700 dark:border-cyan-800/60 dark:bg-cyan-950/40 dark:text-cyan-300";
    }
    return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300";
  };

  const getStatusStyle = (status) => {
    if (status === "completed") {
      return "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300";
    }
    if (status === "expired") {
      return "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300";
    }
    if (status === "in_progress" || status === "created") {
      return "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300";
    }
    return "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300";
  };

  const formatStatusLabel = (status) => {
    if (status === "in_progress" || status === "created") return "Incomplete";
    return status || "Incomplete";
  };

  const formatDurationLabel = (durationMode) => {
    const map = {
      rapid_15: "15m Quick Round",
      standard_30: "30m Standard Round",
      full_45: "45m Deep Dive",
      flexible: "Flexible Untimed",
    };
    return map[durationMode] || "";
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#090d16] dark:text-slate-100">
      <Navbar />

      <div className="mx-auto w-[92vw] max-w-6xl py-10">
        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <button
              onClick={() => navigate("/")}
              className="mt-1 rounded-xl border border-slate-200 bg-white p-3 text-slate-600 shadow-sm transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <FaArrowLeft />
            </button>

            <div>
              <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                <BsClockHistory size={13} />
                Session Archive
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
                Interview History
              </h1>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                Review past rubric scores, spoken rewrites, and 7-day prep plans.
              </p>
            </div>
          </div>

          <button
            onClick={() => navigate("/interview")}
            className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-black dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
          >
            New Session
            <BsArrowRight />
          </button>
        </div>

        {!loading && !errorMsg && progress?.totalCompleted > 0 && (
          <div className="mb-8 grid gap-4 lg:grid-cols-12">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/90 lg:col-span-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Readiness Trend
                </h2>
                <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  {progress.totalCompleted} Completed
                </span>
              </div>
              <div className="mt-4 flex items-end gap-2">
                {(progress.readinessTrend || []).slice(-8).map((pt, idx) => {
                  const heightPct = Math.max(14, Math.min(100, Math.round((pt.finalScore / 10) * 100)));
                  return (
                    <div key={pt.interviewId || idx} className="flex flex-1 flex-col items-center gap-1">
                      <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">
                        {pt.finalScore}
                      </span>
                      <div className="flex h-20 w-full items-end rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
                        <div
                          style={{ height: `${heightPct}%` }}
                          className="w-full rounded-md bg-gradient-to-t from-emerald-500 to-indigo-500"
                          title={`${pt.role} (${pt.mode}): ${pt.finalScore}/10`}
                        />
                      </div>
                      <span className="truncate text-[10px] text-slate-400">
                        {pt.mode?.slice(0, 4)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/90 lg:col-span-7">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Topic Heatmap
                </h2>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Weak (&lt;6) • Moderate (6–7.4) • Strong (7.5+)
                </span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
                {(progress.topicHeatmap || []).map((cell) => {
                  const tone =
                    cell.status === "weak"
                      ? "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-200"
                      : cell.status === "moderate"
                      ? "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-200"
                      : cell.status === "strong"
                      ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-200"
                      : "border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400";
                  return (
                    <div key={cell.topic} className={`rounded-xl border p-3 text-center ${tone}`}>
                      <p className="text-xs font-bold">{cell.topic}</p>
                      <p className="mt-1 text-base font-extrabold">
                        {cell.avgScore !== null ? `${cell.avgScore}` : "—"}
                      </p>
                      <p className="text-[10px] opacity-75">
                        {cell.count} {cell.count === 1 ? "Q" : "Qs"}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {loading ? (
          <div className="grid gap-4">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900/90"
              >
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div className="space-y-3">
                    <div className="flex gap-2">
                      <div className="h-5 w-20 rounded-full bg-slate-200 dark:bg-slate-800" />
                      <div className="h-5 w-20 rounded-full bg-slate-200 dark:bg-slate-800" />
                    </div>
                    <div className="h-6 w-56 rounded bg-slate-200 dark:bg-slate-800" />
                    <div className="h-4 w-40 rounded bg-slate-100 dark:bg-slate-800/60" />
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="h-14 w-24 rounded-2xl bg-slate-100 dark:bg-slate-800" />
                    <div className="h-5 w-24 rounded bg-slate-100 dark:bg-slate-800" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : errorMsg ? (
          <div className="rounded-2xl border border-rose-200 bg-white p-10 text-center dark:border-rose-800/60 dark:bg-slate-900">
            <p className="text-base font-semibold text-slate-900 dark:text-white">
              Could not load history
            </p>
            <p className="mt-2 text-sm text-rose-600 dark:text-rose-400">{errorMsg}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-black dark:bg-white dark:text-slate-900"
            >
              Retry
            </button>
          </div>
        ) : interviews.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <BsBarChart size={22} />
            </div>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
              No interview sessions yet
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600 dark:text-slate-400">
              Start your first conversational Technical, HR, or Mixed placement round to unlock post-interview spoken rewrites and a personalized 7-day prep plan.
            </p>
            <button
              onClick={() => navigate("/interview")}
              className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-500"
            >
              Start first interview
              <BsArrowRight />
            </button>
          </div>
        ) : (
          <div className="grid gap-4">
            {interviews.map((item, index) => {
              const isUnfinished =
                item.status === "in_progress" || item.status === "created";

              return (
                <div
                  key={item._id || index}
                  onClick={() => {
                    if (!isUnfinished) navigate(`/report/${item._id}`);
                  }}
                  className={`group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all dark:border-slate-800 dark:bg-slate-900/90 ${
                    isUnfinished
                      ? "cursor-default opacity-90"
                      : "cursor-pointer hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md dark:hover:border-emerald-500/40"
                  }`}
                >
                  <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
                    <div>
                      <div className="mb-2.5 flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${getModeBadge(
                            item.mode
                          )}`}
                        >
                          {item.mode || "Technical"}
                        </span>

                        <span
                          className={`rounded-full px-3 py-0.5 text-xs font-semibold capitalize ${getStatusStyle(
                            item.status
                          )}`}
                        >
                          {formatStatusLabel(item.status)}
                        </span>

                        {item.durationMode && (
                          <span className="rounded-full bg-slate-100 px-3 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {formatDurationLabel(item.durationMode)}
                          </span>
                        )}
                      </div>

                      <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                        {item.role || "Interview session"}
                      </h3>

                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {item.experience || "Experience not specified"} •{" "}
                        {item.createdAt
                          ? new Date(item.createdAt).toLocaleDateString()
                          : "Date unavailable"}
                      </p>
                    </div>

                    <div className="flex items-center gap-4">
                      {!isUnfinished && (
                        <>
                          <div
                            className={`rounded-2xl border px-4 py-2.5 text-center ${getScoreBadge(
                              item.finalScore || 0
                            )}`}
                          >
                            <p className="text-lg font-bold">
                              {Number(item.finalScore || 0).toFixed(1)}/10
                            </p>
                            <p className="text-[11px] font-medium opacity-80">Readiness</p>
                          </div>

                          <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-600 transition group-hover:text-emerald-600 dark:text-slate-300 dark:group-hover:text-emerald-400">
                            View Report
                            <BsArrowRight className="transition-transform group-hover:translate-x-1" />
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default InterviewHistory;
