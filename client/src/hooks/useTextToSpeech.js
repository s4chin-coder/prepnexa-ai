import { useCallback, useEffect, useRef, useState } from "react";

const PREFERRED_VOICE_PATTERNS = [
  "microsoft aria online (natural)",
  "microsoft jenny online (natural)",
  "google uk english female",
  "google us english",
  "samantha",
  "natural",
  "neural",
];

function stripMarkdownForSpeech(text = "") {
  return String(text || "")
    .replace(/```[\s\S]*?```/g, " code snippet ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*[-*•]\s+/gm, "")
    .replace(/[_~>#]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function rankVoice(voice) {
  const name = (voice?.name || "").toLowerCase();
  const lang = (voice?.lang || "").toLowerCase();
  if (!lang.startsWith("en")) return -1;

  for (let i = 0; i < PREFERRED_VOICE_PATTERNS.length; i += 1) {
    if (name.includes(PREFERRED_VOICE_PATTERNS[i])) {
      return 100 - i;
    }
  }
  return lang === "en-us" || lang === "en-gb" ? 20 : 10;
}

export function useTextToSpeech({ onSpeechStart } = {}) {
  const [ttsSupported] = useState(() => {
    if (typeof window === "undefined") return false;
    return "speechSynthesis" in window;
  });
  const [isTtsMuted, setIsTtsMuted] = useState(false);
  const [isAIPlaying, setIsAIPlaying] = useState(false);
  const [ttsRate, setTtsRate] = useState(1.0);
  const [availableVoices, setAvailableVoices] = useState([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState("");
  const [subtitle, setSubtitle] = useState("");

  const isTtsMutedRef = useRef(false);
  const ttsRateRef = useRef(1.0);
  const selectedVoiceRef = useRef(null);
  const onSpeechStartRef = useRef(onSpeechStart);

  useEffect(() => {
    onSpeechStartRef.current = onSpeechStart;
  }, [onSpeechStart]);

  useEffect(() => {
    isTtsMutedRef.current = isTtsMuted;
  }, [isTtsMuted]);

  useEffect(() => {
    ttsRateRef.current = ttsRate;
  }, [ttsRate]);

  useEffect(() => {
    selectedVoiceRef.current =
      availableVoices.find((v) => v.voiceURI === selectedVoiceURI) ||
      availableVoices[0] ||
      null;
  }, [availableVoices, selectedVoiceURI]);

  useEffect(() => {
    if (!ttsSupported || !window.speechSynthesis) return;

    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices() || [];
      if (!voices.length) return;

      const englishVoices = voices
        .filter((v) => (v.lang || "").toLowerCase().startsWith("en"))
        .sort((a, b) => rankVoice(b) - rankVoice(a));

      const ranked = englishVoices.length > 0 ? englishVoices : voices;
      setAvailableVoices(ranked.slice(0, 12));
      setSelectedVoiceURI((prev) => prev || ranked[0]?.voiceURI || "");
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;

    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, [ttsSupported]);

  const cancelSpeech = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speechSynthesis cancel errors
      }
    }
    setIsAIPlaying(false);
    setSubtitle("");
  }, []);

  const speakText = useCallback(
    (rawText, { force = false } = {}) => {
      const cleanText = stripMarkdownForSpeech(rawText);
      return new Promise((resolve) => {
        if (
          !cleanText ||
          !ttsSupported ||
          !window.speechSynthesis ||
          (isTtsMutedRef.current && !force)
        ) {
          resolve();
          return;
        }

        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }

        const utterance = new SpeechSynthesisUtterance(cleanText);
        const voice = selectedVoiceRef.current;
        if (voice) utterance.voice = voice;
        utterance.lang = voice?.lang || "en-US";
        utterance.rate = ttsRateRef.current || 1.0;
        utterance.pitch = 1;
        utterance.volume = 1;

        let settled = false;
        let fallbackId = null;
        let startGuardId = null;

        const finishSpeaking = () => {
          setIsAIPlaying(false);
          setSubtitle("");
        };

        const settle = () => {
          if (settled) return;
          settled = true;
          if (fallbackId) clearTimeout(fallbackId);
          if (startGuardId) clearTimeout(startGuardId);
          resolve();
        };

        utterance.onstart = () => {
          if (startGuardId) {
            clearTimeout(startGuardId);
            startGuardId = null;
          }
          setIsAIPlaying(true);
          onSpeechStartRef.current?.();
          setSubtitle(cleanText);
        };

        utterance.onend = () => {
          finishSpeaking();
          setTimeout(settle, 150);
        };

        utterance.onerror = () => {
          finishSpeaking();
          settle();
        };

        try {
          setTimeout(() => {
            try {
              window.speechSynthesis.speak(utterance);
              // Guard against silent Chrome SpeechSynthesis hangs where onstart never fires
              startGuardId = setTimeout(() => {
                if (!settled) {
                  try {
                    window.speechSynthesis.cancel();
                  } catch {
                    // Ignore
                  }
                  finishSpeaking();
                  settle();
                }
              }, 2500);
              const estimatedMs = Math.min(20000, cleanText.length * 85 + 4500);
              fallbackId = setTimeout(() => {
                try {
                  window.speechSynthesis.cancel();
                } catch {
                  // Ignore
                }
                finishSpeaking();
                settle();
              }, estimatedMs);
            } catch {
              settle();
            }
          }, 60);
        } catch {
          settle();
        }
      });
    },
    [ttsSupported]
  );

  const toggleTtsMute = useCallback(() => {
    setIsTtsMuted((prev) => {
      const next = !prev;
      if (next) cancelSpeech();
      return next;
    });
  }, [cancelSpeech]);

  return {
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
  };
}
