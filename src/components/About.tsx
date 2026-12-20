import { Award, Download, Eye, GraduationCap } from "lucide-react";
import { SKILL_GROUPS } from "../data/seed";
import type { ProfileData } from "../types";

interface AboutProps {
  profile: ProfileData;
  onViewResume: () => void;
}

export default function About({ profile, onViewResume }: AboutProps) {
  return (
    <section id="about" className="section">
      <div className="container">
        <div className="section-header">
          <div className="eyebrow">About &amp; Credentials</div>
          <h2 className="section-title">
            Engineering rigor meets <span className="gold-text">artistic craft</span>
          </h2>
          <p className="section-subtitle">
            B.E. Computer Engineering graduate specializing in responsive frontends, ASP.NET Core Web APIs, SQL
            databases, and commission-grade graphite portraiture.
          </p>
        </div>

        <div className="about-grid">
          <div className="card about-bio">
            <h3 style={{ fontFamily: "var(--font-display)", margin: "0 0 1rem", fontSize: "1.35rem" }}>
              {profile.fullName}
            </h3>
            <p>
              Based in Nandgaon, Nashik, Maharashtra, I graduated with a B.E. in Computer Engineering from SNJB&apos;s Late
              Sau K.B. Jain College of Engineering (2024) and completed intensive Full-Stack .NET training at CIIT
              Institute, Pune.
            </p>
            <p>
              I focus on designing clean, intuitive user interfaces paired with reliable RESTful APIs and relational SQL
              databases — and alongside software engineering, I create realistic hand-drawn pencil portraits,
              devotional artwork, and anime illustrations for clients across India.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.7rem", margin: "1.35rem 0 1.65rem" }}>
              {profile.education.map((ed) => (
                <div
                  key={ed.degree}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "0.75rem",
                    padding: "0.85rem 1rem",
                    borderRadius: "var(--radius-md)",
                    background: "rgba(255,255,255,0.03)",
                    border: "1px solid var(--border)",
                  }}
                >
                  <GraduationCap size={18} color="#e5be73" style={{ marginTop: 3, flexShrink: 0 }} />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: "0.94rem" }}>
                      {ed.degree} <span style={{ color: "var(--gold)", fontFamily: "var(--font-mono)", fontSize: "0.78rem" }}>· {ed.year}</span>
                    </div>
                    <div style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>{ed.institution}</div>
                  </div>
                </div>
              ))}
              {profile.certifications.map((cert) => (
                <div
                  key={cert}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.75rem",
                    padding: "0.85rem 1rem",
                    borderRadius: "var(--radius-md)",
                    background: "var(--gold-soft)",
                    border: "1px solid var(--gold-border)",
                  }}
                >
                  <Award size={18} color="#e5be73" style={{ flexShrink: 0 }} />
                  <div style={{ fontSize: "0.9rem", fontWeight: 600 }}>{cert}</div>
                </div>
              ))}
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
              <a href="/images/resume.jpg" download="Yash_Jadhav_Resume.jpg" className="btn btn-gold btn-sm">
                <Download size={16} />
                <span>Download Resume</span>
              </a>
              <button type="button" className="btn btn-ghost btn-sm" onClick={onViewResume}>
                <Eye size={16} />
                <span>Preview Resume</span>
              </button>
            </div>
          </div>

          <div className="timeline">
            {profile.experience.map((exp) => (
              <div key={exp.role} className="card timeline-item">
                <div className="timeline-meta">
                  <span className="timeline-role">{exp.role}</span>
                  <span className="timeline-period">{exp.period}</span>
                </div>
                <div className="timeline-org">{exp.org}</div>
                <ul className="timeline-list">
                  {exp.highlights.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="skills-grid">
          {SKILL_GROUPS.map((group) => (
            <div key={group.title} className="card skill-group">
              <h3>{group.title}</h3>
              <div className="chip-wrap">
                {group.items.map((item) => (
                  <span key={item} className="chip">
                    {item}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
