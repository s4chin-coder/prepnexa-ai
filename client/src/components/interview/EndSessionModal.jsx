import React from "react";
import { motion as Motion, AnimatePresence } from "motion/react";

function EndSessionModal({
  open,
  isFinishing,
  isSubmitting,
  hasDraft,
  answeredCount,
  onSubmitDraftAndFinish,
  onFinishInterview,
  onClose,
  onExitDashboard,
}) {
  return (
    <AnimatePresence>
      {open && (
        <Motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-sm"
        >
          <Motion.div
            initial={{ scale: 0.96, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.96, opacity: 0 }}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            {isFinishing || isSubmitting ? (
              <div className="py-6 text-center">
                <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
                <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Generating your report &amp; 7-day prep plan...
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Evaluating your responses and building personalized rewrites.
                </p>
              </div>
            ) : hasDraft ? (
              <>
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  End Interview Early?
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  You have an unsubmitted draft response in the editor. Would you like to include it in your report?
                </p>
                <div className="mt-5 space-y-2.5">
                  <button
                    type="button"
                    onClick={onSubmitDraftAndFinish}
                    className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-indigo-600 py-2.5 text-sm font-semibold text-white transition hover:opacity-95"
                  >
                    Submit Current Answer &amp; Finish
                  </button>
                  <button
                    type="button"
                    onClick={onFinishInterview}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    End Without Current Answer
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full rounded-xl py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
                  >
                    Back to Question
                  </button>
                </div>
              </>
            ) : answeredCount >= 1 ? (
              <>
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  End Interview Now?
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  End interview now and generate your feedback report from your {answeredCount} answered question{answeredCount === 1 ? "" : "s"}?
                </p>
                <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    Back to Question
                  </button>
                  <button
                    type="button"
                    onClick={onFinishInterview}
                    className="flex-1 rounded-xl bg-gradient-to-r from-emerald-500 to-indigo-600 py-2.5 text-sm font-semibold text-white hover:opacity-95"
                  >
                    End &amp; View Report
                  </button>
                </div>
              </>
            ) : (
              <>
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  Exit Session?
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  No answers submitted yet. End session now?
                </p>
                <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    Continue Interview
                  </button>
                  <button
                    type="button"
                    onClick={onExitDashboard}
                    className="flex-1 rounded-xl bg-rose-600 py-2.5 text-sm font-semibold text-white hover:bg-rose-500"
                  >
                    Exit to Dashboard
                  </button>
                </div>
              </>
            )}
          </Motion.div>
        </Motion.div>
      )}
    </AnimatePresence>
  );
}

export default EndSessionModal;
