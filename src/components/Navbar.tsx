import { useState } from "react";
import { Menu, Mic, X } from "lucide-react";

interface NavbarProps {
  onOpenGini: () => void;
  onOrderClick: () => void;
}

const LINKS = [
  { href: "#home", label: "Home" },
  { href: "#about", label: "About" },
  { href: "#sketches", label: "Sketches" },
  { href: "#applications", label: "Applications" },
  { href: "#patents", label: "Patents" },
  { href: "#pricing", label: "Plans" },
  { href: "#contact", label: "Contact" },
];

export default function Navbar({ onOpenGini, onOrderClick }: NavbarProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="navbar-wrap">
      <div className="container">
        <nav className="navbar" aria-label="Primary navigation">
          <a href="#home" className="nav-brand">
            <img src="/images/yash-avatar.webp" alt="Yash Jadhav" className="nav-avatar" />
            <span>
              Yash <span className="gold-text">Jadhav</span>
            </span>
          </a>

          <div className="nav-links">
            {LINKS.map((l) => (
              <a key={l.href} href={l.href} className="nav-link">
                {l.label}
              </a>
            ))}
          </div>

          <div className="nav-actions">
            <button type="button" className="nav-gini-pill" onClick={onOpenGini} aria-label="Talk to Gini AI assistant">
              <span className="pulse-dot" />
              <Mic size={14} />
              <span>Ask Gini</span>
            </button>
            <button type="button" className="btn btn-gold btn-sm" onClick={onOrderClick} style={{ display: "inline-flex" }}>
              Order
            </button>
            <button
              type="button"
              className="icon-btn nav-mobile-toggle"
              onClick={() => setOpen((v) => !v)}
              aria-label="Toggle navigation menu"
            >
              {open ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </nav>

        {open && (
          <div className="mobile-menu">
            {LINKS.map((l) => (
              <a key={l.href} href={l.href} className="nav-link" onClick={() => setOpen(false)}>
                {l.label}
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
