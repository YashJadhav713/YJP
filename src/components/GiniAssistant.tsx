import { useEffect, useRef, useState, type FormEvent } from "react";
import { Mic, MicOff, Send, Sparkles, Volume2, VolumeX, X } from "lucide-react";
import { askGini } from "../lib/api";
import { buildLocalGiniReply } from "../lib/giniFallback";
import {
  isAdminWakePhrase,
  isSpeechRecognitionSupported,
  speakAsGini,
  startVoiceCapture,
  stopGiniSpeech,
  type RecognitionHandle,
} from "../lib/voice";
import type { GiniAction, GiniMessage, PortfolioPayload } from "../types";

interface GiniAssistantProps {
  open: boolean;
  portfolio: PortfolioPayload;
  onToggle: (next: boolean) => void;
  onOpenAdmin: () => void;
  onNavigate: (section: string) => void;
  onBookOrder?: (planType: "sketch" | "website") => void;
  onOrderCreated?: () => void;
}

const WELCOME_TEXT =
  "Hi! I'm Gini, Yash Jadhav's AI voice assistant. Ask me about his sketches, applications, design patents, or pricing — and I can even arrange a call for your order.";

const QUICK_PROMPTS = [
  "Tell me about Yash",
  "Sketch pricing",
  "Show applications",
  "Design patents",
  "Arrange a call for a sketch",
];

