import { Printer, X } from "lucide-react";
import { RESUME_PROJECTS } from "../data/seed";
import type { ProfileData } from "../types";

interface ResumeModalProps {
  open: boolean;
  profile: ProfileData;
  onClose: () => void;
}

export default function ResumeModal({ open, profile, onClose }: ResumeModalProps) {
  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Yash Jadhav Resume">
      <div
        className="modal-panel resume-print-sheet"
        style={{ width: "min(100%, 820px)", background: "#ffffff", color: "#18181b", padding: "2.25rem" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="no-print"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "0.75rem",
            marginBottom: "1.25rem",
            paddingBottom: "0.9rem",
            borderBottom: "1px solid #e4e4e7",
          }}
        >
          <strong style={{ fontSize: "0.92rem", color: "#3f3f46" }}>Resume Preview — Yash Jadhav</strong>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <button
              type="button"
              onClick={() => window.print()}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.45rem",
                padding: "0.5rem 1rem",
                borderRadius: "999px",
                border: "none",
                background: "#18181b",
                color: "#fff",
                fontSize: "0.82rem",
                fontWeight: 600,
              }}
            >
              <Printer size={15} />
              <span>Save as PDF / Print</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close resume"
              style={{
                width: 34,
                height: 34,
                borderRadius: "50%",
                border: "1px solid #d4d4d8",
                background: "#fff",
                color: "#18181b",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Header */}
        <header style={{ textAlign: "center", marginBottom: "1.5rem" }}>
          <h1 style={{ margin: 0, fontSize: "2rem", fontFamily: "Georgia, serif", color: "#0f172a" }}>
            {profile.brandName}
          </h1>
          <div style={{ fontSize: "0.84rem", color: "#334155", marginTop: "0.4rem" }}>
            {profile.phone} &nbsp;—&nbsp;{" "}
            <a href={`mailto:${profile.email}`} style={{ color: "#1d4ed8" }}>
              {profile.email}
            </a>{" "}
            &nbsp;—&nbsp;{" "}
            <a href={profile.socials.linkedin} target="_blank" rel="noopener noreferrer" style={{ color: "#1d4ed8" }}>
              LinkedIn
            </a>{" "}
            &nbsp;—&nbsp;{" "}
            <a href={profile.website} target="_blank" rel="noopener noreferrer" style={{ color: "#1d4ed8" }}>
              Portfolio
            </a>
          </div>
        </header>

        {/* Summary */}
        <section style={{ marginBottom: "1.2rem" }}>
          <h2 style={sectionHeadingStyle}>Professional Summary</h2>
          <p style={bodyTextStyle}>
            Computer Engineering graduate with strong expertise in C#, ASP.NET Core, MVC, and SQL Server. Experienced in
            building scalable REST APIs, implementing authentication systems, and developing full-stack web
            applications. Focused on performance optimization, clean architecture, and real-world problem solving.
          </p>
        </section>

        {/* Experience */}
        <section style={{ marginBottom: "1.2rem" }}>
          <h2 style={sectionHeadingStyle}>Experience</h2>
          {profile.experience.map((exp) => (
            <div key={exp.role} style={{ marginBottom: "0.85rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem", fontWeight: 700, fontSize: "0.92rem" }}>
                <span>
                  {exp.role} — {exp.org}
                </span>
                <span style={{ fontWeight: 400, color: "#475569", whiteSpace: "nowrap" }}>{exp.period}</span>
              </div>
              <ul style={listStyle}>
                {exp.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        {/* Projects */}
        <section style={{ marginBottom: "1.2rem" }}>
          <h2 style={sectionHeadingStyle}>Projects</h2>
          {RESUME_PROJECTS.map((proj) => (
            <div key={proj.title} style={{ marginBottom: "0.85rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem", fontWeight: 700, fontSize: "0.92rem" }}>
                <span>{proj.title}</span>
                <span style={{ fontWeight: 400, color: "#475569", whiteSpace: "nowrap" }}>{proj.period}</span>
              </div>
              <ul style={listStyle}>
                {proj.points.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        {/* Education */}
        <section style={{ marginBottom: "1.2rem" }}>
          <h2 style={sectionHeadingStyle}>Education</h2>
          {profile.education.map((ed) => (
            <div key={ed.degree} style={{ display: "flex", justifyContent: "space-between", gap: "1rem", marginBottom: "0.55rem" }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: "0.9rem" }}>{ed.degree}</div>
                <div style={{ fontSize: "0.84rem", color: "#475569" }}>{ed.institution}</div>
              </div>
              <span style={{ fontSize: "0.85rem", color: "#475569" }}>{ed.year}</span>
            </div>
          ))}
        </section>

        {/* Technical Skills */}
        <section style={{ marginBottom: "1.2rem" }}>
          <h2 style={sectionHeadingStyle}>Technical Skills</h2>
          <div style={{ ...bodyTextStyle, display: "flex", flexDirection: "column", gap: "0.3rem" }}>
            <div><strong>Frontend Technologies:</strong> HTML5, CSS3, JavaScript (ES6), Bootstrap, TailwindCSS, React</div>
            <div><strong>Backend Technologies:</strong> ASP.NET Core, ASP.NET MVC, Web API, Entity Framework Core</div>
            <div><strong>Programming Languages:</strong> C#, C++, SQL, JavaScript</div>
            <div><strong>Database:</strong> SQL Server</div>
            <div><strong>Tools &amp; Platforms:</strong> Git, GitHub, Postman, Swagger, Visual Studio</div>
            <div><strong>Design Tools:</strong> Figma, Canva, Adobe Photoshop</div>
            <div><strong>Core Concepts:</strong> Responsive Design, REST APIs, OOP, Authentication, Authorization, CRUD Operations</div>
          </div>
        </section>

        {/* Certification */}
        <section style={{ marginBottom: "1.2rem" }}>
          <h2 style={sectionHeadingStyle}>Certification</h2>
          <div style={bodyTextStyle}>
            <strong>Dot NET Full Stack Developer</strong> — CIIT Institute, Pune (2026)
          </div>
        </section>

        {/* Achievements */}
        <section>
          <h2 style={sectionHeadingStyle}>Achievements</h2>
          <ul style={listStyle}>
            <li>
              <strong>Patent – Spider Robot</strong>, Ministry of Commerce &amp; DIPP (Feb 2024) —{" "}
              <a href="/images/patent-robot.webp" target="_blank" rel="noopener noreferrer" style={{ color: "#1d4ed8" }}>
                View Certificate
              </a>
            </li>
            <li>
              <strong>Patent – Smart Hover Board</strong>, Ministry of Commerce &amp; DIPP (Nov 2024) —{" "}
              <a href="/images/patent-hoverboard.webp" target="_blank" rel="noopener noreferrer" style={{ color: "#1d4ed8" }}>
                View Certificate
              </a>
            </li>
            <li>
              <strong>Patent – Bird and Drone Deflector</strong>, Ministry of Commerce &amp; DIPP (Mar 2024) —{" "}
              <a href="/images/patent-bird-drone.webp" target="_blank" rel="noopener noreferrer" style={{ color: "#1d4ed8" }}>
                View Certificate
              </a>
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}

const sectionHeadingStyle = {
  fontSize: "1rem",
  fontFamily: "Georgia, serif",
  color: "#1e3a8a",
  margin: "0 0 0.5rem",
  paddingBottom: "0.2rem",
  borderBottom: "1.5px solid #cbd5e1",
};

const bodyTextStyle = {
  fontSize: "0.86rem",
  lineHeight: 1.55,
  color: "#27272a",
  margin: 0,
};

const listStyle = {
  margin: "0.3rem 0 0",
  paddingLeft: "1.2rem",
  fontSize: "0.85rem",
  lineHeight: 1.5,
  color: "#27272a",
};
