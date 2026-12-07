import React from "react";
import { motion as Motion } from "motion/react";
import { FaRegClock, FaRedo, FaVolumeMute, FaVolumeUp } from "react-icons/fa";
import { HiSparkles } from "react-icons/hi2";
import MicLevelBars from "./MicLevelBars";

function formatRemainingTime(ms) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function OrbFrequencyBars({ state, audioLevel }) {
  return (
    <div className="flex h-7 items-center gap-1" aria-hidden="true">
      {Array.from({ length: 5 }).map((_, idx) => {
        const reactiveHeight =
          state === "listening"
            ? `${Math.min(26, Math.max(6, Math.round((audioLevel / 100) * 24) + (idx % 2) * 3))}px`
            : "6px";

        return (
          <Motion.span
            key={idx}
            animate={
              state === "speaking"
                ? { height: ["6px", "22px", "10px", "24px", "6px"] }
                : state === "thinking"
                ? { height: ["6px", "14px", "6px"] }
                : { height: reactiveHeight }
            }
            transition={
              state === "speaking" || state === "thinking"
                ? { duration: 0.9, repeat: Infinity, delay: idx * 0.12, ease: "easeInOut" }
                : { duration: 0.08 }
            }
            className="w-1.5 rounded-full bg-white/95"
          />
        );
      })}
    </div>
  );
}

function InterviewOrbPanel({
  mode,
  currentIndex,
  isTimedSession,
  sessionRemainingMs,
  countdownStyle,
  presenceState,
  orbScale,
  audioLevel,
  isListening,
  subtitle,
  interviewerBridge,
  ttsSupported,
  availableVoices,
  selectedVoiceURI,
  onSelectVoice,
  ttsRate,
  onSelectRate,
  isTtsMuted,
  onToggleMute,
  hasStarted,
  isIntroPhase,
  currentQuestionText,
  onReplay,
  micError,
  micSupported,
}) {
  return (
    <div className="flex h-full min-h-0 flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/90 lg:col-span-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full bg-indigo-500/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
            Step 2 of 3 • Live Session
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${countdownStyle}`}
          >
            <FaRegClock size={10} />
            {isTimedSession
              ? sessionRemainingMs !== null
                ? formatRemainingTime(sessionRemainingMs)
                : "Timed"
              : "Flexible"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
            <HiSparkles />
            {mode || "Technical"}
          </span>
          <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            Turn {currentIndex + 1}
          </span>
        </div>
      </div>

      <div className="my-2 flex min-h-0 flex-col items-center text-center">
        <div className="relative flex h-28 w-28 items-center justify-center">
          <Motion.div
            animate={{
              scale:
                presenceState === "speaking"
                  ? [1, 1.32, 1.08, 1.24, 1]
                  : presenceState === "thinking"
                  ? [1, 1.16, 1]
                  : orbScale * 1.12,
              opacity: presenceState === "idle" ? 0.2 : 0.45,
            }}
            transition={
              presenceState === "speaking" || presenceState === "thinking"
                ? { duration: 1.6, repeat: Infinity, ease: "easeInOut" }
                : { duration: 0.1 }
            }
            className={`absolute inset-0 rounded-full border-2 ${
              presenceState === "speaking"
                ? "border-emerald-400/60 bg-emerald-400/20"
                : presenceState === "listening"
                ? "border-cyan-400/60 bg-cyan-400/20"
                : presenceState === "thinking"
                ? "border-indigo-400/60 bg-indigo-400/20"
                : "border-slate-400/30 bg-slate-400/10"
            }`}
          />

          <Motion.div
            animate={{ scale: orbScale }}
            transition={{ duration: 0.1 }}
            className={`relative flex h-20 w-20 items-center justify-center rounded-full shadow-lg ${
              presenceState === "speaking"
                ? "bg-gradient-to-br from-emerald-400 to-teal-600 shadow-emerald-500/25"
                : presenceState === "listening"
                ? "bg-gradient-to-br from-cyan-400 to-indigo-600 shadow-cyan-500/25"
                : presenceState === "thinking"
                ? "bg-gradient-to-br from-indigo-500 to-purple-600 shadow-indigo-500/25"
                : "bg-gradient-to-br from-slate-600 to-slate-800"
            }`}
          >
            <OrbFrequencyBars state={presenceState} audioLevel={audioLevel} />
          </Motion.div>
        </div>

        <p className="mt-2 text-sm font-bold text-slate-900 dark:text-slate-100">
          {presenceState === "speaking"
            ? "AI Speaking"
            : presenceState === "listening"
            ? "Listening to You"
            : presenceState === "thinking"
            ? "Thinking..."
            : "AI Interviewer Ready"}
        </p>

        {(subtitle || interviewerBridge) && (
          <div className="mt-2 max-h-24 w-full overflow-y-auto rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-left text-xs leading-5 text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200">
            <span className="mr-1 font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              Interviewer:
            </span>
            {subtitle || interviewerBridge}
          </div>
        )}
      </div>

      <div className="space-y-2 border-t border-slate-200 pt-3 dark:border-slate-800">
        {ttsSupported && (
          <div className="flex items-center gap-2">
            {availableVoices.length > 0 && (
              <select
                aria-label="Select AI voice"
                value={selectedVoiceURI}
                onChange={(e) => onSelectVoice(e.target.value)}
                className="min-w-0 flex-1 truncate rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              >
                {availableVoices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name.replace(/Microsoft |Google /g, "")}
                  </option>
                ))}
              </select>
            )}

            <div className="flex overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
              {[0.95, 1.0, 1.1].map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => onSelectRate(rate)}
                  className={`px-2 py-1.5 text-[11px] font-semibold transition ${
                    ttsRate === rate
                      ? "bg-emerald-500 text-white"
                      : "bg-slate-50 text-slate-600 hover:bg-slate-100 dark:bg-slate-950 dark:text-slate-300"
                  }`}
                >
                  {rate}x
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          {ttsSupported && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleMute}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {isTtsMuted ? <FaVolumeMute /> : <FaVolumeUp />}
                {isTtsMuted ? "Unmute" : "Mute"}
              </button>

              <button
                type="button"
                disabled={!hasStarted || isIntroPhase || !currentQuestionText}
                onClick={onReplay}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <FaRedo size={10} />
                Replay
              </button>
            </div>
          )}

          <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2 py-1 dark:border-slate-700 dark:bg-slate-950">
            <span className="text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400">
              Mic
            </span>
            <MicLevelBars level={audioLevel} active={isListening} />
          </div>
        </div>

        {micError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-[11px] font-medium leading-4 text-rose-800 dark:text-rose-200"
          >
            {micError}
          </div>
        )}

        {!micSupported && (
          <div
            role="status"
            className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-1.5 text-[11px] leading-4 text-amber-800 dark:text-amber-200"
          >
            Voice input is not supported in this browser (e.g., Firefox). Type your responses on the right.
          </div>
        )}
      </div>
    </div>
  );
}

export default InterviewOrbPanel;
