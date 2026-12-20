import { Award } from "lucide-react";
import type { PatentItem } from "../types";

interface PatentsSectionProps {
  patents: PatentItem[];
  onSelectPatent: (patent: PatentItem) => void;
}

export default function PatentsSection({ patents, onSelectPatent }: PatentsSectionProps) {
  return (
    <section id="patents" className="section">
      <div className="container">
        <div className="section-header">
          <div className="eyebrow">
            <Award size={13} />
            <span>Patents &amp; Recognition</span>
          </div>
          <h2 className="section-title">
            Registered <span className="gold-text">Design Patents</span>
          </h2>
          <p className="section-subtitle">
            Three official industrial design registrations granted by The Patent Office, Government of India. Click any
            certificate to inspect it closely.
          </p>
        </div>

        <div className="patents-grid">
          {patents.map((patent) => (
            <article
              key={patent.id}
              className="card patent-card"
              onClick={() => onSelectPatent(patent)}
              onKeyDown={(e) => e.key === "Enter" && onSelectPatent(patent)}
              tabIndex={0}
              role="button"
              aria-label={`View certificate for ${patent.title}`}
            >
              <div className="patent-img-wrap">
                <img src={patent.imageUrl} alt={`${patent.title} Design Certificate`} loading="lazy" />
              </div>
              <div className="patent-body">
                <div className="patent-id">
                  Design No. {patent.id} · {patent.classCode}
                </div>
                <h3 className="patent-title">{patent.title}</h3>
                <p className="patent-summary">{patent.summary}</p>
                <div style={{ marginTop: "0.75rem", fontSize: "0.76rem", color: "var(--text-soft)", fontFamily: "var(--font-mono)" }}>
                  Issued: {patent.issuedDate} · Serial #{patent.serialNo}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
