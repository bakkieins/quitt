// src/components/UpgradeModal.jsx
// ─── Upgrade Modal ────────────────────────────────────────────────────────────
// Zeigt sich wenn Nutzer ein Feature anklickt das seinen Plan übersteigt.
// Props:
//   isDE      — boolean
//   lang      — "de" | "en"
//   userPlan  — "free" | "solo" | "pro"
//   feature   — string (welches Feature hat den Modal ausgelöst)
//   onClose   — () => void

import { useState } from "react";
import { PLANS, startCheckout, getUpgradeFeatures, openCustomerPortal } from "../lib/stripe";

export default function UpgradeModal({ isDE, lang, userPlan = "free", feature, onClose }) {
  const [loading, setLoading] = useState(null); // "solo" | "pro" | null
  const [error, setError]     = useState(null);
  const features              = getUpgradeFeatures(lang);

  const handleUpgrade = async (plan) => {
    setLoading(plan);
    setError(null);
    try {
      await startCheckout({ plan, lang });
      // startCheckout redirected — we never reach here on success
    } catch (err) {
      setError(err.message);
      setLoading(null);
    }
  };

  const fmtPrice = (plan) => {
    const p = PLANS[plan];
    return `${p.price[lang === "de" ? "de" : "en"]} ${p.currency[lang === "de" ? "de" : "en"]}`;
  };

  const C = {
    accent:  "#1D4ED8", teal: "#0F766E",
    warn:    "#B45309", warnBg: "#FFFBEB",
    surface: "#FFFFFF", bg: "#F7F7F5",
    border:  "#E4E4DF", muted: "#78786E",
    danger:  "#DC2626",
  };

  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.5)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:300, padding:16 }}
         onClick={onClose}>
      <div style={{ background:C.surface, borderRadius:20, padding:24, maxWidth:480, width:"100%", maxHeight:"90vh", overflowY:"auto" }}
           onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:20 }}>
          <div>
            <h2 style={{ fontSize:20, fontWeight:700, margin:"0 0 4px" }}>
              {isDE ? "Upgrade erforderlich" : "Upgrade required"}
            </h2>
            <p style={{ fontSize:13, color:C.muted, margin:0 }}>
              {isDE ? `${feature} ist in deinem Plan nicht verfügbar.` : `${feature} is not available in your plan.`}
            </p>
          </div>
          <button onClick={onClose} style={{ background:"none", border:"none", fontSize:20, cursor:"pointer", color:C.muted, padding:"0 4px", lineHeight:1 }}>✕</button>
        </div>

        {/* Plan cards */}
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:16 }}>
          {/* Solo */}
          <div style={{ border:`1px solid ${C.border}`, borderRadius:12, padding:16 }}>
            <div style={{ fontSize:14, fontWeight:600, marginBottom:4 }}>Solo</div>
            <div style={{ fontSize:22, fontWeight:700, marginBottom:12 }}>
              {fmtPrice("solo")}
              <span style={{ fontSize:12, fontWeight:400, color:C.muted }}>/mo</span>
            </div>
            <ul style={{ margin:"0 0 14px", padding:0, listStyle:"none" }}>
              {features.solo.map((f, i) => (
                <li key={i} style={{ fontSize:12, color:C.muted, padding:"2px 0", display:"flex", gap:6 }}>
                  <span style={{ color:"#15803D", flexShrink:0 }}>✓</span>{f}
                </li>
              ))}
            </ul>
            <button
              onClick={() => handleUpgrade("solo")}
              disabled={!!loading || userPlan === "solo"}
              style={{ width:"100%", padding:"9px", fontSize:13, fontWeight:600, background: userPlan==="solo" ? C.bg : C.accent, color: userPlan==="solo" ? C.muted : "#fff", border:"none", borderRadius:8, cursor: userPlan==="solo" ? "default" : "pointer", fontFamily:"inherit" }}
            >
              {loading === "solo" ? (isDE?"Wird geladen…":"Loading…") : userPlan === "solo" ? (isDE?"Aktueller Plan":"Current plan") : (isDE?"Solo wählen":"Choose Solo")}
            </button>
          </div>

          {/* Pro */}
          <div style={{ border:`2px solid ${C.teal}`, borderRadius:12, padding:16, position:"relative" }}>
            <div style={{ position:"absolute", top:-10, left:"50%", transform:"translateX(-50%)", background:C.teal, color:"#fff", fontSize:10, fontWeight:600, padding:"2px 10px", borderRadius:20, whiteSpace:"nowrap" }}>
              {isDE ? "Empfohlen" : "Recommended"}
            </div>
            <div style={{ fontSize:14, fontWeight:600, marginBottom:4, color:C.teal }}>Pro</div>
            <div style={{ fontSize:22, fontWeight:700, marginBottom:12 }}>
              {fmtPrice("pro")}
              <span style={{ fontSize:12, fontWeight:400, color:C.muted }}>/mo</span>
            </div>
            <ul style={{ margin:"0 0 14px", padding:0, listStyle:"none" }}>
              {features.pro.map((f, i) => (
                <li key={i} style={{ fontSize:12, color:C.muted, padding:"2px 0", display:"flex", gap:6 }}>
                  <span style={{ color:C.teal, flexShrink:0 }}>✓</span>{f}
                </li>
              ))}
            </ul>
            <button
              onClick={() => handleUpgrade("pro")}
              disabled={!!loading || userPlan === "pro"}
              style={{ width:"100%", padding:"9px", fontSize:13, fontWeight:600, background: userPlan==="pro" ? C.bg : C.teal, color: userPlan==="pro" ? C.muted : "#fff", border:"none", borderRadius:8, cursor: userPlan==="pro" ? "default" : "pointer", fontFamily:"inherit" }}
            >
              {loading === "pro" ? (isDE?"Wird geladen…":"Loading…") : userPlan === "pro" ? (isDE?"Aktueller Plan":"Current plan") : (isDE?"Pro wählen":"Choose Pro")}
            </button>
          </div>
        </div>

        {error && (
          <div style={{ background:"#FEF2F2", border:"1px solid #FCA5A5", borderRadius:8, padding:"8px 12px", fontSize:12, color:C.danger, marginBottom:12 }}>
            {isDE ? "Fehler: " : "Error: "}{error}
          </div>
        )}

        {/* Manage subscription */}
        {userPlan !== "free" && (
          <div style={{ textAlign:"center" }}>
            <button onClick={openCustomerPortal} style={{ background:"none", border:"none", fontSize:12, color:C.muted, cursor:"pointer", textDecoration:"underline", fontFamily:"inherit" }}>
              {isDE ? "Abo verwalten / kündigen" : "Manage / cancel subscription"}
            </button>
          </div>
        )}

        <p style={{ fontSize:11, color:C.muted, textAlign:"center", marginTop:12, marginBottom:0 }}>
          {isDE ? "Jederzeit kündbar. Keine versteckten Kosten. Abrechnung über Stripe." : "Cancel anytime. No hidden fees. Billing via Stripe."}
        </p>
      </div>
    </div>
  );
}
