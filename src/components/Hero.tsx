import { ArrowRight, Award, Code2, Mic, Palette, Sparkles } from "lucide-react";

interface HeroProps {
  sketchCount: number;
  appCount: number;
  patentCount: number;
  onOrderClick: () => void;
  onOpenGini: () => void;
}

export default function Hero({ sketchCount, appCount, patentCount, onOrderClick, onOpenGini }: HeroProps) {
  return (
    <section id="home" className="hero">
      <div className="container">
        <div className="hero-grid">
          <div>
            <div className="eyebrow">
              <Sparkles size={13} />
              <span>Full-Stack .NET Developer · Sketch Artist · Innovator</span>
            </div>

            <h1 className="hero-title">
              Crafting digital apps &amp; <span className="gold-text">realistic art</span> with precision.
            </h1>

            <p className="hero-copy">
              I&apos;m <strong>Er. Yash Anil Jadhav</strong> — building responsive web applications, ASP.NET Core Web
              APIs, and hand-shaded graphite portraits from Nashik, India. Book a custom sketch or website directly, or
              chat with <strong>Gini</strong>, my AI voice assistant, to arrange a call.
            </p>

            <div className="hero-ctas">
              <button type="button" className="btn btn-gold" onClick={onOrderClick}>
                <span>Order Sketch or Website</span>
                <ArrowRight size={17} />
              </button>
              <a href="#sketches" className="btn btn-ghost">
                <Palette size={17} />
                <span>Explore Work</span>
              </a>
              <button type="button" className="btn btn-gini" onClick={onOpenGini}>
                <Mic size={16} />
                <span>Talk to Gini AI</span>
              </button>
            </div>

            <div className="hero-stats">
              <div className="stat-card">
                <div className="stat-value">{patentCount}</div>
                <div className="stat-label">Govt. Design Patents</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{sketchCount}+</div>
                <div className="stat-label">Curated Sketches</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{appCount}+</div>
                <div className="stat-label">Featured Apps</div>
              </div>
            </div>
          </div>

          <div className="hero-visual">
            <div style={{ position: "relative", width: "min(100%, 440px)" }}>
              <div className="hero-portrait-frame">
                <img src="/images/banner.webp" alt="" className="hero-banner-tint" aria-hidden="true" />
                <img
                  src="/images/yash-hero.png"
                  alt="Er. Yash Anil Jadhav portrait"
                  className="hero-portrait-img"
                />
              </div>

              <div className="hero-float-badge hero-float-top">
                <Award size={18} color="#e5be73" />
                <div>
                  <div style={{ fontWeight: 700, lineHeight: 1.15 }}>3x Patent Holder</div>
                  <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>Patent Office, India</div>
                </div>
              </div>

              <div className="hero-float-badge hero-float-bottom">
                <Code2 size={18} color="#38bdf8" />
                <div>
                  <div style={{ fontWeight: 700, lineHeight: 1.15 }}>.NET Full Stack</div>
                  <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>CIIT Pune Certified</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
