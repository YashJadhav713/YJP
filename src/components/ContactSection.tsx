import { useState, type FormEvent } from "react";
import { CheckCircle2, Mail, MapPin, MessageCircle, Phone, Send } from "lucide-react";
import { submitMessage } from "../lib/api";
import type { ProfileData } from "../types";

interface ContactSectionProps {
  profile: ProfileData;
}

export default function ContactSection({ profile }: ContactSectionProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setStatus(null);
    try {
      await submitMessage({ name, email, phone: phone || undefined, subject, message });
      setStatus({ type: "success", text: "Message saved! Yash will reply to you shortly." });
      setName("");
      setEmail("");
      setPhone("");
      setSubject("");
      setMessage("");
    } catch (err) {
      setStatus({ type: "error", text: err instanceof Error ? err.message : "Could not send message." });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section id="contact" className="section">
      <div className="container">
        <div className="section-header">
          <div className="eyebrow">Contact</div>
          <h2 className="section-title">
            Let&apos;s build or <span className="gold-text">draw something</span> memorable
          </h2>
          <p className="section-subtitle">
            Have a question, collaboration idea, or custom requirement? Send a direct message stored securely for Yash.
          </p>
        </div>

        <div className="contact-grid">
          <div className="card contact-info">
            <a href={profile.socials.maps} target="_blank" rel="noopener noreferrer" className="contact-row">
              <div className="contact-icon">
                <MapPin size={20} />
              </div>
              <div>
                <div style={{ fontSize: "0.75rem", color: "var(--text-soft)" }}>Location</div>
                <div style={{ fontWeight: 600 }}>{profile.location}</div>
              </div>
            </a>

            <a href={`tel:${profile.phoneRaw}`} className="contact-row">
              <div className="contact-icon">
                <Phone size={20} />
              </div>
              <div>
                <div style={{ fontSize: "0.75rem", color: "var(--text-soft)" }}>Phone</div>
                <div style={{ fontWeight: 600 }}>{profile.phone}</div>
              </div>
            </a>

            <a href={`https://wa.me/91${profile.phoneRaw}`} target="_blank" rel="noopener noreferrer" className="contact-row">
              <div className="contact-icon">
                <MessageCircle size={20} />
              </div>
              <div>
                <div style={{ fontSize: "0.75rem", color: "var(--text-soft)" }}>WhatsApp</div>
                <div style={{ fontWeight: 600 }}>Chat directly with Yash</div>
              </div>
            </a>

            <a href={`mailto:${profile.email}`} className="contact-row">
              <div className="contact-icon">
                <Mail size={20} />
              </div>
              <div>
                <div style={{ fontSize: "0.75rem", color: "var(--text-soft)" }}>Email</div>
                <div style={{ fontWeight: 600 }}>{profile.email}</div>
              </div>
            </a>

            <div className="social-row">
              <a href={profile.socials.linkedin} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">
                LinkedIn
              </a>
              <a href={profile.socials.github} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">
                GitHub
              </a>
              <a href={profile.socials.instagram} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">
                Instagram
              </a>
              <a href={profile.socials.pinterest} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">
                Pinterest
              </a>
            </div>
          </div>

          <form className="card contact-form-card" onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="c-name">Full Name *</label>
                <input
                  id="c-name"
                  className="input"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                />
              </div>
              <div className="field">
                <label htmlFor="c-email">Email *</label>
                <input
                  id="c-email"
                  type="email"
                  className="input"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>
              <div className="field">
                <label htmlFor="c-phone">Phone / WhatsApp</label>
                <input
                  id="c-phone"
                  className="input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 ..."
                />
              </div>
              <div className="field">
                <label htmlFor="c-subject">Subject *</label>
                <input
                  id="c-subject"
                  className="input"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Sketch commission / Web project"
                />
              </div>
              <div className="field full">
                <label htmlFor="c-msg">Message *</label>
                <textarea
                  id="c-msg"
                  className="textarea"
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell me a little about what you're looking for..."
                />
              </div>
            </div>

            {status && (
              <div className={`alert ${status.type === "success" ? "alert-success" : "alert-error"}`} style={{ marginTop: "1rem" }}>
                {status.type === "success" && <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: 2 }} />}
                <span>{status.text}</span>
              </div>
            )}

            <button type="submit" className="btn btn-gold" disabled={submitting} style={{ marginTop: "1.2rem", width: "100%" }}>
              <Send size={16} />
              <span>{submitting ? "Sending..." : "Send Message"}</span>
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
