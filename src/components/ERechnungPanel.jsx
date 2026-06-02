// src/components/ERechnungPanel.jsx
// ─── E-Rechnung Panel ─────────────────────────────────────────────────────────
// Zeigt sich im Rechnungs-Tab wenn:
//   - lang === "de"
//   - nicht Kleinunternehmer
//   - Rechnung ist gespeichert (wird aus History-Tab aufgerufen)
//
// Props:
//   inv      — Invoice-Objekt
//   userPlan — "free" | "solo" | "pro"
//   onToast  — (msg) => void

import { useState } from "react";
import {
  generateXRechnung, generateZUGFeRD,
  downloadXML, validateForErechnung, isEligibleForErechnung,
} from "../lib/erechnung";

const C = {
  teal:    "#0F766E", tealBg:  "#F0FDFA", tealBorder: "#99F6E4",
  warn:    "#B45309", warnBg:  "#FFFBEB", warnBorder: "#FDE68A",
  danger:  "#DC2626", dangerBg:"#FEF2F2", dangerBorder:"#FCA5A5",
  success: "#15803D", successBg:"#F0FDF4",successBorder:"#BBF7D0",
  muted:   "#78786E", border:  "#E4E4DF", surface: "#FFFFFF",
};

export default function ERechnungPanel({ inv, userPlan, onToast }) {
  const [showValidation, setShowValidation] = useState(false);
  const [validation, setValidation]         = useState(null);

  if (!isEligibleForErechnung(inv)) return null;

  const isPro = userPlan === "pro";

  const validate = () => {
    const v = validateForErechnung(inv);
    setValidation(v);
    setShowValidation(true);
  };

  const downloadXR = () => {
    const v = validateForErechnung(inv);
    if (!v.valid) { setValidation(v); setShowValidation(true); return; }
    const xml = generateXRechnung(inv);
    downloadXML(xml, inv.meta.number + "_XRechnung.xml");
    onToast?.("XRechnung XML heruntergeladen ✓");
  };

  const downloadZF = () => {
    const v = validateForErechnung(inv);
    if (!v.valid) { setValidation(v); setShowValidation(true); return; }
    const xml = generateZUGFeRD(inv);
    downloadXML(xml, inv.meta.number + "_ZUGFeRD.xml");
    onToast?.("ZUGFeRD XML heruntergeladen ✓");
  };

  const s = {
    panel: {
      border: `1px solid ${C.tealBorder}`,
      background: C.tealBg,
      borderRadius: 12,
      padding: "12px 14px",
      marginTop: 8,
    },
    title: {
      fontSize: 12, fontWeight: 600, color: C.teal,
      display: "flex", alignItems: "center", gap: 6, marginBottom: 8,
    },
    badge2027: {
      fontSize: 10, fontWeight: 600, background: C.teal, color: "#fff",
      borderRadius: 20, padding: "1px 7px",
    },
    desc: { fontSize: 12, color: C.muted, marginBottom: 10, lineHeight: 1.5 },
    btnRow: { display: "flex", gap: 8, flexWrap: "wrap" },
    btnXR: {
      padding: "6px 12px", fontSize: 12, fontWeight: 600,
      background: C.teal, color: "#fff", border: "none",
      borderRadius: 8, cursor: "pointer", fontFamily: "inherit",
    },
    btnZF: {
      padding: "6px 12px", fontSize: 12, fontWeight: 500,
      background: "none", color: C.teal, border: `1px solid ${C.teal}`,
      borderRadius: 8, cursor: "pointer", fontFamily: "inherit",
    },
    btnVal: {
      padding: "6px 12px", fontSize: 12,
      background: "none", color: C.muted, border: `1px solid ${C.border}`,
      borderRadius: 8, cursor: "pointer", fontFamily: "inherit",
    },
    proGate: {
      fontSize: 11, color: C.warn, background: C.warnBg,
      border: `1px solid ${C.warnBorder}`, borderRadius: 8,
      padding: "6px 10px", marginTop: 8,
    },
    validBox: {
      marginTop: 10, padding: "10px 12px", borderRadius: 8,
      border: `1px solid ${validation?.valid ? C.successBorder : C.dangerBorder}`,
      background: validation?.valid ? C.successBg : C.dangerBg,
      fontSize: 12,
    },
    errItem: { color: C.danger, padding: "1px 0", display: "flex", gap: 6 },
    warnItem:{ color: C.warn,   padding: "1px 0", display: "flex", gap: 6 },
    okItem:  { color: C.success, fontWeight: 500 },
  };

  return (
    <div style={s.panel}>
      <div style={s.title}>
        📋 E-Rechnung
        <span style={s.badge2027}>Pflicht ab 2027</span>
      </div>
      <p style={s.desc}>
        ZUGFeRD und XRechnung sind ab 01.01.2027 für alle B2B-Rechnungen in Deutschland verpflichtend (EN 16931).
        {!isPro && " Verfügbar im Pro-Plan."}
      </p>

      {isPro ? (
        <div style={s.btnRow}>
          <button style={s.btnXR} onClick={downloadXR}>↓ XRechnung XML</button>
          <button style={s.btnZF} onClick={downloadZF}>↓ ZUGFeRD XML</button>
          <button style={s.btnVal} onClick={validate}>Prüfen</button>
        </div>
      ) : (
        <div style={s.btnRow}>
          <button style={{...s.btnVal, opacity:0.5}} disabled>↓ XRechnung XML</button>
          <button style={{...s.btnVal, opacity:0.5}} disabled>↓ ZUGFeRD XML</button>
          <button style={s.btnVal} onClick={validate}>Prüfen</button>
        </div>
      )}

      {!isPro && (
        <div style={s.proGate}>
          ⚠ E-Rechnung-Export ist im Pro-Plan verfügbar (12 €/Mo). Jetzt upgraden um 2027-konform zu sein.
        </div>
      )}

      {showValidation && validation && (
        <div style={s.validBox}>
          {validation.valid ? (
            <div style={s.okItem}>✓ Alle Pflichtfelder vorhanden — Rechnung ist E-Rechnung-fähig.</div>
          ) : (
            <>
              <div style={{ fontWeight: 600, marginBottom: 6, color: C.danger }}>
                {validation.errors.length} Fehler gefunden:
              </div>
              {validation.errors.map((e, i) => (
                <div key={i} style={s.errItem}><span>✕</span><span>{e}</span></div>
              ))}
            </>
          )}
          {validation.warnings.map((w, i) => (
            <div key={i} style={s.warnItem}><span>⚠</span><span>{w}</span></div>
          ))}
          <button
            style={{ ...s.btnVal, marginTop: 8, fontSize: 11 }}
            onClick={() => setShowValidation(false)}
          >Schließen</button>
        </div>
      )}
    </div>
  );
}
