import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { ServerUrl } from "../App";
import { useSpeechRecognition } from "../hooks/useSpeechRecognition";
import { useTextToSpeech } from "../hooks/useTextToSpeech";
import { getApiErrorMessage } from "../utils/apiError";
import InterviewOrbPanel from "./interview/InterviewOrbPanel";
import AnswerComposer from "./interview/AnswerComposer";
import EndSessionModal from "./interview/EndSessionModal";

function Step2Interview({ interviewData, onFinish }) {
  const navigate = useNavigate();
  const {
    interviewId,
    questions: initialQuestions = [],
    userName,
    mode,
    pacing,
  } = interviewData || {};

  const [questionsList, setQuestionsList] = useState(initialQuestions);
  const [currentIndex, setCurrentIndex] = useState(() =>
    Math.max(0, (initialQuestions?.length || 1) - 1)
  );
  const [answeredCount, setAnsweredCount] = useState(
    () => interviewData?.answeredCount || 0
  );
  const [interviewerBridge, setInterviewerBridge] = useState("");
  const [endModalOpen, setEndModalOpen] = useState(false);
  const [citationState, setCitationState] = useState({ index: 0, quote: "" });
  const [replayState, setReplayState] = useState({ index: 0, count: 0 });
  const [silenceNudgeIndex, setSilenceNudgeIndex] = useState(-1);

  const [hasStarted, setHasStarted] = useState(
    () => interviewData?.status === "in_progress"
  );
  const [isIntroPhase, setIsIntroPhase] = useState(
    () => interviewData?.status !== "in_progress"
  );
  const [isMicOn, setIsMicOn] = useState(true);

  const [answer, setAnswer] = useState("");
  const [expiresAt, setExpiresAt] = useState(() => interviewData?.expiresAt || null);
  const [sessionRemainingMs, setSessionRemainingMs] = useState(() =>
    interviewData?.expiresAt
      ? Math.max(0, new Date(interviewData.expiresAt).getTime() - Date.now())
      : null
  );
  const [sessionExpired, setSessionExpired] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);
  const [error, setError] = useState("");

  const [showScratchpad, setShowScratchpad] = useState(false);
  const [scratchpadText, setScratchpadText] = useState("");

  const answerRef = useRef("");
  const startingRef = useRef(false);
  const finishingRef = useRef(false);
  const stopMicRef = useRef(() => {});
  const questionStartTimeRef = useRef(null);

  const currentQuestion = questionsList[currentIndex];
  const currentQuestionText = currentQuestion?.text || currentQuestion?.question || "";
  const isTechOrMixed = mode === "Technical" || mode === "Mixed";
  const isTimedSession =
    pacing?.sessionCountdownEnabled ??
    (interviewData?.durationMode ? interviewData.durationMode !== "flexible" : Boolean(expiresAt));
  const activeCitationQuote =
    citationState.index === currentIndex ? citationState.quote : "";
  const currentReplayCount = replayState.index === currentIndex ? replayState.count : 0;

  const wordCount = useMemo(() => {
    const trimmed = answer.trim();
    return trimmed ? trimmed.split(/\s+/).filter(Boolean).length : 0;
  }, [answer]);

  useEffect(() => {
    answerRef.current = answer;
  }, [answer]);

  useEffect(() => {
    if (hasStarted && !isIntroPhase) {
      questionStartTimeRef.current = Date.now();
    }
  }, [currentIndex, hasStarted, isIntroPhase]);

  const {
    ttsSupported,
    isTtsMuted,
    isAIPlaying,
    ttsRate,
    setTtsRate,
    availableVoices,
    selectedVoiceURI,
    setSelectedVoiceURI,
    subtitle,
    speakText,
    cancelSpeech,
    toggleTtsMute,
  } = useTextToSpeech({
    onSpeechStart: () => stopMicRef.current(),
  });

  const handleTranscript = useCallback((finalChunk) => {
    if (!finalChunk) return;
    setAnswer((prev) => (prev ? `${prev} ${finalChunk}` : finalChunk));
  }, []);

  const micPaused =
    !hasStarted ||
    isIntroPhase ||
    !isMicOn ||
    isAIPlaying ||
    isSubmitting ||
    isFinishing ||
    endModalOpen ||
    sessionExpired;

  const {
    isSupported: micSupported,
    isListening,
    interimTranscript,
    audioLevel,
    micError,
    start: startMic,
    stop: stopMic,
    abort: abortMic,
  } = useSpeechRecognition({
    onTranscript: handleTranscript,
    enabled: hasStarted && !isIntroPhase && isMicOn,
    paused: micPaused,
    expired: sessionExpired,
  });

  useEffect(() => {
    stopMicRef.current = stopMic;
  }, [stopMic]);

  const finishInterview = useCallback(async () => {
    if (finishingRef.current || !interviewId) return;

    finishingRef.current = true;
    stopMic();
    cancelSpeech();
    setIsMicOn(false);
    setError("");
    setIsFinishing(true);

    try {
      const result = await axios.post(
        `${ServerUrl}/api/interview/${interviewId}/finish`,
        { interviewId },
        { withCredentials: true }
      );
      onFinish(result.data);
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not finish the interview. Please try again."));
      finishingRef.current = false;
    } finally {
      setIsFinishing(false);
    }
  }, [cancelSpeech, interviewId, onFinish, stopMic]);

  useEffect(() => {
    if (!hasStarted || !expiresAt || sessionExpired) return;

    const updateRemaining = () => {
      const remaining = new Date(expiresAt).getTime() - Date.now();
      if (remaining <= 0) {
        setSessionRemainingMs(0);
        setSessionExpired(true);
        stopMic();
        cancelSpeech();
        finishInterview();
        return false;
      }
      setSessionRemainingMs(remaining);
      return true;
    };

    if (!updateRemaining()) return;
    const interval = setInterval(() => {
      if (!updateRemaining()) clearInterval(interval);
    }, 1000);

    return () => clearInterval(interval);
  }, [hasStarted, expiresAt, sessionExpired, stopMic, cancelSpeech, finishInterview]);

  useEffect(() => {
    if (
      !hasStarted ||
      isIntroPhase ||
      isAIPlaying ||
      isSubmitting ||
      isFinishing ||
      sessionExpired ||
      answer.trim() ||
      interimTranscript.trim() ||
      silenceNudgeIndex === currentIndex
    ) {
      return;
    }

    const timer = setTimeout(() => {
      setSilenceNudgeIndex(currentIndex);
    }, 20000);

    return () => clearTimeout(timer);
  }, [
    answer,
    currentIndex,
    hasStarted,
    interimTranscript,
    isAIPlaying,
    isFinishing,
    isIntroPhase,
    isSubmitting,
    sessionExpired,
    silenceNudgeIndex,
  ]);

  useEffect(() => {
    return () => {
      abortMic();
      cancelSpeech();
    };
  }, [abortMic, cancelSpeech]);

  const beginInterview = async () => {
    if (startingRef.current || hasStarted) return;
    startingRef.current = true;
    setError("");

    try {
      const startRes = await axios.post(
        `${ServerUrl}/api/interview/${interviewId}/start`,
        {},
        { withCredentials: true }
      );
      const startData = startRes?.data || {};
      if (startData.expiresAt) {
        setExpiresAt(startData.expiresAt);
        setSessionRemainingMs(
          Math.max(0, new Date(startData.expiresAt).getTime() - Date.now())
        );
      }
      if (Array.isArray(startData.questions) && startData.questions.length > 0) {
        setQuestionsList(startData.questions);
      }

      setHasStarted(true);
      await speakText(
        `Hi ${userName || "there"}, welcome to PrepNexa AI. Let's have a natural ${
          mode === "HR" ? "HR" : mode === "Mixed" ? "mixed" : "technical"
        } conversation.`
      );
      setIsIntroPhase(false);

      const firstText =
        startData.questions?.[0]?.text ||
        startData.questions?.[0]?.question ||
        currentQuestionText;
      if (firstText) await speakText(firstText);
    } catch (err) {
      startingRef.current = false;
      setError(getApiErrorMessage(err, "Failed to start interview session."));
    }
  };

  const submitAnswer = useCallback(async () => {
    if (isSubmitting || !currentQuestion || finishingRef.current) return;

    const combinedText = [answerRef.current.trim(), interimTranscript.trim()]
      .filter(Boolean)
      .join(" ")
      .trim();

    if (!combinedText) {
      setError("Please speak or type your response before sending.");
      return;
    }

    stopMic();
    cancelSpeech();
    setError("");
    setIsSubmitting(true);

    try {
      const elapsedSeconds = questionStartTimeRef.current
        ? Math.max(1, Math.round((Date.now() - questionStartTimeRef.current) / 1000))
        : 0;
      const result = await axios.post(
        `${ServerUrl}/api/interview/submit-answer`,
        {
          interviewId,
          questionId: currentQuestion.id,
          questionIndex: currentIndex,
          answer: combinedText,
          timeTaken: elapsedSeconds,
          replayCount: currentReplayCount,
        },
        { withCredentials: true }
      );

      const data = result?.data || {};
      const reply = data.interviewerReply || "";
      const nextQ = data.nextQuestion || null;
      const updatedQuestions = Array.isArray(data.questions) ? data.questions : null;

      if (data.hintGiven) {
        setAnswer("");
        if (reply) {
          setInterviewerBridge(reply);
          await speakText(reply);
        }
        return;
      }

      setAnsweredCount((c) => c + 1);
      setAnswer("");

      if (updatedQuestions && updatedQuestions.length > 0) {
        setQuestionsList(updatedQuestions);
      }

      if (data.sessionExpired || data.isCompleted || !nextQ) {
        if (reply) {
          setInterviewerBridge(reply);
          await speakText(reply);
        }
        await finishInterview();
        return;
      }

      setInterviewerBridge(reply);
      setCurrentIndex(updatedQuestions ? updatedQuestions.length - 1 : currentIndex + 1);

      if (reply) await speakText(reply);
      const nextText = nextQ.text || nextQ.question || "";
      if (nextText) await speakText(nextText);
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not send your response. Please try again."));
    } finally {
      setIsSubmitting(false);
    }
  }, [
    cancelSpeech,
    currentIndex,
    currentQuestion,
    currentReplayCount,
    finishInterview,
    interimTranscript,
    interviewId,
    isSubmitting,
    speakText,
    stopMic,
  ]);

  const handleSubmitDraftAndFinish = async () => {
    if (isSubmitting || isFinishing || finishingRef.current || !currentQuestion) return;
    const draftText = [answerRef.current.trim(), interimTranscript.trim()]
      .filter(Boolean)
      .join(" ")
      .trim();

    if (!draftText) {
      await finishInterview();
      return;
    }

    stopMic();
    cancelSpeech();
    setError("");
    setIsSubmitting(true);

    try {
      await axios.post(
        `${ServerUrl}/api/interview/submit-answer`,
        {
          interviewId,
          questionId: currentQuestion.id,
          questionIndex: currentIndex,
          answer: draftText,
        },
        { withCredentials: true }
      );
      setAnsweredCount((c) => c + 1);
      setAnswer("");
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          "Could not submit your draft answer. You can still end without it."
        )
      );
      setIsSubmitting(false);
      return;
    } finally {
      setIsSubmitting(false);
    }

    await finishInterview();
  };

  const toggleMic = () => {
    setIsMicOn((prev) => {
      const next = !prev;
      if (!next) {
        stopMic();
      } else {
        cancelSpeech();
        setTimeout(() => startMic(), 0);
      }
      return next;
    });
  };

  const countdownStyle = useMemo(() => {
    if (!isTimedSession || sessionRemainingMs === null) {
      return "border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300";
    }
    if (sessionRemainingMs <= 60_000) {
      return "animate-pulse border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300";
    }
    if (sessionRemainingMs <= 300_000) {
      return "border-amber-400 bg-amber-500/15 text-amber-700 dark:text-amber-300";
    }
    return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300";
  }, [isTimedSession, sessionRemainingMs]);

  const presenceState = isSubmitting
    ? "thinking"
    : isAIPlaying
    ? "speaking"
    : isListening
    ? "listening"
    : "idle";

  const orbScale =
    presenceState === "listening"
      ? 1 + Math.min(0.22, audioLevel / 280)
      : presenceState === "speaking"
      ? 1.1
      : 1;

  const coachingReminder =
    mode === "HR"
      ? "Structure: Situation → Task → Action → Result"
      : "Structure: Context → Approach → Trade-offs";

  const nudgeMessage =
    wordCount >= 250
      ? "Let me stop you there—can you summarise your core point?"
      : silenceNudgeIndex === currentIndex && !answer.trim() && !interimTranscript.trim()
      ? "Take your time — whenever you're ready, share your thoughts."
      : "";

  const hasDraft = Boolean(
    [answer.trim(), interimTranscript.trim()].filter(Boolean).join(" ").trim()
  );

  return (
    <div className="min-h-0 flex-1 overflow-hidden bg-slate-50 text-slate-900 dark:bg-[#090d16] dark:text-slate-100">
      <div className="mx-auto grid h-full max-w-7xl min-h-0 gap-4 overflow-hidden px-4 py-3 lg:grid-cols-12">
        <InterviewOrbPanel
          mode={mode}
          currentIndex={currentIndex}
          isTimedSession={isTimedSession}
          sessionRemainingMs={sessionRemainingMs}
          countdownStyle={countdownStyle}
          presenceState={presenceState}
          orbScale={orbScale}
          audioLevel={audioLevel}
          isListening={isListening}
          subtitle={subtitle}
          interviewerBridge={interviewerBridge}
          ttsSupported={ttsSupported}
          availableVoices={availableVoices}
          selectedVoiceURI={selectedVoiceURI}
          onSelectVoice={setSelectedVoiceURI}
          ttsRate={ttsRate}
          onSelectRate={setTtsRate}
          isTtsMuted={isTtsMuted}
          onToggleMute={toggleTtsMute}
          hasStarted={hasStarted}
          isIntroPhase={isIntroPhase}
          currentQuestionText={currentQuestionText}
          onReplay={() => {
            setReplayState((prev) => ({
              index: currentIndex,
              count: (prev.index === currentIndex ? prev.count : 0) + 1,
            }));
            speakText(currentQuestionText, { force: true });
          }}
          micError={micError}
          micSupported={micSupported}
        />

        <div className="flex h-full min-h-0 flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/90 lg:col-span-8">
          {!hasStarted ? (
            <div className="flex flex-1 flex-col justify-center rounded-2xl border border-slate-200 bg-slate-50 p-6 dark:border-slate-800 dark:bg-slate-950/60">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-500">
                Conversational Interview Studio
              </p>
              <h2 className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">
                {mode} Placement Round
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600 dark:text-slate-400">
                The AI interviewer will ask one question at a time, react naturally to your points, and adapt follow-ups dynamically. There are no per-question countdowns—respond at your own pace.
              </p>

              {error && (
                <div className="mt-4 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300">
                  {error}
                </div>
              )}

              <div>
                <button
                  onClick={beginInterview}
                  className="mt-5 inline-flex items-center justify-center rounded-2xl bg-gradient-to-r from-emerald-500 to-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg transition hover:opacity-95"
                >
                  Begin Interview
                </button>
              </div>
            </div>
          ) : (
            <AnswerComposer
              isIntroPhase={isIntroPhase}
              currentQuestion={currentQuestion}
              currentQuestionText={currentQuestionText}
              activeCitationQuote={activeCitationQuote}
              onToggleCitation={(quote) =>
                setCitationState((prev) => ({
                  index: currentIndex,
                  quote: prev.index === currentIndex && prev.quote === quote ? "" : quote,
                }))
              }
              answer={answer}
              onChangeAnswer={(val) => {
                setAnswer(val);
                if (error) setError("");
              }}
              wordCount={wordCount}
              isSubmitting={isSubmitting}
              isFinishing={isFinishing}
              isTechOrMixed={isTechOrMixed}
              showScratchpad={showScratchpad}
              onToggleScratchpad={() => setShowScratchpad((prev) => !prev)}
              scratchpadText={scratchpadText}
              onChangeScratchpad={setScratchpadText}
              isListening={isListening}
              interimTranscript={interimTranscript}
              coachingReminder={coachingReminder}
              nudgeMessage={nudgeMessage}
              error={error}
              micSupported={micSupported}
              isMicOn={isMicOn}
              audioLevel={audioLevel}
              onToggleMic={toggleMic}
              onOpenEndModal={() => {
                stopMic();
                cancelSpeech();
                setEndModalOpen(true);
              }}
              onSubmitAnswer={submitAnswer}
            />
          )}
        </div>
      </div>

      <EndSessionModal
        open={endModalOpen}
        isFinishing={isFinishing}
        isSubmitting={isSubmitting}
        hasDraft={hasDraft}
        answeredCount={answeredCount}
        onSubmitDraftAndFinish={handleSubmitDraftAndFinish}
        onFinishInterview={finishInterview}
        onClose={() => setEndModalOpen(false)}
        onExitDashboard={() => {
          sessionStorage.removeItem("prepnexa_live_interview_id");
          navigate("/");
        }}
      />
    </div>
  );
}

export default Step2Interview;
