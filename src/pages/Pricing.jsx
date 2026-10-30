import { useEffect } from "react";
import { track } from "../citeimpact.js";

const PLANS = [
  {
    name: "Starter",
    price: "$0",
    features: ["1 tracked site", "Basic event log", "Community support"],
    featured: false,
  },
  {
    name: "Growth",
    price: "$49",
    features: ["5 tracked sites", "Full event log + debug console", "Email support"],
    featured: true,
  },
  {
    name: "Scale",
    price: "$149",
    features: ["Unlimited sites", "Conversions API ready", "Priority support"],
    featured: false,
  },
];

export default function Pricing() {
  useEffect(() => {
    track("ViewContent", { plan_page: "pricing" });
  }, []);

  return (
    <>
      <section className="hero">
        <div className="container">
          <h1>Simple, transparent pricing</h1>
          <p>Pick a plan. This page fires a ViewContent event on load.</p>
        </div>
      </section>

      <section>
        <div className="container">
          <div className="audience-callout">
            <strong>Audience test hook:</strong> everyone who loads this page fires{" "}
            <code>ViewContent</code> with <code>plan_page: "pricing"</code> — this feeds the{" "}
            <strong>pricing-viewers</strong> audience in both Meta and GA4.
          </div>

          <div className="plan-grid">
            {PLANS.map((plan) => (
              <div className={`plan-card${plan.featured ? " featured" : ""}`} key={plan.name}>
                <h3>{plan.name}</h3>
                <p className="plan-price">
                  {plan.price}
                  <span>/mo</span>
                </p>
                <ul>
                  {plan.features.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
                <button
                  type="button"
                  className={`btn btn-block ${plan.featured ? "btn-primary" : "btn-secondary"}`}
                  onClick={() => track("SelectPlan", { plan: plan.name })}
                >
                  Choose plan
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