function makeId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function GiniAssistant({
  open,
  portfolio,
  onToggle,
  onOpenAdmin,
  onNavigate,
  onBookOrder,
  onOrderCreated,
}: GiniAssistantProps) {
  const [messages, setMessages] = useState<GiniMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: WELCOME_TEXT,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    },
  ]);
  const [input, setInput] = useState("");
  const [interim, setInterim] = useState("");
  const [sending, setSending] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [aiStatus, setAiStatus] = useState<"unknown" | "gemini" | "local">("unknown");
  const recRef = useRef<RecognitionHandle | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, interim, open]);

  useEffect(() => {
    if (!open && listening) {
      recRef.current?.stop();
      setListening(false);
    }
  }, [open, listening]);

  // Warm up speechSynthesis voices on load
  useEffect(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
      const handler = () => window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = handler;
      return () => {
        window.speechSynthesis.onvoiceschanged = null;
      };
    }
  }, []);

  function replyAndSpeak(text: string, badge?: string) {
    const assistantMsg: GiniMessage = {
      id: makeId(),
      role: "assistant",
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      actionBadge: badge,
    };
    setMessages((prev) => [...prev, assistantMsg]);

    if (!voiceMuted) {
      speakAsGini(text, {
        onStart: () => setSpeaking(true),
        onEnd: () => setSpeaking(false),
      });
    }
  }

  function handleAction(action: GiniAction | null): string | undefined {
    if (!action) return undefined;
    if (action.type === "open_admin") {
      setTimeout(() => {
        onToggle(false);
        onOpenAdmin();
      }, 650);
      return "Opening Admin Panel";
    }
    if (action.type === "navigate") {
      onNavigate(action.section);
      return `Jumped to #${action.section}`;
    }
    if (action.type === "order_created") {
      onOrderCreated?.();
      return `Saved Ref: ${action.orderRef}`;
    }
    return undefined;
  }

  async function sendMessage(rawText: string) {
    const text = rawText.trim();
    if (!text || sending) return;

    setInput("");
    setInterim("");
    stopGiniSpeech();
    setSpeaking(false);

    const userMsg: GiniMessage = {
      id: makeId(),
      role: "user",
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const nextHistory = [...messages, userMsg]
      .filter((m) => m.id !== "welcome")
      .slice(-12)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);

    // Silent admin trigger — never advertised publicly in the UI
    if (isAdminWakePhrase(text)) {
      replyAndSpeak("Opening the portal. Please sign in to continue.", "Authentication Required");
      setTimeout(() => {
        onToggle(false);
        onOpenAdmin();
      }, 650);
      return;
    }

    setSending(true);
    try {
      const res = await askGini(text, nextHistory.slice(0, -1));
      setAiStatus(res.aiPowered ? "gemini" : "local");
      const badge = handleAction(res.action);
      replyAndSpeak(res.reply, badge);
    } catch {
      setAiStatus("local");
      const local = buildLocalGiniReply(text, portfolio);
      const badge = local.openOrderPlanType
        ? "Opening Order Form"
        : handleAction(local.action);
      replyAndSpeak(local.reply, badge);
      if (local.openOrderPlanType && onBookOrder) {
        const chosen = local.openOrderPlanType;
        setTimeout(() => {
          onToggle(false);
          onBookOrder(chosen);
        }, 900);
      }
    } finally {
      setSending(false);
    }
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    void sendMessage(input);
  }

  function toggleMic() {
    if (listening) {
      recRef.current?.stop();
      setListening(false);
      return;
    }
    if (!isSpeechRecognitionSupported()) {
      replyAndSpeak("Voice recognition works best in Chrome or Edge. You can type your message directly below!");
      return;
    }
    stopGiniSpeech();
    setSpeaking(false);
    setInterim("");
    setListening(true);

    const handle = startVoiceCapture({
      onInterim: (txt) => setInterim(txt),
      onFinal: (finalTxt) => {
        setListening(false);
        setInterim("");
        void sendMessage(finalTxt);
      },
      onError: (errMsg) => {
        setListening(false);
        setInterim("");
        replyAndSpeak(errMsg);
      },
      onEnd: () => setListening(false),
    });

    if (!handle) {
      setListening(false);
    } else {
      recRef.current = handle;
    }
  }

  function toggleMute() {
    setVoiceMuted((prev) => {
      const next = !prev;
      if (next) {
        stopGiniSpeech();
        setSpeaking(false);
      }
      return next;
    });
  }

  if (!open) {
    return (
      <button type="button" className="gini-fab" onClick={() => onToggle(true)} aria-label="Open Gini AI Voice Assistant">
        <span className="gini-orb">
          <span className="gini-orb-inner">
            <Sparkles size={13} color="#e5be73" />
          </span>
        </span>
        <span>Gini AI</span>
      </button>
    );
  }

  return (
    <aside className="gini-drawer" aria-label="Gini AI Voice Assistant">
      <div className="gini-header">
        <div style={{ display: "flex", alignItems: "center", gap: "0.7rem" }}>
          <span className="gini-orb" style={{ width: 38, height: 38 }}>
            <span className="gini-orb-inner" style={{ width: 30, height: 30 }}>
              <Sparkles size={14} color="#e5be73" />
            </span>
          </span>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontFamily: "var(--font-display)", fontWeight: 700 }}>
              <span>Gini</span>
              {speaking && (
                <span className="eq-bars" aria-label="Speaking">
                  <span />
                  <span />
                  <span />
                </span>
              )}
            </div>
            <div style={{ fontSize: "0.72rem", color: "var(--gini-light)" }}>
              {listening
                ? "Listening..."
                : sending
                  ? "Thinking..."
                  : aiStatus === "gemini"
                    ? "Gemini AI · Female Voice"
                    : "Yash's AI Voice Assistant"}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
          <button
            type="button"
            className="icon-btn"
            onClick={toggleMute}
            aria-label={voiceMuted ? "Unmute Gini voice" : "Mute Gini voice"}
            title={voiceMuted ? "Unmute voice" : "Mute voice"}
          >
            {voiceMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
          <button type="button" className="icon-btn" onClick={() => onToggle(false)} aria-label="Minimize Gini">
            <X size={17} />
          </button>
        </div>
      </div>

      <div className="gini-messages">
        {messages.map((m) => (
          <div key={m.id} className={`gini-bubble ${m.role}`}>
            <div>{m.text}</div>
            {m.actionBadge && <span className="gini-badge">{m.actionBadge}</span>}
          </div>
        ))}

        {interim && (
          <div className="gini-bubble user" style={{ opacity: 0.72, fontStyle: "italic" }}>
            {interim}…
          </div>
        )}

        {sending && (
          <div className="gini-bubble assistant" style={{ color: "var(--gini-light)" }}>
            Checking portfolio &amp; preparing reply…
          </div>
        )}

        <div ref={endRef} />
      </div>

      <div className="gini-quick-row">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            className="gini-quick-chip"
            onClick={() => void sendMessage(prompt)}
            disabled={sending}
          >
            {prompt}
          </button>
        ))}
      </div>

      <form className="gini-input-row" onSubmit={handleFormSubmit}>
        <button
          type="button"
          className={`gini-mic-btn ${listening ? "listening" : ""}`}
          onClick={toggleMic}
          aria-label={listening ? "Stop listening" : "Start voice command"}
          title="Speak to Gini"
        >
          {listening ? <MicOff size={18} /> : <Mic size={18} />}
        </button>

        <input
          className="input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={listening ? "Speak now..." : "Ask Gini about sketches, apps, or orders..."}
          style={{ borderRadius: "var(--radius-full)", padding: "0.68rem 1rem", fontSize: "0.86rem" }}
          disabled={sending}
        />

        <button
          type="submit"
          className="icon-btn"
          disabled={sending || !input.trim()}
          aria-label="Send message to Gini"
          style={{ background: "var(--gini)", borderColor: "var(--gini)", color: "#fff" }}
        >
          <Send size={16} />
        </button>
      </form>
    </aside>
  );
}
