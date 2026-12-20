import { useCallback, useEffect, useState } from "react";
import { handleAuthCallback, type CallbackResult } from "@netlify/identity";
import { SEED_PORTFOLIO } from "./data/seed";
import { fetchPortfolio } from "./lib/api";
import type { PatentItem, PlanItem, PortfolioPayload, SketchItem } from "./types";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import About from "./components/About";
import SketchesSection from "./components/SketchesSection";
import ApplicationsSection from "./components/ApplicationsSection";
import PatentsSection from "./components/PatentsSection";
import PricingSection from "./components/PricingSection";
import ContactSection from "./components/ContactSection";
import Footer from "./components/Footer";
import OrderModal from "./components/OrderModal";
import Lightbox, { type LightboxPayload } from "./components/Lightbox";
import GiniAssistant from "./components/GiniAssistant";
import AdminPanel from "./components/AdminPanel";

export default function App() {
  const [portfolio, setPortfolio] = useState<PortfolioPayload>(SEED_PORTFOLIO);
  const [adminOpen, setAdminOpen] = useState(() =>
    typeof window !== "undefined" ? window.location.pathname.startsWith("/admin") : false
  );
  const [authCallbackResult, setAuthCallbackResult] = useState<CallbackResult | null>(null);
  const [giniOpen, setGiniOpen] = useState(false);

  const [orderOpen, setOrderOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<PlanItem | null>(null);
  const [orderNote, setOrderNote] = useState("");
  const [lightbox, setLightbox] = useState<LightboxPayload | null>(null);

  const loadPortfolio = useCallback(async () => {
    try {
      const live = await fetchPortfolio();
      if (live?.sketches?.length || live?.applications?.length) {
        setPortfolio(live);
      }
    } catch {
      // Keep bundled seed data seamlessly on static/local preview without DB
    }
  }, []);

  // Process Netlify Identity URL hash tokens on page load (required for invites, OAuth, recovery, confirmations)
  useEffect(() => {
    let active = true;
    handleAuthCallback()
      .then((res) => {
        if (!active || !res) return;
        setAuthCallbackResult(res);
        setAdminOpen(true);
      })
      .catch(() => {
        // Ignore when Identity isn't configured (e.g. localhost)
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    void loadPortfolio();
  }, [loadPortfolio]);

  useEffect(() => {
    const onPopState = () => {
      setAdminOpen(window.location.pathname.startsWith("/admin"));
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  function openAdminPanel() {
    setAdminOpen(true);
    if (typeof window !== "undefined" && !window.location.pathname.startsWith("/admin")) {
      window.history.pushState({}, "", "/admin");
    }
  }

  function closeAdminPanel() {
    setAdminOpen(false);
    if (typeof window !== "undefined" && window.location.pathname.startsWith("/admin")) {
      window.history.pushState({}, "", "/");
    }
  }

  function navigateToSection(sectionId: string) {
    closeAdminPanel();
    setTimeout(() => {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: "smooth" });
    }, 60);
  }

  function openOrderWithPlan(plan?: PlanItem | null, note?: string) {
    setSelectedPlan(plan ?? null);
    setOrderNote(note ?? "");
    setOrderOpen(true);
  }

  function openSketchLightbox(sketch: SketchItem) {
    const idx = portfolio.sketches.findIndex((s) => s.id === sketch.id);
    const goTo = (nextIdx: number) => {
      const wrapped = (nextIdx + portfolio.sketches.length) % portfolio.sketches.length;
      const target = portfolio.sketches[wrapped];
      if (target) openSketchLightbox(target);
    };

    setLightbox({
      imageUrl: sketch.image_url,
      title: sketch.title,
      badge: sketch.category,
      subtitle: [sketch.medium, sketch.price_label].filter(Boolean).join(" · "),
      description: sketch.description || undefined,
      ctaLabel: "Order Similar Sketch",
      onCta: () => {
        setLightbox(null);
        const sketchPlan = portfolio.plans.find((p) => p.planType === "sketch") || null;
        openOrderWithPlan(sketchPlan, `Interested in a sketch similar to "${sketch.title}".`);
      },
      onPrev: portfolio.sketches.length > 1 ? () => goTo(idx - 1) : undefined,
      onNext: portfolio.sketches.length > 1 ? () => goTo(idx + 1) : undefined,
    });
  }

  function openPatentLightbox(patent: PatentItem) {
    setLightbox({
      imageUrl: patent.imageUrl,
      title: patent.title,
      badge: "Design Patent",
      subtitle: `Design No. ${patent.id} · ${patent.classCode} · Issued ${patent.issuedDate}`,
      description: patent.summary,
    });
  }

  function openResumePreview() {
    setLightbox({
      imageUrl: "/images/resume.jpg",
      title: "Yash Jadhav — Resume",
      badge: "CV Preview",
      subtitle: "B.E. Computer Engineering · .NET Full Stack Developer",
      ctaLabel: "Download Resume JPG",
      onCta: () => {
        const a = document.createElement("a");
        a.href = "/images/resume.jpg";
        a.download = "Yash_Jadhav_Resume.jpg";
        a.click();
      },
    });
  }

  if (adminOpen) {
    return (
      <AdminPanel
        authCallbackResult={authCallbackResult}
        onClearCallback={() => setAuthCallbackResult(null)}
        onClose={closeAdminPanel}
        onPortfolioChanged={() => void loadPortfolio()}
      />
    );
  }

  return (
    <>
      <Navbar onOpenGini={() => setGiniOpen(true)} onOrderClick={() => openOrderWithPlan(null)} />

      <main>
        <Hero
          sketchCount={portfolio.sketches.length}
          appCount={portfolio.applications.length}
          patentCount={portfolio.patents.length}
          onOrderClick={() => openOrderWithPlan(null)}
          onOpenGini={() => setGiniOpen(true)}
        />

        <About profile={portfolio.profile} onViewResume={openResumePreview} />

        <SketchesSection
          sketches={portfolio.sketches}
          onSelectSketch={openSketchLightbox}
          onOrderSketch={(sk) =>
            openOrderWithPlan(
              portfolio.plans.find((p) => p.planType === "sketch") || null,
              sk ? `Similar to "${sk.title}"` : ""
            )
          }
        />

        <ApplicationsSection
          applications={portfolio.applications}
          onOrderWebsite={() =>
            openOrderWithPlan(portfolio.plans.find((p) => p.planType === "website") || null)
          }
        />

        <PatentsSection patents={portfolio.patents} onSelectPatent={openPatentLightbox} />

        <PricingSection
          plans={portfolio.plans}
          onChoosePlan={(plan) => openOrderWithPlan(plan)}
          onOpenGini={() => setGiniOpen(true)}
        />

        <ContactSection profile={portfolio.profile} />
      </main>

      <Footer />

      <OrderModal
        open={orderOpen}
        plans={portfolio.plans}
        initialPlan={selectedPlan}
        initialNote={orderNote}
        onClose={() => setOrderOpen(false)}
      />

      <Lightbox item={lightbox} onClose={() => setLightbox(null)} />

      <GiniAssistant
        open={giniOpen}
        onToggle={setGiniOpen}
        onOpenAdmin={openAdminPanel}
        onNavigate={navigateToSection}
      />
    </>
  );
}
