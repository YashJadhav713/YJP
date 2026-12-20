import { ExternalLink, Github, Layers, Sparkles } from "lucide-react";
import type { ApplicationItem } from "../types";

interface ApplicationsSectionProps {
  applications: ApplicationItem[];
  onOrderWebsite: () => void;
}

function statusClass(status: string): string {
  if (status === "Live") return "status-live";
  if (status === "In Progress") return "status-progress";
  return "status-prototype";
}

export default function ApplicationsSection({ applications, onOrderWebsite }: ApplicationsSectionProps) {
  return (
    <section id="applications" className="section">
      <div className="container">
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "flex-end",
            justifyContent: "space-between",
            gap: "1.25rem",
            marginBottom: "2.4rem",
          }}
        >
          <div className="section-header" style={{ marginBottom: 0 }}>
            <div className="eyebrow">
              <Layers size={13} />
              <span>My Applications</span>
            </div>
            <h2 className="section-title">
              Software &amp; <span className="gold-text">web applications</span>
            </h2>
            <p className="section-subtitle">
              Full-stack builds, REST APIs, and responsive dashboards — managed dynamically with live links and uploaded
              screenshots from the Admin Panel.
            </p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onOrderWebsite}>
            <Sparkles size={15} />
            <span>Build Your App With Me</span>
          </button>
        </div>

        <div className="apps-grid">
          {applications.map((app) => (
            <article key={app.id} className="card app-card">
              <div className="app-preview">
                {app.image_url ? (
                  <img src={app.image_url} alt={app.title} loading="lazy" />
                ) : (
                  <div className="app-placeholder-art">
                    <div className="app-placeholder-icon">
                      <Layers size={24} />
                    </div>
                    <div style={{ fontFamily: "var(--font-display)", fontWeight: 600, color: "#e4e4e7", fontSize: "0.95rem" }}>
                      {app.title}
                    </div>
                    <div style={{ fontSize: "0.75rem", color: "var(--text-soft)", marginTop: 4 }}>
                      Upload screenshot via Admin Panel
                    </div>
                  </div>
                )}
                <span className={`app-status-badge ${statusClass(app.status)}`}>{app.status}</span>
              </div>

              <div className="app-body">
                <h3 className="app-title">{app.title}</h3>
                <p className="app-desc">{app.description}</p>

                <div className="chip-wrap">
                  {(app.tech_stack || []).map((tech) => (
                    <span key={tech} className="chip">
                      {tech}
                    </span>
                  ))}
                </div>

                <div className="app-actions">
                  {app.app_url ? (
                    <a
                      href={app.app_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-gold btn-sm"
                    >
                      <span>Open App</span>
                      <ExternalLink size={14} />
                    </a>
                  ) : (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={onOrderWebsite}>
                      Request Demo
                    </button>
                  )}

                  {app.repo_url && (
                    <a
                      href={app.repo_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-ghost btn-sm"
                    >
                      <Github size={14} />
                      <span>Code</span>
                    </a>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
