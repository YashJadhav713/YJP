import { useEffect } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

export interface LightboxPayload {
  imageUrl: string;
  title: string;
  subtitle?: string;
  description?: string;
  badge?: string;
  ctaLabel?: string;
  onCta?: () => void;
  onPrev?: () => void;
  onNext?: () => void;
}

interface LightboxProps {
  item: LightboxPayload | null;
  onClose: () => void;
}

export default function Lightbox({ item, onClose }: LightboxProps) {
  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && item.onPrev) item.onPrev();
      if (e.key === "ArrowRight" && item.onNext) item.onNext();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [item, onClose]);

  if (!item) return null;

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={item.title}>
      <div className="lightbox-panel" onClick={(e) => e.stopPropagation()}>
        <div className="lightbox-stage">
          {item.onPrev && (
            <button
              type="button"
              className="icon-btn"
              onClick={item.onPrev}
              aria-label="Previous"
              style={{ position: "absolute", left: "1rem", top: "50%", transform: "translateY(-50%)", zIndex: 2 }}
            >
              <ChevronLeft size={20} />
            </button>
          )}
          <img src={item.imageUrl} alt={item.title} />
          {item.onNext && (
            <button
              type="button"
              className="icon-btn"
              onClick={item.onNext}
              aria-label="Next"
              style={{ position: "absolute", right: "1rem", top: "50%", transform: "translateY(-50%)", zIndex: 2 }}
            >
              <ChevronRight size={20} />
            </button>
          )}
        </div>

        <div className="lightbox-side">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.75rem" }}>
            {item.badge ? (
              <span className="eyebrow" style={{ marginBottom: 0 }}>
                {item.badge}
              </span>
            ) : (
              <span />
            )}
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Close preview">
              <X size={18} />
            </button>
          </div>

          <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.55rem", margin: 0, lineHeight: 1.2 }}>
            {item.title}
          </h2>
          {item.subtitle && (
            <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.82rem", color: "var(--gold)" }}>
              {item.subtitle}
            </div>
          )}
          {item.description && <p style={{ color: "var(--text-muted)", fontSize: "0.94rem", margin: 0 }}>{item.description}</p>}

          <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: "0.6rem" }}>
            {item.ctaLabel && item.onCta && (
              <button type="button" className="btn btn-gold" onClick={item.onCta}>
                {item.ctaLabel}
              </button>
            )}
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
              Close Preview
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
