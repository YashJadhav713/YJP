import { Check, PhoneCall, Sparkles } from "lucide-react";
import type { PlanItem } from "../types";

interface PricingSectionProps {
  plans: PlanItem[];
  onChoosePlan: (plan: PlanItem) => void;
  onOpenGini: () => void;
}

export default function PricingSection({ plans, onChoosePlan, onOpenGini }: PricingSectionProps) {
  return (
    <section id="pricing" className="section">
      <div className="container">
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "flex-end",
            justifyContent: "space-between",
            gap: "1.25rem",
            marginBottom: "2.6rem",
          }}
        >
          <div className="section-header" style={{ marginBottom: 0 }}>
            <div className="eyebrow">
              <Sparkles size={13} />
              <span>Plans &amp; Orders</span>
            </div>
            <h2 className="section-title">
              Choose your <span className="gold-text">sketch or website</span> plan
            </h2>
            <p className="section-subtitle">
              Every selected plan and your contact details are saved straight into our secure global SQL database so
              Yash can review your brief and call you right away.
            </p>
          </div>
          <button type="button" className="btn btn-gini btn-sm" onClick={onOpenGini}>
            <PhoneCall size={15} />
            <span>Or Book via Gini Voice</span>
          </button>
        </div>

        <div className="pricing-grid">
          {plans.map((plan) => (
            <div key={plan.id} className={`card plan-card ${plan.popular ? "popular" : ""}`}>
              {plan.popular && <span className="plan-badge">Popular</span>}
              <div className="plan-type">{plan.planType === "sketch" ? "Sketch Plan" : "Website Plan"}</div>
              <h3 className="plan-tier">{plan.tier}</h3>
              <p className="plan-subtitle">{plan.subtitle}</p>
              <div className="plan-price gold-text">{plan.price}</div>

              <ul className="plan-features">
                {plan.features.map((f) => (
                  <li key={f}>
                    <Check size={16} color="#e5be73" style={{ marginTop: 2, flexShrink: 0 }} />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                className={`btn ${plan.popular ? "btn-gold" : "btn-ghost"}`}
                style={{ width: "100%" }}
                onClick={() => onChoosePlan(plan)}
              >
                Choose Plan
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
