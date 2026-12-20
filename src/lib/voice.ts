const PREFERRED_FEMALE_VOICES = [
  "neerja",
  "google uk english female",
  "microsoft aria",
  "microsoft zira",
  "microsoft jenny",
  "samantha",
  "victoria",
  "karen",
  "veena",
  "tessa",
  "moira",
  "fiona",
  "allison",
  "ava",
  "susan",
  "natasha",
  "libby",
  "sonia",
  "heera",
  "priya",
  "aria",
  "female",
];

const MALE_HINTS = ["david", "mark", "daniel", "george", "ravi", "prabhat", "guy", "alex", "fred", "thomas", "richard", "james", "male"];

export function pickFemaleVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const lower = (v: SpeechSynthesisVoice) => v.name.toLowerCase();
  const isEnglish = (v: SpeechSynthesisVoice) => v.lang.toLowerCase().startsWith("en");

  for (const hint of PREFERRED_FEMALE_VOICES) {
    const match = voices.find((v) => isEnglish(v) && lower(v).includes(hint));
    if (match) return match;
  }

  const nonMaleEn = voices.find(
    (v) => isEnglish(v) && !MALE_HINTS.some((m) => lower(v).includes(m))
  );
  if (nonMaleEn) return nonMaleEn;

  return voices.find(isEnglish) || voices[0] || null;
}

export function speakAsGini(
  text: string,
  callbacks?: { onStart?: () => void; onEnd?: () => void }
): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    callbacks?.onEnd?.();
    return;
  }
  const synth = window.speechSynthesis;
  synth.cancel();

  const clean = text.replace(/[*_`#]+/g, "").replace(/\s+/g, " ").trim();
  if (!clean) {
    callbacks?.onEnd?.();
    return;
  }

  const utter = new SpeechSynthesisUtterance(clean);
  const voice = pickFemaleVoice();
  if (voice) {
    utter.voice = voice;
    utter.lang = voice.lang;
  } else {
    utter.lang = "en-IN";
  }
  utter.rate = 0.99;
  utter.pitch = 1.07;

  utter.onstart = () => callbacks?.onStart?.();
  utter.onend = () => callbacks?.onEnd?.();
  utter.onerror = () => callbacks?.onEnd?.();

  synth.speak(utter);
}

export function stopGiniSpeech(): void {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

export function isAdminWakePhrase(raw: string): boolean {
  const norm = raw
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const adminIntent = /\b(open|show|launch|go to|enter|access|load)\b.*\badmin\b/.test(norm);
  const directPhrase =
    norm.includes("admin panel") ||
    norm.includes("admin page") ||
    norm.includes("admin dashboard");
  const wakeAlias =
    /\b(gini|genie|ginny|jeanie|jeannie|jini|jiny)\b/.test(norm) &&
    norm.includes("admin");

  return adminIntent || directPhrase || wakeAlias;
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as unknown as {
    SpeechRecognition?: unknown;
    webkitSpeechRecognition?: unknown;
  };
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export interface RecognitionHandle {
  stop: () => void;
}

export function startVoiceCapture(handlers: {
  onInterim?: (text: string) => void;
  onFinal: (text: string) => void;
  onError?: (msg: string) => void;
  onEnd?: () => void;
}): RecognitionHandle | null {
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecInstance;
    webkitSpeechRecognition?: new () => SpeechRecInstance;
  };
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Ctor) {
    handlers.onError?.("Voice input isn't supported in this browser. Try Chrome or Edge, or type below.");
    return null;
  }

  const recognition = new Ctor();
  recognition.lang = "en-IN";
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.maxAlternatives = 1;

  let finalText = "";

  recognition.onresult = (event) => {
    let interim = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      const transcript = result[0]?.transcript || "";
      if (result.isFinal) {
        finalText += transcript;
      } else {
        interim += transcript;
      }
    }
    if (interim) handlers.onInterim?.(interim);
  };

  recognition.onerror = (event) => {
    if (event.error === "no-speech") {
      handlers.onError?.("I didn't hear anything. Tap the mic and try again.");
    } else if (event.error === "not-allowed" || event.error === "service-not-allowed") {
      handlers.onError?.("Microphone permission was blocked. Please allow mic access or type your message.");
    } else if (event.error !== "aborted") {
      handlers.onError?.("Voice capture stopped unexpectedly. Please try again.");
    }
  };

  recognition.onend = () => {
    const trimmed = finalText.trim();
    if (trimmed) {
      handlers.onFinal(trimmed);
    }
    handlers.onEnd?.();
  };

  try {
    recognition.start();
  } catch {
    handlers.onError?.("Couldn't start microphone. Please try again.");
    return null;
  }

  return {
    stop: () => {
      try {
        recognition.stop();
      } catch {
        // ignore
      }
    },
  };
}

interface SpeechRecInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((ev: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}
