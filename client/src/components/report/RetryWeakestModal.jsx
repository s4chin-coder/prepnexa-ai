import React from "react";
import { motion as Motion, AnimatePresence } from "motion/react";
import {
  FaCheckCircle,
  FaMicrophone,
  FaMicrophoneSlash,
  FaVolumeUp,
} from "react-icons/fa";

function RetryWeakestModal({
  drillOpen,
  drillLoading,
  drillError,
  weakestQuestions = [],
  onSelectWeakestQuestion,
  drillQuestion,
  drillAnswer,
  onChangeDrillAnswer,
  drillResult,
  drillMicOn,
  onToggleDrillMic,
  drillMicSupported,
  drillMicListening,
  drillInterim,
  drillAudioLevel,
  drillMicError,
  onClose,
  onSubmit,
  onSpeakRewrite,
}) {
  const drillOriginalScore = Number(drillQuestion?.originalScore ?? 0);
  const drillNewScore = Number(drillResult?.evaluation?.score ?? 0);
  const drillDelta = Number((drillNewScore - drillOriginalScore).toFixed(1));

  return (
    <AnimatePresence>
      {drillOpen && (
        <Motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 py-6 backdrop-blur-sm"
        >
          <Motion.div
            initial={{ scale: 0.96, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.96, opacity: 0 }}
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900"
          >
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-zinc-800">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Credit-Free Practice Drill
                </p>
                <h3 className="mt-1 text-lg font-bold">Retry Top 3 Weakest Questions</h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
              >
                Close
              </button>
            </div>

            {drillLoading && !drillQuestion && (
              <div className="py-8 text-center">
                <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
                <p className="text-sm text-slate-600 dark:text-zinc-300">
                  Selecting your lowest-scoring main question...
                </p>
              </div>
            )}

            {drillError && (
              <div className="mt-4 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300">
                {drillError}
              </div>
            )}

            {drillQuestion && (
              <div className="mt-4 space-y-4">
                {weakestQuestions.length > 1 && (
                  <div className="flex flex-wrap gap-2">
                    {weakestQuestions.map((wq, idx) => {
                      const active = wq.questionId === drillQuestion.questionId;
                      return (
                        <button
                          key={wq.questionId}
                          type="button"
                          onClick={() => onSelectWeakestQuestion(wq)}
                          className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                            active
                              ? "border-indigo-500 bg-indigo-500 text-white"
                              : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                          }`}
                        >
                          Weak #{idx + 1} ({wq.originalScore}/10)
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
                  <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
                    Original Score: {drillOriginalScore}/10
                  </span>
                  <p className="mt-2 text-base font-semibold">{drillQuestion.questionText}</p>
                </div>

                {!drillResult ? (
                  <>
                    <textarea
                      rows={4}
                      value={drillAnswer}
                      onChange={(e) => onChangeDrillAnswer(e.target.value)}
                      disabled={drillLoading}
                      placeholder="Speak using the mic or write your improved practice response..."
                      className="w-full rounded-2xl border border-slate-300 bg-white p-4 text-sm text-slate-900 outline-none focus:border-indigo-500 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />

                    {drillInterim && (
                      <div className="rounded-xl border border-cyan-500/25 bg-cyan-500/10 px-3 py-1.5 text-xs italic text-cyan-800 dark:text-cyan-200">
                        Listening: “{drillInterim}”
                      </div>
                    )}

                    {drillMicError && (
                      <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-800 dark:text-amber-200">
                        {drillMicError}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        {drillMicSupported && (
                          <button
                            type="button"
                            onClick={onToggleDrillMic}
                            disabled={drillLoading}
                            className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                              drillMicOn
                                ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                : "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            }`}
                          >
                            {drillMicOn ? <FaMicrophone /> : <FaMicrophoneSlash />}
                            <span>{drillMicOn ? "Mic On" : "Use Mic"}</span>
                            <span className="flex h-3.5 items-end gap-0.5">
                              {[12, 32, 55].map((thresh, i) => (
                                <span
                                  key={i}
                                  style={{ height: `${5 + i * 3}px` }}
                                  className={`w-1 rounded-full ${
                                    drillMicListening && drillAudioLevel >= thresh
                                      ? "bg-emerald-500"
                                      : "bg-slate-300 dark:bg-slate-600"
                                  }`}
                                />
                              ))}
                            </span>
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={onClose}
                          className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={onSubmit}
                          disabled={drillLoading || (!drillAnswer.trim() && !drillInterim.trim())}
                          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
                        >
                          {drillLoading && (
                            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                          )}
                          {drillLoading ? "Scoring Drill..." : "Submit Practice Drill"}
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-300/60 bg-emerald-50/70 px-4 py-3 dark:border-emerald-500/30 dark:bg-emerald-500/10">
                      <span className="text-xs font-semibold uppercase text-emerald-700 dark:text-emerald-300">
                        Drill Complete • Original Answer Preserved
                      </span>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          drillDelta >= 0 ? "bg-emerald-500 text-white" : "bg-amber-500 text-white"
                        }`}
                      >
                        Original {drillOriginalScore} → Drill {drillNewScore} (
                        {drillDelta >= 0 ? `+${drillDelta}` : drillDelta})
                      </span>
                    </div>

                    <p className="text-sm text-slate-700 dark:text-zinc-200">
                      {drillResult.evaluation?.feedback}
                    </p>

                    <div className="grid gap-3 md:grid-cols-2">
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-zinc-800 dark:bg-zinc-950">
                        <p className="text-xs font-semibold uppercase text-slate-500">
                          Your Drill Answer
                        </p>
                        <p className="mt-1.5 whitespace-pre-wrap text-sm leading-6 text-slate-700 dark:text-zinc-300">
                          {drillResult.answer || drillAnswer}
                        </p>
                      </div>

                      <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5 dark:border-indigo-800/60 dark:bg-indigo-950/30">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold uppercase text-indigo-700 dark:text-indigo-300">
                            How You Should Say It
                          </p>
                          {drillResult.evaluation?.improvedUserAnswer && (
                            <button
                              type="button"
                              onClick={() =>
                                onSpeakRewrite(drillResult.evaluation.improvedUserAnswer)
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-indigo-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-50 dark:border-indigo-700 dark:bg-slate-900 dark:text-indigo-300"
                            >
                              <FaVolumeUp size={10} />
                              Listen
                            </button>
                          )}
                        </div>
                        <p className="mt-1.5 whitespace-pre-wrap text-sm leading-6 text-slate-800 dark:text-zinc-100">
                          {drillResult.evaluation?.improvedUserAnswer}
                        </p>
                        {Array.isArray(drillResult.evaluation?.rewriteImprovements) &&
                          drillResult.evaluation.rewriteImprovements.length > 0 && (
                            <ul className="mt-2 space-y-1 text-xs text-emerald-700 dark:text-emerald-300">
                              {drillResult.evaluation.rewriteImprovements.map((imp, idx) => (
                                <li key={idx} className="flex items-center gap-1.5">
                                  <FaCheckCircle size={10} />
                                  <span>{imp}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </Motion.div>
        </Motion.div>
      )}
    </AnimatePresence>
  );
}

export default RetryWeakestModal;
