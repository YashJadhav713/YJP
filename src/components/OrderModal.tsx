import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, PhoneCall, X } from "lucide-react";
import { submitOrder } from "../lib/api";
import type { OrderRecord, PlanItem, PlanType } from "../types";

interface OrderModalProps {
  open: boolean;
  plans: PlanItem[];
  initialPlan?: PlanItem | null;
  initialNote?: string;
  onClose: () => void;
}

export default function OrderModal({ open, plans, initialPlan, initialNote, onClose }: OrderModalProps) {
  const [planType, setPlanType] = useState<PlanType>("sketch");
  const [planTier, setPlanTier] = useState("A4 Realistic Sketch");
  const [priceLabel, setPriceLabel] = useState("₹2,000");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [callSlot, setCallSlot] = useState("");
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedOrder, setSavedOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setSavedOrder(null);
    if (initialPlan) {
      setPlanType(initialPlan.planType);
      setPlanTier(initialPlan.tier);
      setPriceLabel(initialPlan.price);
    } else if (plans[0]) {
      setPlanType(plans[0].planType);
      setPlanTier(plans[0].tier);
      setPriceLabel(plans[0].price);
    }
    setDetails(initialNote || "");
  }, [open, initialPlan, initialNote, plans]);

  if (!open) return null;

  function handlePlanSelect(tierId: string) {
    const found = plans.find((p) => p.id === tierId);
    if (!found) return;
    setPlanType(found.planType);
    setPlanTier(found.tier);
    setPriceLabel(found.price);
  }

  const selectedPlanId = plans.find((p) => p.tier === planTier)?.id || plans[0]?.id || "";

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await submitOrder({
        customer_name: name,
        customer_phone: phone || undefined,
        customer_email: email || undefined,
        plan_type: planType,
        plan_tier: planTier,
        price_label: priceLabel,
        preferred_call_slot: callSlot || undefined,
        project_details: details || undefined,
        source: initialPlan ? "pricing_cta" : "order_form",
      });
      setSavedOrder(res.order);
      setName("");
      setPhone("");
      setEmail("");
      setCallSlot("");
      setDetails("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit order.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="order-modal-title">
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div className="eyebrow" style={{ marginBottom: "0.5rem" }}>
              <PhoneCall size={12} />
              <span>Book Plan &amp; Call</span>
            </div>
            <h2 id="order-modal-title" className="modal-title">
              {savedOrder ? "Order Confirmed!" : "Reserve Your Plan"}
            </h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        {savedOrder ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div className="alert alert-success">
              <CheckCircle2 size={20} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>Saved to Yash&apos;s global database!</strong>
                <div style={{ marginTop: 4 }}>
                  Reference ID: <code style={{ fontFamily: "var(--font-mono)", fontWeight: 700 }}>{savedOrder.order_ref}</code>
                </div>
              </div>
            </div>
            <div
              className="card"
              style={{ padding: "1.15rem", fontSize: "0.9rem", color: "var(--text-muted)", lineHeight: 1.7 }}
            >
              <div><strong style={{ color: "var(--text)" }}>Plan:</strong> {savedOrder.plan_tier} ({savedOrder.price_label || "Custom"})</div>
              <div><strong style={{ color: "var(--text)" }}>Name:</strong> {savedOrder.customer_name}</div>
              {savedOrder.preferred_call_slot && (
                <div><strong style={{ color: "var(--text)" }}>Call Slot:</strong> {savedOrder.preferred_call_slot}</div>
              )}
              <div>Yash will reach out shortly on your provided phone or email to finalize details.</div>
            </div>
            <button type="button" className="btn btn-gold" onClick={onClose}>
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="field full">
                <label htmlFor="o-plan">Chosen Plan *</label>
                <select
                  id="o-plan"
                  className="select"
                  value={selectedPlanId}
                  onChange={(e) => handlePlanSelect(e.target.value)}
                >
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      [{p.planType.toUpperCase()}] {p.tier} — {p.price}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field full">
                <label htmlFor="o-name">Your Full Name *</label>
                <input
                  id="o-name"
                  className="input"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                />
              </div>

              <div className="field">
                <label htmlFor="o-phone">Phone / WhatsApp *</label>
                <input
                  id="o-phone"
                  className="input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98XXXXXXXX"
                />
              </div>

              <div className="field">
                <label htmlFor="o-email">Email Address</label>
                <input
                  id="o-email"
                  type="email"
                  className="input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>

              <div className="field full">
                <label htmlFor="o-slot">Preferred Call Date &amp; Time</label>
                <input
                  id="o-slot"
                  className="input"
                  value={callSlot}
                  onChange={(e) => setCallSlot(e.target.value)}
                  placeholder="e.g., Tomorrow at 6:00 PM IST"
                />
              </div>

              <div className="field full">
                <label htmlFor="o-details">Project / Sketch Requirements</label>
                <textarea
                  id="o-details"
                  className="textarea"
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Share size, number of faces, delivery timeline — or website features you need..."
                />
              </div>
            </div>

            {error && (
              <div className="alert alert-error" style={{ marginTop: "1rem" }}>
                <span>{error}</span>
              </div>
            )}

            <button type="submit" className="btn btn-gold" disabled={submitting} style={{ marginTop: "1.25rem", width: "100%" }}>
              {submitting ? "Saving Order..." : `Confirm ${planTier} Order`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
