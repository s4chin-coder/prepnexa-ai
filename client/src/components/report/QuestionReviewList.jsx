import React from "react";
import { motion as Motion, AnimatePresence } from "motion/react";
import { FaCheckCircle, FaChevronDown, FaChevronUp, FaQuoteLeft } from "react-icons/fa";

function QuestionReviewList({
  questionFilter,
  onSelectFilter,
  filteredQuestions,
  expandedQuestionId,
  onToggleExpand,
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/90">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 dark:border-zinc-800 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold">Question Breakdown & Coaching</h3>
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            Filter and expand any question for citations, STAR scores, and side-by-side rewrites.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-zinc-800 dark:bg-zinc-950">
          {[
            { id: "all", label: "All Questions" },
            { id: "needs_improvement", label: "Needs Improvement" },
            { id: "follow_ups", label: "Follow-Ups" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectFilter(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                questionFilter === tab.id
                  ? "bg-white text-slate-900 shadow-sm dark:bg-zinc-800 dark:text-white"
                  : "text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {filteredQuestions.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            No questions match this filter.
          </p>
        ) : (
          filteredQuestions.map(({ q, idx, key }) => {
            const isExpanded = expandedQuestionId === key;
            const ev = q?.evaluation || null;
            const qScore = ev?.score ?? q?.score ?? 0;
            const qText = q?.text || q?.question || "Question not available";
            const qAnswer = q?.answer || "";
            const qImproved = ev?.improvedUserAnswer || "";
            const qImprovements = ev?.rewriteImprovements || [];
            const qMissing = ev?.missingConcepts || [];
            const qStar = ev?.star || null;
            const qEvidence = q?.resumeEvidence || [];
            const trimmedAnswer = qAnswer.trim();
            const fallbackWordCount = trimmedAnswer
              ? trimmedAnswer.split(/\s+/).filter(Boolean).length
              : 0;
            const fallbackFillerCount = (
              trimmedAnswer.match(/\b(um|uh|like|basically)\b/gi) || []
            ).length;
            const commSignals = ev?.deterministic?.communicationSignals || {
              wordCount: ev?.deterministic?.wordCount ?? fallbackWordCount,
              charCount: trimmedAnswer.length,
              fillerCount: fallbackFillerCount,
              wpm: null,
              longPauseCount: 0,
            };

            return (
              <div
                key={key}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/50 dark:border-zinc-800 dark:bg-zinc-950/50"
              >
                <button
                  type="button"
                  onClick={() => onToggleExpand(isExpanded ? "" : key)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-slate-100/70 dark:hover:bg-zinc-900/70"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-slate-500">Q{idx + 1}</span>
                      {q?.isFollowUp && (
                        <span className="rounded-full bg-cyan-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-700 dark:text-cyan-300">
                          Follow-Up
                        </span>
                      )}
                      {q?.topic && (
                        <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-[11px] capitalize text-slate-700 dark:bg-zinc-800 dark:text-zinc-300">
                          {q.topic.replace("_", " ")}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {qText}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        qScore >= 7
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : qScore >= 5
                          ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                          : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                      }`}
                    >
                      {qScore}/10
                    </span>
                    {isExpanded ? <FaChevronUp size={12} /> : <FaChevronDown size={12} />}
                  </div>
                </button>

                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <Motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="border-t border-slate-200 px-5 py-5 dark:border-zinc-800"
                    >
                      <div className="space-y-4">
                        <p className="text-sm font-semibold leading-6 text-slate-900 dark:text-white">
                          {qText}
                        </p>

                        {qEvidence.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {qEvidence.map((item, eIdx) => (
                              <span
                                key={eIdx}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs text-emerald-800 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-200"
                              >
                                <FaQuoteLeft size={9} />
                                <span className="font-mono font-bold">[{item.excerptId}]</span>
                                <span>{item.quote}</span>
                              </span>
                            ))}
                          </div>
                        )}

                        {ev?.interviewerReply && (
                          <div className="rounded-xl border border-cyan-200 bg-cyan-50/60 p-3.5 text-sm dark:border-cyan-500/25 dark:bg-cyan-500/10">
                            <span className="font-semibold text-cyan-700 dark:text-cyan-300">
                              Interviewer Reaction:{" "}
                            </span>
                            {ev.interviewerReply}
                          </div>
                        )}

                        <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-sm dark:border-zinc-800 dark:bg-zinc-900">
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                            Feedback:{" "}
                          </span>
                          {ev?.feedback || q?.feedback || "No feedback available."}
                        </div>

                        {qAnswer && (
                          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-900">
                            <span className="font-semibold text-slate-600 dark:text-zinc-300">
                              Communication Signals (transcript-only):
                            </span>
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-700 dark:bg-zinc-800 dark:text-zinc-300">
                              {commSignals.wordCount} words
                            </span>
                            {commSignals.wpm !== null && (
                              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-700 dark:bg-zinc-800 dark:text-zinc-300">
                                {commSignals.wpm} WPM
                              </span>
                            )}
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-700 dark:bg-zinc-800 dark:text-zinc-300">
                              Fillers: {commSignals.fillerCount}
                            </span>
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-700 dark:bg-zinc-800 dark:text-zinc-300">
                              Long pauses: {commSignals.longPauseCount}
                            </span>
                          </div>
                        )}

                        {qMissing.length > 0 && (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold text-slate-500">Missing:</span>
                            {qMissing.map((m, mIdx) => (
                              <span
                                key={mIdx}
                                className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-200"
                              >
                                {m}
                              </span>
                            ))}
                          </div>
                        )}

                        {qStar && (
                          <div className="grid grid-cols-4 gap-2 text-center text-xs">
                            {[
                              ["Situation", qStar.situation, 2],
                              ["Task", qStar.task, 2],
                              ["Action", qStar.action, 3],
                              ["Result", qStar.result, 3],
                            ].map(([label, val, max]) => (
                              <div
                                key={label}
                                className="rounded-xl border border-slate-200 bg-white p-2 dark:border-zinc-800 dark:bg-zinc-900"
                              >
                                <p className="text-slate-500">{label}</p>
                                <p className="font-bold">
                                  {val}/{max}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}

                        {(qAnswer || qImproved) && (
                          <div className="grid gap-3 md:grid-cols-2">
                            <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900">
                              <p className="text-xs font-semibold uppercase text-slate-500">
                                Your Answer
                              </p>
                              <p className="mt-1.5 whitespace-pre-wrap text-sm leading-6 text-slate-700 dark:text-zinc-300">
                                {qAnswer || "(No answer recorded)"}
                              </p>
                            </div>

                            <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5 dark:border-indigo-500/25 dark:bg-indigo-500/10">
                              <p className="text-xs font-semibold uppercase text-indigo-700 dark:text-indigo-300">
                                How You Should Say It (Improved Version)
                              </p>
                              <p className="mt-1.5 whitespace-pre-wrap text-sm leading-6 text-slate-800 dark:text-zinc-100">
                                {qImproved || "No rewrite available for legacy report."}
                              </p>
                              {qImprovements.length > 0 && (
                                <ul className="mt-2 space-y-1 text-xs text-emerald-700 dark:text-emerald-300">
                                  {qImprovements.map((imp, iIdx) => (
                                    <li key={iIdx} className="flex items-center gap-1.5">
                                      <FaCheckCircle size={10} />
                                      <span>{imp}</span>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </Motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default QuestionReviewList;
