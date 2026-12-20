import { useMemo, useState } from "react";
import { Maximize2, Palette } from "lucide-react";
import type { SketchItem } from "../types";

interface SketchesSectionProps {
  sketches: SketchItem[];
  onSelectSketch: (sketch: SketchItem) => void;
  onOrderSketch: (sketch?: SketchItem) => void;
}

export default function SketchesSection({ sketches, onSelectSketch, onOrderSketch }: SketchesSectionProps) {
  const [activeCategory, setActiveCategory] = useState("All");

  const categories = useMemo(() => {
    const uniq = Array.from(new Set(sketches.map((s) => s.category).filter(Boolean)));
    return ["All", ...uniq];
  }, [sketches]);

  const visible = useMemo(
    () => (activeCategory === "All" ? sketches : sketches.filter((s) => s.category === activeCategory)),
    [activeCategory, sketches]
  );

  return (
    <section id="sketches" className="section">
      <div className="container">
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "flex-end",
            justifyContent: "space-between",
            gap: "1.25rem",
            marginBottom: "2rem",
          }}
        >
          <div className="section-header" style={{ marginBottom: 0 }}>
            <div className="eyebrow">
              <Palette size={13} />
              <span>My Sketches</span>
            </div>
            <h2 className="section-title">
              Hand-drawn <span className="gold-text">graphite gallery</span>
            </h2>
            <p className="section-subtitle">
              Click any sketch to view it full-screen. Updated live from the Admin Panel — commission a custom portrait
              in A4 or A3 format.
            </p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => onOrderSketch()}>
            Commission Custom Sketch
          </button>
        </div>

        <div className="filter-bar" role="tablist" aria-label="Sketch categories">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={activeCategory === cat}
              className={`filter-pill ${activeCategory === cat ? "active" : ""}`}
              onClick={() => setActiveCategory(cat)}
            >
              {cat}
              {cat === "All" ? ` (${sketches.length})` : ` (${sketches.filter((s) => s.category === cat).length})`}
            </button>
          ))}
        </div>

        <div className="sketches-grid">
          {visible.map((sketch) => (
            <article
              key={sketch.id}
              className="sketch-card"
              onClick={() => onSelectSketch(sketch)}
              onKeyDown={(e) => e.key === "Enter" && onSelectSketch(sketch)}
              tabIndex={0}
              role="button"
              aria-label={`View ${sketch.title}`}
            >
              <div className="sketch-media">
                <img src={sketch.image_url} alt={sketch.title} loading="lazy" />
                <span className="sketch-cat-badge">{sketch.category}</span>
                <span
                  style={{
                    position: "absolute",
                    bottom: "0.75rem",
                    right: "0.75rem",
                    width: 34,
                    height: 34,
                    borderRadius: "50%",
                    background: "rgba(9,9,11,0.72)",
                    border: "1px solid rgba(255,255,255,0.18)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#fff",
                  }}
                >
                  <Maximize2 size={15} />
                </span>
              </div>
              <div className="sketch-body">
                <h3 className="sketch-title">{sketch.title}</h3>
                <div className="sketch-meta">
                  <span>{sketch.medium || "Pencil on Paper"}</span>
                  {sketch.price_label && <span className="sketch-price">{sketch.price_label}</span>}
                </div>
              </div>
            </article>
          ))}
        </div>

        {visible.length === 0 && (
          <div className="card" style={{ padding: "2.5rem", textAlign: "center", color: "var(--text-muted)" }}>
            No sketches in this category yet.
          </div>
        )}
      </div>
    </section>
  );
}
