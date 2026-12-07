import React from "react";
import { motion as Motion } from "motion/react";
import {
  FaCode,
  FaFlagCheckered,
  FaMicrophone,
  FaMicrophoneSlash,
  FaPaperPlane,
  FaQuoteLeft,
  FaTrashAlt,
} from "react-icons/fa";
import MicLevelBars from "./MicLevelBars";

function AnswerComposer({
  isIntroPhase,
  currentQuestion,
  currentQuestionText,
  activeCitationQuote,
  onToggleCitation,
  answer,
  onChangeAnswer,
  wordCount,
  isSubmitting,
  isFinishing,
  isTechOrMixed,
  showScratchpad,
  onToggleScratchpad,
  scratchpadText,
  onChangeScratchpad,
  isListening,
  interimTranscript,
  coachingReminder,
  nudgeMessage,
  error,
  micSupported,
  isMicOn,
  audioLevel,
  onToggleMic,
  onOpenEndModal,
  onSubmitAnswer,
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="max-h-[28%] shrink-0 overflow-y-auto rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/70">
        {!isIntroPhase && (
          <>
            <div className="mb-1.5 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {(currentQuestion?.topic || "Discussion").replace("_", " ")}
              </span>
              {currentQuestion?.difficulty && (
                <span className="rounded-full bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-indigo-600 dark:text-indigo-300">
                  {currentQuestion.difficulty}
                </span>
              )}
              {currentQuestion?.isFollowUp && (
                <span className="rounded-full border border-cyan-400/40 bg-cyan-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-700 dark:text-cyan-300">
                  Follow-Up Probe
                </span>
              )}
              {Array.isArray(currentQuestion?.resumeEvidence) &&
                currentQuestion.resumeEvidence.map((ev, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onToggleCitation(ev.quote)}
                    title={ev.quote}
                    className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300"
                  >
                    <FaQuoteLeft size={8} />
                    {ev.excerptId}
                  </button>
                ))}
            </div>

            {activeCitationQuote && (
              <p className="mb-1.5 rounded-lg border border-emerald-200 bg-emerald-50/60 px-2.5 py-1 text-[11px] italic text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-200">
                “{activeCitationQuote}”
              </p>
            )}

            <p className="text-base font-semibold leading-6 text-slate-900 dark:text-slate-100">
              {currentQuestionText}
            </p>
          </>
        )}
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Your Spoken / Typed Response
          </label>
          <div className="flex items-center gap-2.5">
            {answer.length > 0 && (
              <button
                type="button"
                onClick={() => onChangeAnswer("")}
                disabled={isSubmitting || isFinishing}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                <FaTrashAlt size={9} />
                Clear
              </button>
            )}

            {isTechOrMixed && (
              <button
                type="button"
                onClick={onToggleScratchpad}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                  showScratchpad
                    ? "border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                }`}
              >
                <FaCode size={11} />
                {showScratchpad ? "Hide Scratchpad" : "Scratchpad"}
              </button>
            )}

            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {wordCount} words • {answer.trim().length} chars
            </span>
          </div>
        </div>

        <div
          className={`grid min-h-0 flex-1 gap-3 ${
            isTechOrMixed && showScratchpad ? "md:grid-cols-2" : "grid-cols-1"
          }`}
        >
          <div className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white focus-within:border-emerald-500 dark:border-slate-700 dark:bg-slate-950">
            <textarea
              aria-label="Your interview response"
              placeholder="Speak naturally or type your answer here... (Ctrl + Enter to send)"
              onChange={(e) => onChangeAnswer(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                  e.preventDefault();
                  onSubmitAnswer();
                }
              }}
              value={answer}
              disabled={isSubmitting || isFinishing}
              className="min-h-[120px] w-full flex-1 resize-none bg-transparent p-3.5 text-[15px] leading-6 text-slate-900 placeholder:text-slate-400 outline-none disabled:opacity-60 dark:text-slate-100 dark:placeholder:text-slate-500"
            />

            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/80 px-3.5 py-1.5 text-[11px] dark:border-slate-800 dark:bg-slate-900/60">
              <div className="min-w-0 flex-1 truncate">
                {isListening ? (
                  <span className="font-medium text-emerald-600 dark:text-emerald-400">
                    ● Listening — speak naturally...{" "}
                    {interimTranscript && (
                      <span className="italic text-cyan-600 dark:text-cyan-300">
                        “{interimTranscript}”
                      </span>
                    )}
                  </span>
                ) : (
                  <span className="text-slate-400 dark:text-slate-500">
                    Mic paused — type or unmute mic
                  </span>
                )}
              </div>
              <span className="shrink-0 font-medium text-slate-500 dark:text-slate-400">
                {coachingReminder}
              </span>
            </div>
          </div>

          {isTechOrMixed && showScratchpad && (
            <div className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#0b0f17] text-slate-100">
              <div className="flex shrink-0 items-center justify-between border-b border-slate-800 bg-slate-900 px-3 py-1.5 font-mono text-[10px] text-slate-400">
                <span>// Local Scratchpad — Not Auto-Submitted</span>
                <span>monospace</span>
              </div>
              <textarea
                value={scratchpadText}
                onChange={(e) => onChangeScratchpad(e.target.value)}
                placeholder="// Draft pseudocode, edge cases, or time/space complexity..."
                className="min-h-[120px] w-full flex-1 resize-none bg-transparent p-3 font-mono text-xs leading-5 text-emerald-300 outline-none placeholder:text-slate-600"
              />
            </div>
          )}
        </div>

        {nudgeMessage && (
          <div className="shrink-0 rounded-xl border border-amber-300/70 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-200">
            {nudgeMessage}
          </div>
        )}

        {error && (
          <div className="shrink-0 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300">
            {error}
          </div>
        )}
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2.5 border-t border-slate-200 pt-3 dark:border-slate-800">
        <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-1.5 py-1 dark:border-slate-700 dark:bg-slate-950">
          <Motion.button
            type="button"
            onClick={onToggleMic}
            whileTap={{ scale: 0.96 }}
            disabled={!micSupported || isSubmitting || isFinishing}
            aria-label={isMicOn ? "Mute microphone" : "Enable microphone"}
            className={`flex h-9 w-9 items-center justify-center rounded-lg transition disabled:opacity-45 ${
              isMicOn && micSupported
                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                : "bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
            }`}
          >
            {isMicOn ? <FaMicrophone size={14} /> : <FaMicrophoneSlash size={14} />}
          </Motion.button>
          <MicLevelBars level={audioLevel} active={isListening} />
        </div>

        <button
          type="button"
          onClick={onOpenEndModal}
          disabled={isFinishing || isSubmitting}
          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300"
        >
          <FaFlagCheckered size={11} />
          {isFinishing ? "Finishing..." : "End Interview"}
        </button>

        <Motion.button
          type="button"
          onClick={onSubmitAnswer}
          disabled={isSubmitting || !currentQuestion || isFinishing}
          whileTap={{ scale: 0.98 }}
          aria-label="Submit Answer"
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:opacity-50"
        >
          <FaPaperPlane size={12} />
          {isSubmitting
            ? "Analysing your answer..."
            : isFinishing
            ? "Finishing session..."
            : "Submit Answer"}
        </Motion.button>

        <span className="hidden rounded-lg border border-slate-200 bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-500 xl:inline dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
          Ctrl + Enter
        </span>
      </div>
    </div>
  );
}

export default AnswerComposer;
