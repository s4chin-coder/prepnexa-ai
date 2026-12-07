import { useCallback, useEffect, useRef, useState } from "react";

export function useSpeechRecognition({
  onTranscript,
  enabled = true,
  paused = false,
  expired = false,
} = {}) {
  const [isSupported] = useState(() => {
    if (typeof window === "undefined") return false;
    return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  });
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [audioLevel, setAudioLevel] = useState(0);
  const [micError, setMicError] = useState("");

  const recognitionRef = useRef(null);
  const onTranscriptRef = useRef(onTranscript);
  const shouldListenRef = useRef(false);

  const audioCtxRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  useEffect(() => {
    shouldListenRef.current = Boolean(enabled && !paused && !expired);
  }, [enabled, paused, expired]);

  const stopAudioMeter = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  const startAudioMeter = useCallback(async () => {
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      audioCtxRef.current
    ) {
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!shouldListenRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      streamRef.current = stream;
      const AudioContextCtor =
        window.AudioContext || window.webkitAudioContext;
      if (!AudioContextCtor) return;

      const ctx = new AudioContextCtor();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        if (!audioCtxRef.current || !shouldListenRef.current) return;
        analyser.getByteTimeDomainData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i += 1) {
          const val = (dataArray[i] - 128) / 128;
          sum += val * val;
        }
        const rms = Math.sqrt(sum / dataArray.length);
        const level = Math.min(100, Math.round(rms * 320));
        setAudioLevel(level);
        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
      setMicError("");
    } catch (err) {
      if (
        err?.name === "NotAllowedError" ||
        err?.name === "PermissionDeniedError"
      ) {
        setMicError("Microphone permission denied. Please allow mic access or type your response.");
      }
    }
  }, []);

  const stop = useCallback(() => {
    shouldListenRef.current = false;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
    }
    setIsListening(false);
    setInterimTranscript("");
    stopAudioMeter();
  }, [stopAudioMeter]);

  const abort = useCallback(() => {
    shouldListenRef.current = false;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore abort errors
      }
    }
    setIsListening(false);
    setInterimTranscript("");
    stopAudioMeter();
  }, [stopAudioMeter]);

  const start = useCallback(() => {
    if (!isSupported || !recognitionRef.current || !shouldListenRef.current) {
      return;
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore TTS cancel errors
      }
    }

    try {
      recognitionRef.current.start();
      setIsListening(true);
      setMicError("");
      startAudioMeter();
    } catch (err) {
      if (err?.name !== "InvalidStateError") {
        setIsListening(false);
      }
    }
  }, [isSupported, startAudioMeter]);

  useEffect(() => {
    if (!isSupported) return;

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.lang = "en-IN";
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let finalChunk = "";
      let liveInterim = "";

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const transcript = result?.[0]?.transcript || "";
        if (result.isFinal) {
          finalChunk += `${transcript} `;
        } else {
          liveInterim += transcript;
        }
      }

      setInterimTranscript(liveInterim.trim());

      const cleanFinal = finalChunk.trim();
      if (cleanFinal && typeof onTranscriptRef.current === "function") {
        onTranscriptRef.current(cleanFinal);
      }
    };

    recognition.onerror = (event) => {
      if (event?.error === "not-allowed" || event?.error === "service-not-allowed") {
        shouldListenRef.current = false;
        setMicError(
          "Microphone access blocked. Allow Microphone in your browser address bar, or type your answer below."
        );
        setIsListening(false);
      } else if (event?.error === "audio-capture") {
        shouldListenRef.current = false;
        setMicError(
          "No working microphone detected. Check your audio input device or type your answer below."
        );
        setIsListening(false);
      } else if (event?.error === "network") {
        setMicError(
          "Speech service unreachable (network error). You can continue typing your answer below."
        );
        setIsListening(false);
      }
    };

    recognition.onend = () => {
      setInterimTranscript("");
      if (shouldListenRef.current) {
        try {
          recognition.start();
          setIsListening(true);
        } catch (err) {
          if (err?.name !== "InvalidStateError") {
            setIsListening(false);
          }
        }
      } else {
        setIsListening(false);
      }
    };

    recognitionRef.current = recognition;

    return () => {
      shouldListenRef.current = false;
      try {
        recognition.stop();
        recognition.abort();
      } catch {
        // Ignore cleanup errors
      }
      recognitionRef.current = null;
      setIsListening(false);
      setInterimTranscript("");
      stopAudioMeter();
    };
  }, [isSupported, stopAudioMeter]);

  useEffect(() => {
    if (!isSupported) return;
    if (shouldListenRef.current) {
      start();
    } else {
      stop();
    }
  }, [enabled, paused, expired, isSupported, start, stop]);

  return {
    isSupported,
    isListening,
    interimTranscript,
    audioLevel,
    micError,
    start,
    stop,
    abort,
  };
}

export default useSpeechRecognition;
