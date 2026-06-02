import { useState, useRef, useCallback, useEffect } from "react";

// ─── Design Tokens ────────────────────────────────────────────────────────────
// Single source of truth for all colours. Never use raw colour strings in JSX.
const D = {
  // Backgrounds — darkest to lightest
  bg:      "#0C0C0B",
  bg1:     "#141413",
  bg2:     "#1C1C1A",
  bg3:     "#252523",
  // Borders
  line:    "#2A2A28",
  line2:   "#333331",
  // Text
  muted:   "#5A5A56",
  dim:     "#8A8A84",
  text:    "#E8E6E0",
  text2:   "#C4C2BC",
  // Accent: green
  green:      "#2A7A5A",
  greenBorder:"#1A4A36",
  greenBg:    "rgba(42,122,90,0.12)",
  greenFocus: "rgba(42,122,90,0.25)",
  // Accent: amber (warning / open)
  amber:       "#8A6820",
  amberBorder: "rgba(138,104,32,0.30)",
  amberBg:     "rgba(138,104,32,0.15)",
  // Accent: red (danger / overdue)
  red:       "#8A3030",
  redBorder: "rgba(138,48,48,0.30)",
  redBg:     "rgba(138,48,48,0.15)",
  // Overlay
  overlay: "rgba(0,0,0,0.70)",
  // Typography
  serif: "'Lora', Georgia, serif",
  sans:  "'Geist', system-ui, sans-serif",
  // Layout
  maxW:    620,
  pad:     "0 16px",
  radius:   8,
  radiusSm: 6,
  radiusXs: 4,
  radiusPill:20,
  radiusLg: 12,
};

// ─── i18n ─────────────────────────────────────────────────────────────────────
const T = {
  de: {
    tabs:["Rechnung","Belege","Rechnungen","Kunden"],
    voiceHelp:'z.B.: "Rechnung an Müller GmbH, 5 Stunden Webdesign, 90 Euro"',
    voiceHint:"Diktieren", voiceListening:"Aktiv", voiceParsed:"Erkannt",
    voiceFieldHint:"Sprache — prüfen",
    sender:"Meine Daten", recipient:"Rechnungsempfänger",
    fullName:"Name / Firma", street:"Straße & Hausnummer", city:"PLZ & Ort",
    taxId:"Steuernummer / USt-IdNr.", email:"E-Mail", phone:"Telefon",
    invoiceNumber:"Rechnungsnummer", invoiceDate:"Rechnungsdatum",
    serviceDate:"Leistungsdatum", paymentTerms:"Zahlungsziel",
    items:"Positionen", addItem:"+ Position",
    description:"Leistungsbeschreibung", qty:"Menge", unit:"Einheit",
    unitPrice:"Einzelpreis (netto)", vatRate:"MwSt",
    subtotal:"Nettobetrag", vatTotal:"Umsatzsteuer", total:"Gesamtbetrag",
    kleinunternehmer:"Kleinunternehmer (§19 UStG)",
    kleinNote:"Gemäß §19 UStG wird keine Umsatzsteuer berechnet.",
    bankDetails:"Bankverbindung", iban:"IBAN", bic:"BIC", bank:"Kreditinstitut",
    notes:"Hinweise",
    saveInvoice:"Rechnung speichern", saveChanges:"Änderungen speichern",
    sendEmail:"Per E-Mail senden", exportPDF:"PDF exportieren",
    senderLoad:"Profil laden", saveProfile:"Profil speichern",
    editInvoice:"Bearbeiten", cancelEdit:"Abbrechen",
    disclaimer:"Diese App ersetzt keine Steuerberatung.",
    addReceipt:"Beleg hinzufügen", receiptDate:"Datum",
    receiptAmount:"Betrag", receiptCategory:"Kategorie", receiptNote:"Notiz",
    periodAll:"Alle", periodMonth:"Monat", periodQuarter:"Quartal", periodYear:"Jahr",
    exportSummary:"Exportieren", totalReceipts:"Belege", totalAmount:"Gesamt",
    byCategory:"Kategorien", noReceipts:"Keine Belege im Zeitraum.",
    categories:["Büromaterial","Reise","Bewirtung","Software","Hardware","Telekommunikation","Sonstiges"],
    markPaid:"Bezahlt", markUnpaid:"Offen",
    sendReminder:"Mahnung", reminderCopy:"Kopieren", close:"Schließen",
    filterAll:"Alle", filterOpen:"Offen", filterPaid:"Bezahlt", filterOverdue:"Überfällig",
    statusOpen:"Offen", statusPaid:"Bezahlt", statusOverdue:"Überfällig",
    noInvoices:"Noch keine Rechnungen.", totalOpen:"Offen", totalPaid:"Bezahlt", totalOverdue:"Überfällig",
    addClient:"Kunden speichern", clientSaved:"Gespeichert",
    noClients:"Noch keine Kunden.", useClient:"Übernehmen",
    units:["Stunden","Tage","Stück","Pauschal","km"],
    vatOptions:["19%","7%","0%"],
    paymentOptions:["14 Tage","30 Tage","60 Tage","Sofort fällig","Nach Vereinbarung"],
    months:["Januar","Februar","März","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"],
    quarters:["Q1","Q2","Q3","Q4"],
    logoLoaded:"Logo geladen", logoChange:"Ändern", logoRemove:"Entfernen", logoUpload:"Logo hochladen",
    legal:["Name & Anschrift Aussteller (§14 I Nr.1)","Name & Anschrift Empfänger","Steuernummer / USt-IdNr.","Fortlaufende Rechnungsnummer","Rechnungsdatum & Leistungsdatum","Leistungsbeschreibung & Menge","Nettobetrag je Position","MwSt-Satz & Betrag","Gesamtbetrag brutto"],
  },
  en: {
    tabs:["Invoice","Receipts","Invoices","Clients"],
    voiceHelp:'e.g.: "Invoice to Acme Corp, 5 hours consulting, 120 dollars"',
    voiceHint:"Dictate", voiceListening:"Active", voiceParsed:"Detected",
    voiceFieldHint:"Voice — verify",
    sender:"My Details", recipient:"Bill To",
    fullName:"Name / Company", street:"Street Address", city:"City, State, ZIP",
    taxId:"EIN / SSN", email:"Email", phone:"Phone",
    invoiceNumber:"Invoice Number", invoiceDate:"Invoice Date",
    serviceDate:"Service Date", paymentTerms:"Payment Terms",
    items:"Line Items", addItem:"+ Item",
    description:"Description", qty:"Qty", unit:"Unit",
    unitPrice:"Unit Price", vatRate:"Tax",
    subtotal:"Subtotal", vatTotal:"Sales Tax", total:"Total Due",
    kleinunternehmer:null, kleinNote:null,
    bankDetails:"Payment Details", iban:"Account / Routing", bic:"Bank Name",
    bank:"Method", notes:"Notes",
    saveInvoice:"Save Invoice", saveChanges:"Save changes",
    sendEmail:"Send via Email", exportPDF:"Export PDF",
    senderLoad:"Load Profile", saveProfile:"Save Profile",
    editInvoice:"Edit", cancelEdit:"Cancel",
    disclaimer:"This app does not provide tax advice.",
    addReceipt:"Add Receipt", receiptDate:"Date",
    receiptAmount:"Amount", receiptCategory:"Category", receiptNote:"Note",
    periodAll:"All", periodMonth:"Month", periodQuarter:"Quarter", periodYear:"Year",
    exportSummary:"Export", totalReceipts:"Receipts", totalAmount:"Total",
    byCategory:"Categories", noReceipts:"No receipts in period.",
    categories:["Office Supplies","Travel","Meals","Software","Hardware","Telecom","Other"],
    markPaid:"Mark paid", markUnpaid:"Mark open",
    sendReminder:"Reminder", reminderCopy:"Copy", close:"Close",
    filterAll:"All", filterOpen:"Open", filterPaid:"Paid", filterOverdue:"Overdue",
    statusOpen:"Open", statusPaid:"Paid", statusOverdue:"Overdue",
    noInvoices:"No invoices yet.", totalOpen:"Open", totalPaid:"Paid", totalOverdue:"Overdue",
    addClient:"Save Client", clientSaved:"Saved",
    noClients:"No clients yet.", useClient:"Use",
    units:["Hours","Days","Units","Flat Rate","miles"],
    vatOptions:["No Tax","Sales Tax"],
    paymentOptions:["Net 15","Net 30","Net 60","Due on Receipt","Custom"],
    months:["January","February","March","April","May","June","July","August","September","October","November","December"],
    quarters:["Q1","Q2","Q3","Q4"],
    logoLoaded:"Logo loaded", logoChange:"Change", logoRemove:"Remove", logoUpload:"Upload logo",
    legal:["Full legal name / business name","Client name & address","Unique invoice number","Invoice date & service date","Description of services","Amount per line item","Total amount due","Payment terms","EIN (for 1099-NEC)"],
  },
};

// ─── Business logic ────────────────────────────────────────────────────────────
const fmtDE   = n => new Intl.NumberFormat("de-DE",{style:"currency",currency:"EUR"}).format(n||0);
const fmtUS   = n => new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(n||0);
const today   = () => new Date().toISOString().slice(0,10);
const uid     = () => Math.random().toString(36).slice(2,8).toUpperCase();
const nextNum = (lang,n) => {
  const y = new Date().getFullYear(), nn = String((n||0)+1).padStart(3,"0");
  return lang==="de" ? `RE-${y}-${nn}` : `INV-${y}-${nn}`;
};

const blank = {
  sender:    () => ({name:"",street:"",city:"",taxId:"",email:"",phone:"",iban:"",bic:"",bank:""}),
  recipient: () => ({name:"",street:"",city:"",email:"",phone:""}),
  item:      () => ({id:uid(),description:"",qty:1,unit:"",unitPrice:"",vatRate:""}),
};

const calcItem = (item, isDE, klein) => {
  const qty   = parseFloat(item.qty)       || 0;
  const price = parseFloat(item.unitPrice) || 0;
  const net   = qty * price;
  let vatPct  = 0;
  if (!klein) vatPct = isDE
    ? (item.vatRate==="19%"?19 : item.vatRate==="7%"?7 : 0)
    : (item.vatRate==="Sales Tax"?8.875 : 0);
  return { net, vatPct, vat:net*vatPct/100, gross:net*(1+vatPct/100) };
};

const sumTotals = (items, isDE, klein) =>
  items.reduce((a,i) => {
    const c = calcItem(i,isDE,klein);
    return { net:a.net+c.net, vat:a.vat+c.vat, gross:a.gross+c.gross };
  }, {net:0,vat:0,gross:0});

const getStatus = inv => {
  if (inv.paid) return "paid";
  const d = new Date(inv.meta.invoiceDate);
  d.setDate(d.getDate() + parseInt(inv.meta.paymentTerms?.match(/\d+/)?.[0]||30));
  return d.toISOString().slice(0,10) < today() ? "overdue" : "open";
};

// ─── Storage ──────────────────────────────────────────────────────────────────
const db = {
  get: async (k,fb) => { try { const r=await window.storage?.get(k); return r?JSON.parse(r.value):fb; } catch { return fb; } },
  set: async (k,v)  => { try { await window.storage?.set(k,JSON.stringify(v)); } catch {} },
};

// ─── Voice input ──────────────────────────────────────────────────────────────
function parseVoice(transcript, lang) {
  const lower  = transcript.toLowerCase();
  const fields = {};

  const recipPat = lang==="de"
    ? /(?:rechnung an|an die firma|an|für)\s+([A-ZÄÖÜa-zäöü][^\,\.0-9]{2,40}?)(?:\s*,|\s+für|\s+über|\s*$)/i
    : /(?:invoice to|bill to|to|for)\s+([A-Z][^\,\.0-9]{2,40}?)(?:\s*,|\s+for|\s*$)/i;
  const rm = transcript.match(recipPat);
  if (rm) fields.recipientName = rm[1].trim();

  const amtPat = lang==="de"
    ? /(\d+(?:[,\.]\d+)?)\s*(?:euro|€)/i
    : /(\d+(?:[,\.]\d+)?)\s*(?:dollar|dollars|\$)/i;
  const am = lower.match(amtPat);
  if (am) fields.unitPrice = parseFloat(am[1].replace(",","."));

  const qtyMap = {stunde:"Stunden",stunden:"Stunden",tag:"Tage",tage:"Tage",stück:"Stück",hour:"Hours",hours:"Hours",day:"Days",days:"Days"};
  const qm = lower.match(/(\d+(?:[,\.]\d+)?)\s*(stunden?|tage?|stück|hours?|days?)/i);
  if (qm) { fields.qty=parseFloat(qm[1].replace(",",".")); fields.unit=qtyMap[qm[2].toLowerCase()]||qm[2]; }

  let desc = transcript
    .replace(/rechnung an|invoice to|bill to|an die firma|für|over/gi,"")
    .replace(/\d+(?:[,\.]\d+)?\s*(?:stunden?|tage?|stück|hours?|days?|units?)/gi,"")
    .replace(/\d+(?:[,\.]\d+)?\s*(?:euro|dollar|€|\$)/gi,"")
    .replace(new RegExp(fields.recipientName||"XXXXXX","i"),"")
    .replace(/,/g," ").replace(/\s{2,}/g," ").trim();
  if (desc.length>3) fields.description = desc;

  return fields;
}

function useVoice(lang, onResult) {
  const [listening, setListening] = useState(false);
  const ref = useRef(null);

  const start = useCallback(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    const r = new SR();
    r.lang = lang==="de" ? "de-DE" : "en-US";
    r.onresult = e => onResult(e.results[0][0].transcript);
    r.onend    = () => setListening(false);
    r.onerror  = () => setListening(false);
    ref.current = r; r.start(); setListening(true);
  }, [lang, onResult]);

  const stop = useCallback(() => { ref.current?.stop(); setListening(false); }, []);
  return { listening, start, stop };
}

// ─── Reminder text ────────────────────────────────────────────────────────────
function buildReminderText(inv) {
  const isDE   = inv.lang==="de";
  const { number, invoiceDate } = inv.meta;
  const amount = isDE ? fmtDE(inv.totals.gross) : fmtUS(inv.totals.gross);
  const client = inv.recipient?.name || (isDE?"Sehr geehrte Damen und Herren":"Dear Client");
  const sender = inv.sender?.name || "";

  return isDE
    ? `Betreff: Zahlungserinnerung — Rechnung ${number}\n\n${client},\n\nhiermit erlaube ich mir, Sie freundlich an die Begleichung der nachstehenden Rechnung zu erinnern:\n\nRechnungsnummer: ${number}\nRechnungsdatum: ${invoiceDate}\nOffener Betrag: ${amount}\n\nBitte überweisen Sie den Betrag innerhalb von 7 Tagen.\n\nMit freundlichen Grüßen\n${sender}`
    : `Subject: Payment Reminder — Invoice ${number}\n\nDear ${client},\n\nThis is a friendly reminder that invoice ${number} for ${amount} remains outstanding.\n\nBest regards,\n${sender}`;
}

// ─── Receipt period filter ────────────────────────────────────────────────────
function filterByPeriod(items, period, month, quarter, year) {
  return items.filter(r => {
    if (!r.date || period==="all") return true;
    const d=new Date(r.date), y=d.getFullYear(), m=d.getMonth();
    if (period==="year")    return y===year;
    if (period==="quarter") return y===year && Math.floor(m/3)===quarter;
    if (period==="month")   return y===year && m===month;
    return true;
  });
}

// ─── Shared UI components ─────────────────────────────────────────────────────

/** Labelled form field with optional required marker */
function Field({ label, required, children, style }) {
  return (
    <div style={{ marginBottom:12, minWidth:0, ...style }}>
      <label style={{ display:"block", fontSize:11, fontWeight:500, letterSpacing:".04em", textTransform:"uppercase", color:D.muted, marginBottom:6 }}>
        {label}{required && <span style={{ color:D.red, marginLeft:2 }}>*</span>}
      </label>
      {children}
    </div>
  );
}

/** Shared base style for all text inputs */
const inputStyle = (override={}) => ({
  width:"100%", minWidth:0, padding:"9px 11px", fontSize:14,
  background:D.bg2, border:`1px solid ${D.line2}`,
  borderRadius:D.radiusSm, color:D.text, outline:"none", fontFamily:D.sans,
  ...override,
});

/** Text / number input — highlights amber when filled by voice */
function Inp({ value, onChange, placeholder, type="text", voice=false }) {
  return (
    <div>
      <input
        type={type} value={value||""}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder||""}
        style={inputStyle(voice ? { borderColor:D.amber, background:D.amberBg } : {})}
      />
      {voice && <div style={{ fontSize:10, color:D.amber, marginTop:4, letterSpacing:".02em" }}>↑ {T.de.voiceFieldHint}</div>}
    </div>
  );
}

/** Select input */
function Sel({ value, onChange, options }) {
  return (
    <select
      value={value||options[0]} onChange={e => onChange(e.target.value)}
      style={inputStyle({ appearance:"none" })}
    >
      {options.map(o => <option key={o}>{o}</option>)}
    </select>
  );
}

/** Date input — native but consistently styled */
function DateInp({ value, onChange }) {
  return (
    <input
      type="date" value={value||""}
      onChange={e => onChange(e.target.value)}
      style={inputStyle({ colorScheme:"dark" })}
    />
  );
}

/** Primary / secondary full-width button */
function Btn({ children, onClick, variant="primary", disabled, style }) {
  const base = {
    width:"100%", padding:"11px", fontSize:13, fontWeight:500,
    borderRadius:D.radiusSm, cursor:disabled?"not-allowed":"pointer",
    fontFamily:D.sans, border:"none", letterSpacing:".01em",
    opacity:disabled?0.5:1, ...style,
  };
  const variants = {
    primary:   { background:D.green, color:D.text },
    secondary: { background:"transparent", color:D.dim, border:`1px solid ${D.line2}` },
  };
  return <button onClick={onClick} disabled={disabled} style={{ ...base, ...variants[variant] }}>{children}</button>;
}

/** Small inline action button — used in invoice/client cards */
function ActionBtn({ children, onClick, color="default" }) {
  const colors = {
    default: { bg:"transparent",        fg:D.dim,   border:D.line2          },
    green:   { bg:D.greenBg,            fg:D.green, border:D.greenBorder    },
    amber:   { bg:D.amberBg,            fg:D.amber, border:D.amberBorder    },
    red:     { bg:D.redBg,              fg:D.red,   border:D.redBorder      },
  };
  const c = colors[color] || colors.default;
  return (
    <button onClick={onClick} style={{ padding:"4px 10px", fontSize:11, fontWeight:500, borderRadius:D.radiusXs, border:`1px solid ${c.border}`, background:c.bg, color:c.fg, cursor:"pointer", fontFamily:D.sans }}>
      {children}
    </button>
  );
}

/** Small ghost button — profile row, logo actions */
function GhostBtn({ children, onClick, color="default", style }) {
  const fg = color==="green" ? D.green : color==="red" ? D.red : D.dim;
  const bd = color==="green" ? D.greenBorder : color==="red" ? D.redBorder : D.line2;
  const bg = color==="green" ? D.greenBg : "transparent";
  return (
    <button onClick={onClick} style={{ padding:"5px 11px", fontSize:11, fontWeight:500, borderRadius:D.radiusXs, border:`1px solid ${bd}`, background:bg, color:fg, cursor:"pointer", fontFamily:D.sans, ...style }}>
      {children}
    </button>
  );
}

/** Section header — uppercase label + optional badge */
function SecHd({ children }) {
  return (
    <div style={{ fontSize:10, fontWeight:600, letterSpacing:".1em", textTransform:"uppercase", color:D.muted, marginBottom:14, marginTop:24, display:"flex", alignItems:"center", gap:8 }}>
      {children}
    </div>
  );
}

/** Small coloured badge */
function Badge({ children, color="green" }) {
  const c = {
    green: { bg:D.greenBg, fg:D.green, bd:D.greenBorder },
    amber: { bg:D.amberBg, fg:D.amber, bd:D.amberBorder },
    red:   { bg:D.redBg,   fg:D.red,   bd:D.redBorder   },
  }[color] || { bg:D.bg3, fg:D.dim, bd:D.line2 };
  return (
    <span style={{ fontSize:10, fontWeight:600, padding:"1px 7px", borderRadius:D.radiusXs, background:c.bg, color:c.fg, border:`1px solid ${c.bd}`, letterSpacing:".05em" }}>
      {children}
    </span>
  );
}

/** Content card */
function Card({ children, style }) {
  return (
    <div style={{ background:D.bg1, border:`1px solid ${D.line}`, borderRadius:D.radius, padding:"14px 14px", marginBottom:10, overflow:"hidden", ...style }}>
      {children}
    </div>
  );
}

/** Status tag for invoice list */
function StatusTag({ status, labels }) {
  const c = { paid:"green", open:"amber", overdue:"red" }[status] || "default";
  return <Badge color={c}>{labels[status]?.toUpperCase()}</Badge>;
}

/** Single KPI metric tile */
function Metric({ value, label, color }) {
  return (
    <div style={{ background:D.bg1, border:`1px solid ${D.line}`, borderRadius:D.radius, padding:"12px 14px", textAlign:"center" }}>
      <div style={{ fontFamily:D.serif, fontSize:20, letterSpacing:"-0.02em", marginBottom:2, color:color||D.text2 }}>{value}</div>
      <div style={{ fontSize:10, fontWeight:500, letterSpacing:".06em", textTransform:"uppercase", color:D.muted }}>{label}</div>
    </div>
  );
}

/** Three-column metric row */
function MetricRow({ items }) {
  return (
    <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:8, marginBottom:16 }}>
      {items.map((m,i) => <Metric key={i} {...m}/>)}
    </div>
  );
}

/** Segmented control */
function Seg({ options, value, onChange }) {
  return (
    <div style={{ display:"flex", background:D.bg2, border:`1px solid ${D.line}`, borderRadius:D.radiusSm, padding:3, gap:2, marginBottom:14 }}>
      {options.map(([k,lb]) => (
        <button key={k} onClick={() => onChange(k)} style={{ flex:1, padding:"5px 6px", fontSize:11, border:"none", background:value===k?D.bg3:"none", borderRadius:D.radiusXs, color:value===k?D.text2:D.muted, fontWeight:500, letterSpacing:".03em", textTransform:"uppercase", cursor:"pointer", fontFamily:D.sans }}>
          {lb}
        </button>
      ))}
    </div>
  );
}

/** Two-col responsive grid wrapper — prevents overflow */
function Grid2({ children, style }) {
  return (
    <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, minWidth:0, ...style }}>
      {children}
    </div>
  );
}

/** Empty state */
function Empty({ text }) {
  return (
    <div style={{ textAlign:"center", padding:"48px 0", color:D.muted }}>
      <div style={{ fontFamily:D.serif, fontSize:36, fontStyle:"italic", opacity:.3, marginBottom:8 }}>—</div>
      <div style={{ fontSize:13 }}>{text}</div>
    </div>
  );
}

/** Filter chip — uppercase label, active/inactive state */
function FilterBtn({ children, active, onClick }) {
  return (
    <button onClick={onClick} style={{ padding:"4px 10px", fontSize:11, fontWeight:500, letterSpacing:".04em", textTransform:"uppercase", border:`1px solid ${active?D.dim:D.line2}`, borderRadius:D.radiusXs, background:active?D.bg3:"transparent", color:active?D.text2:D.muted, cursor:"pointer", fontFamily:D.sans }}>
      {children}
    </button>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function QuittApp() {
  // ── UI state ──
  const [lang, setLangState]     = useState("de");
  const [tab, setTab]            = useState(0);
  const [toast, setToast]        = useState("");
  const [showLegal, setShowLegal]= useState(false);
  const [reminderModal, setReminderModal] = useState(null);

  // ── Persistent data ──
  const [profile, setProfile]         = useState(blank.sender());
  const [profileSaved, setProfileSaved] = useState(false);
  const [logoBase64, setLogoBase64]   = useState(null);
  const [clients, setClients]         = useState([]);
  const [history, setHistory]         = useState([]);
  const [receipts, setReceipts]       = useState([]);
  const [invoiceCount, setInvoiceCount] = useState(0);

  // ── Invoice form ──
  const [sender, setSender]       = useState(blank.sender());
  const [recipient, setRecipient] = useState(blank.recipient());
  const [meta, setMeta]           = useState({ number:"", invoiceDate:today(), serviceDate:today(), paymentTerms:"14 Tage", notes:"" });
  const [items, setItems]         = useState([blank.item()]);
  const [klein, setKlein]         = useState(false);
  const [parsedVoice, setParsedVoice] = useState(null);
  const [voiceFields, setVoiceFields] = useState({});
  const [editingInv, setEditingInv]   = useState(null);

  // ── Receipt form ──
  const [newReceipt, setNewReceipt] = useState({ date:today(), amount:"", category:"", note:"" });

  // ── Filters ──
  const now = new Date();
  const [period, setPeriod]         = useState("month");
  const [selMonth, setSelMonth]     = useState(now.getMonth());
  const [selQuarter, setSelQuarter] = useState(Math.floor(now.getMonth()/3));
  const [selYear, setSelYear]       = useState(now.getFullYear());
  const [invFilter, setInvFilter]   = useState("all");

  // ── Client form ──
  const [newClient, setNewClient] = useState(blank.recipient());

  const fileRef = useRef(null);
  const t       = T[lang];
  const isDE    = lang === "de";
  const fmt     = isDE ? fmtDE : fmtUS;
  const totals  = sumTotals(items, isDE, klein);

  // ── Init ──
  useEffect(() => {
    (async () => {
      const [p,c,h,r,l,cnt] = await Promise.all([
        db.get("inv_profile",null), db.get("inv_clients",[]),
        db.get("inv_history",[]),   db.get("inv_receipts",[]),
        db.get("inv_lang","de"),    db.get("inv_count",0),
      ]);
      if (p) { setProfile(p); setSender(p); if (p.logoBase64) setLogoBase64(p.logoBase64); setProfileSaved(true); }
      setClients(c); setHistory(h); setReceipts(r); setLangState(l); setInvoiceCount(cnt);
      setMeta(m => ({ ...m, number:nextNum(l,cnt) }));
    })();
  }, []);

  const showToast = msg => { setToast(msg); setTimeout(() => setToast(""), 2200); };

  const changeLang = async l => {
    setLangState(l);
    setMeta(m => ({ ...m, paymentTerms:l==="de"?"14 Tage":"Net 30", number:nextNum(l,invoiceCount) }));
    await db.set("inv_lang", l);
  };

  // ── Voice ──
  const handleVoice = useCallback(transcript => {
    const fields = parseVoice(transcript, lang);
    setParsedVoice({ transcript, ...fields });
    const touched = {};
    if (fields.recipientName) { setRecipient(p => ({ ...p, name:fields.recipientName })); touched.recipientName=true; }
    if (fields.description || fields.unitPrice || fields.qty) {
      setItems(p => p.map((it,i) => i===0 ? { ...it,
        description: fields.description||it.description,
        unitPrice:   fields.unitPrice  ||it.unitPrice,
        qty:         fields.qty        ||it.qty,
        unit:        fields.unit       ||it.unit||t.units[0],
      } : it));
      if (fields.description) touched.description_0=true;
      if (fields.unitPrice)   touched.unitPrice_0=true;
      if (fields.qty)         touched.qty_0=true;
    }
    setVoiceFields(v => ({ ...v, ...touched }));
  }, [lang, t]);

  const { listening, start: startVoice, stop: stopVoice } = useVoice(lang, handleVoice);
  const clearVoice = key => setVoiceFields(v => { const n={...v}; delete n[key]; return n; });

  // ── Profile ──
  const saveProfile = async () => {
    await db.set("inv_profile", { ...sender, logoBase64 });
    setProfile({ ...sender }); setProfileSaved(true);
    showToast(isDE ? "Profil gespeichert" : "Saved");
  };
  const loadProfile = () => {
    if (profile.name) {
      setSender({ ...profile });
      if (profile.logoBase64) setLogoBase64(profile.logoBase64);
      showToast(isDE ? "Geladen" : "Loaded");
    }
  };

  // ── Invoice CRUD ──
  const saveInvoice = async () => {
    if (!sender.name || !recipient.name) { showToast(isDE?"Name beider Parteien erforderlich":"Sender & recipient required"); return; }
    const inv = { id:editingInv?editingInv.id:uid(), lang, sender:{...sender}, recipient:{...recipient}, meta:{...meta}, items:[...items], klein, totals:{...totals}, paid:editingInv?.paid||false };

    if (editingInv) {
      const nh = history.map(h => h.id===inv.id ? inv : h);
      setHistory(nh); await db.set("inv_history",nh);
      setEditingInv(null); showToast(isDE?"Aktualisiert":"Updated");
    } else {
      const nc = invoiceCount+1, nh = [inv,...history];
      setHistory(nh); setInvoiceCount(nc);
      await Promise.all([db.set("inv_history",nh), db.set("inv_count",nc)]);
      setMeta(m => ({ ...m, number:nextNum(lang,nc) }));
      showToast(isDE?"Gespeichert":"Saved");
    }
    setItems([blank.item()]); setRecipient(blank.recipient());
    setParsedVoice(null); setVoiceFields({});
  };

  const startEdit = inv => {
    setEditingInv(inv); setSender({...inv.sender}); setRecipient({...inv.recipient});
    setMeta({...inv.meta}); setItems(inv.items?.length?[...inv.items]:[blank.item()]);
    setKlein(inv.klein||false); setVoiceFields({}); setTab(0);
  };
  const cancelEdit = () => { setEditingInv(null); setItems([blank.item()]); setRecipient(blank.recipient()); setVoiceFields({}); };
  const togglePaid  = async id => { const nh=history.map(h=>h.id===id?{...h,paid:!h.paid}:h); setHistory(nh); await db.set("inv_history",nh); showToast(isDE?"Aktualisiert":"Updated"); };
  const deleteInvoice = async id => {
    if (!confirm(isDE?"Wirklich löschen?":"Really delete?")) return;
    const nh = history.filter(h=>h.id!==id); setHistory(nh); await db.set("inv_history",nh);
    showToast(isDE?"Gelöscht":"Deleted");
  };

  // ── Client CRUD ──
  const saveClient   = async () => { if (!newClient.name) return; const u=[{...newClient,id:uid()},...clients]; setClients(u); await db.set("inv_clients",u); setNewClient(blank.recipient()); showToast(t.clientSaved); };
  const deleteClient = async id => { const u=clients.filter(c=>c.id!==id); setClients(u); await db.set("inv_clients",u); };
  const useClient    = c => { setRecipient({...c}); setTab(0); showToast(isDE?"Übernommen":"Loaded"); };

  // ── Receipt CRUD ──
  const saveReceipt   = async () => {
    if (!newReceipt.amount) { showToast(isDE?"Betrag erforderlich":"Amount required"); return; }
    const u = [{...newReceipt,id:uid()},...receipts]; setReceipts(u); await db.set("inv_receipts",u);
    setNewReceipt({ date:today(), amount:"", category:"", note:"" });
    showToast(isDE?"Gespeichert":"Saved");
  };
  const deleteReceipt = async id => { const u=receipts.filter(r=>r.id!==id); setReceipts(u); await db.set("inv_receipts",u); };

  // ── Logo ──
  const handleLogoFile = e => {
    const f = e.target.files?.[0]; if (!f) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 120/Math.max(img.width,img.height));
        const c = document.createElement("canvas");
        c.width=Math.round(img.width*scale); c.height=Math.round(img.height*scale);
        c.getContext("2d").drawImage(img,0,0,c.width,c.height);
        setLogoBase64(c.toDataURL("image/png")); showToast(isDE?"Logo geladen":"Logo loaded");
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(f);
  };

  // ── Receipt calculations ──
  const filteredReceipts = filterByPeriod(receipts, period, selMonth, selQuarter, selYear);
  const receiptTotal     = filteredReceipts.reduce((a,r) => a+parseFloat(r.amount||0), 0);
  const byCat = filteredReceipts.reduce((a,r) => { const k=r.category||"?"; a[k]=(a[k]||0)+parseFloat(r.amount||0); return a; }, {});
  const sortedCats = Object.entries(byCat).sort((a,b) => b[1]-a[1]);

  const exportSummary = () => {
    const lines = [`${t.totalAmount}: ${fmt(receiptTotal)}`, ...sortedCats.map(([c,a]) => `  ${c}: ${fmt(a)}`), "", isDE?"Belege:":"Receipts:", ...filteredReceipts.map(r => `  ${r.date}  ${fmt(parseFloat(r.amount))}  ${r.category||""}  ${r.note||""}`)];
    const url = URL.createObjectURL(new Blob([lines.join("\n")],{type:"text/plain;charset=utf-8"}));
    Object.assign(document.createElement("a"), { href:url, download:`quitt-${period}-${selYear}.txt` }).click();
    URL.revokeObjectURL(url); showToast(isDE?"Exportiert":"Exported");
  };

  // ── Invoice calculations ──
  const filteredInvs = history.filter(inv => invFilter==="all" || getStatus(inv)===invFilter);
  const invTotals    = history.reduce((a,inv) => { a[getStatus(inv)] += inv.totals?.gross||0; return a; }, {open:0,paid:0,overdue:0});

  const years = Array.from({length:5}, (_,i) => now.getFullYear()-i);

  // ─── Render ────────────────────────────────────────────────────────────────
  return (
    <div style={{ fontFamily:D.sans, background:D.bg, color:D.text, minHeight:"100vh", WebkitFontSmoothing:"antialiased" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,400;0,600;1,400&family=Geist:wght@300;400;500;600&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        input, select, textarea, button { font-family: '${D.sans.split("'")[1]}', system-ui, sans-serif; min-width: 0; }
        input:focus, select:focus, textarea:focus { outline: 1.5px solid ${D.green}; outline-offset: -1px; }
        input[type=checkbox] { width:15px; height:15px; accent-color:${D.green}; cursor:pointer; flex-shrink:0; }
        input[type=number]   { -moz-appearance:textfield; }
        input[type=number]::-webkit-inner-spin-button { -webkit-appearance:none; }
        textarea             { resize:vertical; }
        button               { cursor:pointer; }
        button:active        { opacity:.8; }
        ::-webkit-scrollbar  { width:3px; }
        ::-webkit-scrollbar-thumb { background:${D.line2}; border-radius:2px; }
        ::placeholder        { color:${D.muted}; }
        select option        { background:${D.bg2}; }
        @keyframes vpulse    { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.5;transform:scale(.7)} }
      `}</style>

      {/* ── Topbar ── */}
      <div style={{ background:D.bg1, borderBottom:`1px solid ${D.line}`, position:"sticky", top:0, zIndex:100 }}>
        {/* Brand + lang — full width */}
        <div style={{ height:48, display:"flex", alignItems:"center", justifyContent:"space-between", padding:D.pad, maxWidth:D.maxW, margin:"0 auto" }}>
          <div style={{ display:"flex", alignItems:"center", gap:8 }}>
            <div style={{ width:6, height:6, borderRadius:"50%", background:D.green }}/>
            <span style={{ fontFamily:D.serif, fontSize:17, fontWeight:600, letterSpacing:"-0.02em" }}>Quitt</span>
          </div>
          <div style={{ display:"flex", gap:4 }}>
            {["de","en"].map(l => (
              <button key={l} onClick={() => changeLang(l)} style={{ padding:"3px 9px", fontSize:11, fontWeight:500, letterSpacing:".03em", border:`1px solid ${lang===l?D.dim:D.line2}`, borderRadius:D.radiusXs, background:lang===l?D.bg3:"transparent", color:lang===l?D.text2:D.muted }}>
                {l.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Sync banner — full width */}
        <div style={{ padding:"6px 16px", fontSize:11, fontWeight:500, letterSpacing:".03em", display:"flex", justifyContent:"space-between", alignItems:"center", background:D.amberBg, color:D.amber, borderTop:`1px solid ${D.amberBorder}`, maxWidth:D.maxW, margin:"0 auto" }}>
          <span>{isDE?"NICHT ANGEMELDET — DATEN NUR LOKAL":"NOT SIGNED IN — LOCAL ONLY"}</span>
          <button onClick={() => showToast("Supabase + Clerk Keys fehlen")} style={{ background:"none", border:`1px solid ${D.amber}`, borderRadius:D.radiusXs, padding:"1px 7px", fontSize:10, color:D.amber, letterSpacing:".03em" }}>
            {isDE?"ANMELDEN":"SIGN IN"}
          </button>
        </div>

        {/* Tabs — same padding as content so text aligns with fields */}
        <div style={{ maxWidth:D.maxW, margin:"0 auto", display:"flex", overflowX:"auto", borderTop:`1px solid ${D.line}`, padding:"0 16px" }}>
          {t.tabs.map((label, i) => (
            <button key={i} onClick={() => setTab(i)} style={{ flex:"0 0 auto", padding:"10px 0", marginRight:20, fontSize:11, fontWeight:500, letterSpacing:".06em", textTransform:"uppercase", border:"none", borderBottom:`1.5px solid ${tab===i?D.green:"transparent"}`, background:"none", color:tab===i?D.text:D.muted, whiteSpace:"nowrap" }}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Content ── */}
      <div style={{ maxWidth:D.maxW, margin:"0 auto", padding:"20px 16px 80px" }}>

        {/* ══ TAB 0: INVOICE ══ */}
        {tab===0 && <>
          {editingInv && (
            <div style={{ background:D.greenBg, border:`1px solid ${D.greenBorder}`, borderRadius:D.radiusSm, padding:"9px 12px", marginBottom:12, display:"flex", justifyContent:"space-between", alignItems:"center", fontSize:12, color:D.green }}>
              <span>{isDE?"Bearbeitung:":"Editing:"} {editingInv.meta?.number}</span>
              <ActionBtn onClick={cancelEdit} color="red">{t.cancelEdit}</ActionBtn>
            </div>
          )}

          {/* §14 legal checklist */}
          <div style={{ background:D.greenBg, border:`1px solid ${D.greenBorder}`, borderRadius:D.radius, padding:"12px 14px", marginBottom:12 }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
              <span style={{ fontSize:11, fontWeight:600, letterSpacing:".05em", color:D.green }}>§14 USTG — PFLICHTANGABEN</span>
              <button onClick={() => setShowLegal(v=>!v)} style={{ background:"none", border:"none", fontSize:11, color:D.green, cursor:"pointer", letterSpacing:".03em" }}>
                {showLegal ? (isDE?"AUSBLENDEN":"HIDE") : (isDE?"ANZEIGEN":"SHOW")}
              </button>
            </div>
            {showLegal && (
              <ul style={{ marginTop:10, listStyle:"none" }}>
                {t.legal.map((item,i) => (
                  <li key={i} style={{ fontSize:11, color:D.dim, padding:"2px 0", display:"flex", gap:8 }}>
                    <span style={{ color:D.green, flexShrink:0 }}>✓</span>{item}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Voice input */}
          <Card>
            <SecHd>{isDE?"Spracheingabe":"Voice Input"}</SecHd>
            <div style={{ fontSize:11, color:D.muted, marginBottom:10, lineHeight:1.6 }}>{t.voiceHelp}</div>
            <button
              onClick={listening ? stopVoice : startVoice}
              style={{ display:"flex", alignItems:"center", gap:8, padding:"9px 16px", fontSize:12, fontWeight:500, letterSpacing:".03em", borderRadius:D.radiusSm, border:`1px solid ${listening?D.redBorder:D.line2}`, background:listening?D.redBg:"transparent", color:listening?D.red:D.dim, cursor:"pointer" }}
            >
              <div style={{ width:6, height:6, borderRadius:"50%", background:"currentColor", animation:listening?"vpulse .8s ease infinite":"" }}/>
              {listening ? t.voiceListening : t.voiceHint}
            </button>
            {parsedVoice && (
              <div style={{ background:D.greenBg, border:`1px solid ${D.greenBorder}`, borderRadius:D.radiusSm, padding:"10px 12px", marginTop:10, fontSize:12, color:D.green, lineHeight:1.7 }}>
                <strong>{t.voiceParsed}:</strong> "{parsedVoice.transcript?.slice(0,60)}…"<br/>
                {parsedVoice.recipientName && <span>→ {isDE?"Empfänger":"Recipient"}: <strong>{parsedVoice.recipientName}</strong>{"  "}</span>}
                {parsedVoice.description  && <span>→ <strong>{parsedVoice.description}</strong>{"  "}</span>}
                {parsedVoice.qty          && <span>→ {parsedVoice.qty} {parsedVoice.unit}{"  "}</span>}
                {parsedVoice.unitPrice    && <span>→ {fmt(parsedVoice.unitPrice)}</span>}
              </div>
            )}
          </Card>

          {/* Sender */}
          <SecHd>{t.sender} <Badge>§14</Badge></SecHd>
          <Card>
            <div style={{ display:"flex", gap:8, marginBottom:14 }}>
              <GhostBtn onClick={loadProfile} style={{ flex:1 }}>{profileSaved ? "↓ "+t.senderLoad : (isDE?"Kein Profil":"No profile")}</GhostBtn>
              <GhostBtn onClick={saveProfile} color="green" style={{ flex:1 }}>↑ {t.saveProfile}</GhostBtn>
            </div>
            {/* Logo upload */}
            <input ref={fileRef} type="file" accept="image/*" style={{ display:"none" }} onChange={handleLogoFile}/>
            {logoBase64 ? (
              <div style={{ display:"flex", alignItems:"center", gap:10, padding:"8px 0", marginBottom:12 }}>
                <img src={logoBase64} alt="Logo" style={{ width:36, height:36, objectFit:"contain", borderRadius:D.radiusXs, border:`1px solid ${D.line}` }}/>
                <span style={{ flex:1, fontSize:12, color:D.dim }}>{t.logoLoaded}</span>
                <GhostBtn onClick={() => fileRef.current?.click()}>{t.logoChange}</GhostBtn>
                <GhostBtn onClick={() => setLogoBase64(null)} color="red">{t.logoRemove}</GhostBtn>
              </div>
            ) : (
              <div onClick={() => fileRef.current?.click()} style={{ border:`1px dashed ${D.line2}`, borderRadius:D.radiusSm, padding:"16px", textAlign:"center", cursor:"pointer", color:D.muted, fontSize:13, marginBottom:12 }}>
                <div style={{ fontSize:20, marginBottom:4 }}>↑</div>
                <div>{t.logoUpload}</div>
              </div>
            )}
            <Field label={t.fullName} required><Inp value={sender.name}   onChange={v=>setSender(p=>({...p,name:v}))}   placeholder={isDE?"Max Mustermann":"John Smith"}/></Field>
            <Field label={t.street}   required><Inp value={sender.street} onChange={v=>setSender(p=>({...p,street:v}))} placeholder={isDE?"Musterstraße 1":"123 Main St"}/></Field>
            <Field label={t.city}     required><Inp value={sender.city}   onChange={v=>setSender(p=>({...p,city:v}))}   placeholder={isDE?"10115 Berlin":"New York, NY 10001"}/></Field>
            <Field label={t.taxId}><Inp value={sender.taxId} onChange={v=>setSender(p=>({...p,taxId:v}))} placeholder={isDE?"123/456/78901":"12-3456789"}/></Field>
            <Field label={t.email}><Inp value={sender.email} onChange={v=>setSender(p=>({...p,email:v}))} type="email" placeholder="me@domain.com"/></Field>
          </Card>

          {/* Recipient */}
          <SecHd>{t.recipient} <Badge>§14</Badge></SecHd>
          <Card>
            {clients.length > 0 && (
              <div style={{ marginBottom:12 }}>
                <label style={{ display:"block", fontSize:11, fontWeight:500, letterSpacing:".04em", textTransform:"uppercase", color:D.muted, marginBottom:6 }}>
                  {isDE?"Schnellauswahl":"Quick select"}
                </label>
                <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                  {clients.slice(0,3).map(c => <ActionBtn key={c.id} onClick={()=>useClient(c)}>{c.name}</ActionBtn>)}
                  {clients.length>3 && <ActionBtn onClick={()=>setTab(3)}>+{clients.length-3}</ActionBtn>}
                </div>
              </div>
            )}
            <Field label={t.fullName} required><Inp value={recipient.name}   onChange={v=>{clearVoice("recipientName");setRecipient(p=>({...p,name:v}));}} placeholder={isDE?"Muster GmbH":"Acme Corp"} voice={!!voiceFields.recipientName}/></Field>
            <Field label={t.street}><Inp value={recipient.street} onChange={v=>setRecipient(p=>({...p,street:v}))}/></Field>
            <Field label={t.city}><Inp value={recipient.city}     onChange={v=>setRecipient(p=>({...p,city:v}))}/></Field>
            <Field label={t.email}><Inp value={recipient.email}   onChange={v=>setRecipient(p=>({...p,email:v}))} type="email"/></Field>
            <Field label={t.phone}><Inp value={recipient.phone}   onChange={v=>setRecipient(p=>({...p,phone:v}))}/></Field>
          </Card>

          {/* Invoice details */}
          <SecHd>{isDE?"Details":"Invoice Details"} <Badge>§14</Badge></SecHd>
          <Card>
            <Field label={t.invoiceNumber} required>
              <Inp value={meta.number} onChange={v=>setMeta(m=>({...m,number:v}))}/>
            </Field>
            <Grid2>
              <Field label={t.invoiceDate} required><DateInp value={meta.invoiceDate} onChange={v=>setMeta(m=>({...m,invoiceDate:v}))}/></Field>
              <Field label={t.serviceDate} required><DateInp value={meta.serviceDate} onChange={v=>setMeta(m=>({...m,serviceDate:v}))}/></Field>
            </Grid2>
            <Field label={t.paymentTerms}><Sel value={meta.paymentTerms} onChange={v=>setMeta(m=>({...m,paymentTerms:v}))} options={t.paymentOptions}/></Field>
          </Card>

          {/* Kleinunternehmer */}
          {isDE && (
            <Card>
              <label style={{ display:"flex", alignItems:"center", gap:10, cursor:"pointer", fontSize:13, color:D.text2 }}>
                <input type="checkbox" checked={klein} onChange={e=>setKlein(e.target.checked)}/>
                {t.kleinunternehmer}
              </label>
              {klein && <div style={{ marginTop:10, fontSize:12, color:D.amber, background:D.amberBg, border:`1px solid ${D.amberBorder}`, borderRadius:D.radiusSm, padding:"8px 10px" }}>{t.kleinNote}</div>}
            </Card>
          )}

          {/* Line items */}
          <SecHd>{t.items} <Badge>§14</Badge></SecHd>
          <Card>
            {items.map((item, idx) => {
              const c = calcItem(item, isDE, klein);
              return (
                <div key={item.id} style={{ background:D.bg2, border:`1px solid ${D.line}`, borderRadius:D.radiusSm, padding:14, marginBottom:8 }}>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
                    <span style={{ fontSize:10, fontWeight:500, letterSpacing:".08em", textTransform:"uppercase", color:D.muted }}>
                      {isDE?`POS ${idx+1}`:`ITEM ${idx+1}`}
                    </span>
                    {items.length > 1 && (
                      <button onClick={() => setItems(p=>p.filter(i=>i.id!==item.id))} style={{ background:"none", border:"none", color:D.muted, fontSize:16, lineHeight:1, cursor:"pointer", padding:"0 4px" }}>×</button>
                    )}
                  </div>
                  <Field label={t.description} required>
                    <Inp value={item.description} onChange={v=>{clearVoice("description_0");setItems(p=>p.map(i=>i.id===item.id?{...i,description:v}:i));}} placeholder={isDE?"Webdesign, Beratung…":"Consulting, Design…"} voice={idx===0 && !!voiceFields.description_0}/>
                  </Field>
                  <Grid2 style={{ gridTemplateColumns:"70px 1fr" }}>
                    <Field label={t.qty}>
                      <Inp type="number" value={item.qty} onChange={v=>{clearVoice("qty_0");setItems(p=>p.map(i=>i.id===item.id?{...i,qty:v}:i));}} voice={idx===0 && !!voiceFields.qty_0}/>
                    </Field>
                    <Field label={t.unit}>
                      <Sel value={item.unit||t.units[0]} onChange={v=>setItems(p=>p.map(i=>i.id===item.id?{...i,unit:v}:i))} options={t.units}/>
                    </Field>
                  </Grid2>
                  <Grid2 style={klein?{gridTemplateColumns:"1fr"}:{}}>
                    <Field label={t.unitPrice}>
                      <Inp type="number" value={item.unitPrice} onChange={v=>{clearVoice("unitPrice_0");setItems(p=>p.map(i=>i.id===item.id?{...i,unitPrice:v}:i));}} placeholder="0.00" voice={idx===0 && !!voiceFields.unitPrice_0}/>
                    </Field>
                    {!klein && (
                      <Field label={t.vatRate}>
                        <Sel value={item.vatRate||t.vatOptions[0]} onChange={v=>setItems(p=>p.map(i=>i.id===item.id?{...i,vatRate:v}:i))} options={t.vatOptions}/>
                      </Field>
                    )}
                  </Grid2>
                  <div style={{ textAlign:"right", fontSize:12, color:D.muted }}>
                    {isDE?"Netto:":"Sub:"} <strong style={{ color:D.text2 }}>{fmt(c.net)}</strong>
                    {!klein && <span style={{ marginLeft:10 }}>{isDE?"Brutto:":"Gross:"} <strong style={{ color:D.text2 }}>{fmt(c.gross)}</strong></span>}
                  </div>
                </div>
              );
            })}
            <Btn variant="secondary" onClick={() => setItems(p=>[...p,blank.item()])} style={{ marginTop:4 }}>{t.addItem}</Btn>
            <div style={{ background:D.bg2, borderRadius:D.radiusSm, padding:"12px 14px", marginTop:12 }}>
              <div style={{ display:"flex", justifyContent:"space-between", fontSize:13, color:D.dim, padding:"3px 0" }}><span>{t.subtotal}</span><span>{fmt(totals.net)}</span></div>
              {!klein && <div style={{ display:"flex", justifyContent:"space-between", fontSize:13, color:D.dim, padding:"3px 0" }}><span>{t.vatTotal}</span><span>{fmt(totals.vat)}</span></div>}
              {klein && isDE && <div style={{ display:"flex", justifyContent:"space-between", fontSize:13, color:D.dim, padding:"3px 0" }}><span>Steuer</span><span>§19: —</span></div>}
              <div style={{ display:"flex", justifyContent:"space-between", fontFamily:D.serif, fontSize:18, letterSpacing:"-0.01em", padding:"10px 0 0", marginTop:8, borderTop:`1px solid ${D.line}` }}>
                <span>{t.total}</span>
                <span style={{ color:D.green }}>{fmt(totals.gross)}</span>
              </div>
            </div>
          </Card>

          {/* Bank details */}
          <SecHd>{t.bankDetails}</SecHd>
          <Card>
            {isDE ? (
              <>
                <Grid2>
                  <Field label={t.iban}><Inp value={sender.iban} onChange={v=>setSender(p=>({...p,iban:v}))} placeholder="DE89…"/></Field>
                  <Field label={t.bic}><Inp value={sender.bic}   onChange={v=>setSender(p=>({...p,bic:v}))}  placeholder="COBADEFFXXX"/></Field>
                </Grid2>
                <Field label={t.bank}><Inp value={sender.bank} onChange={v=>setSender(p=>({...p,bank:v}))} placeholder="Commerzbank"/></Field>
              </>
            ) : (
              <>
                <Field label={t.iban}><Inp value={sender.iban} onChange={v=>setSender(p=>({...p,iban:v}))} placeholder="Routing / Account No."/></Field>
                <Grid2>
                  <Field label={t.bic}><Inp value={sender.bic}  onChange={v=>setSender(p=>({...p,bic:v}))}  placeholder="Bank Name"/></Field>
                  <Field label={t.bank}><Inp value={sender.bank} onChange={v=>setSender(p=>({...p,bank:v}))} placeholder="Zelle / Wire"/></Field>
                </Grid2>
              </>
            )}
          </Card>

          {/* Notes */}
          <Card>
            <Field label={t.notes}>
              <textarea value={meta.notes} onChange={e=>setMeta(m=>({...m,notes:e.target.value}))} rows={3} placeholder={isDE?"Zahlungsziel, Hinweise…":"Payment terms, notes…"} style={{ ...inputStyle() }}/>
            </Field>
          </Card>

          <Btn onClick={saveInvoice}>{editingInv ? t.saveChanges : t.saveInvoice}</Btn>
          <Btn variant="secondary" onClick={() => showToast(isDE?"PDF: @react-pdf im Vite-Projekt":"PDF: @react-pdf in Vite project")} style={{ marginTop:8 }}>↓ {t.exportPDF}</Btn>
          <Btn variant="secondary" onClick={() => showToast(isDE?"E-Mail wird geöffnet":"Opening email…")} style={{ marginTop:8 }}>{t.sendEmail}</Btn>
          <div style={{ fontSize:11, color:D.muted, lineHeight:1.6, padding:"10px 12px", background:D.amberBg, border:`1px solid ${D.amberBorder}`, borderRadius:D.radiusSm, marginTop:12 }}>
            ⚠ {t.disclaimer}
          </div>
        </>}

        {/* ══ TAB 1: RECEIPTS ══ */}
        {tab===1 && <>
          <SecHd>{t.addReceipt}</SecHd>
          <Card>
            <Grid2>
              <Field label={t.receiptDate}><DateInp value={newReceipt.date} onChange={v=>setNewReceipt(r=>({...r,date:v}))}/></Field>
              <Field label={t.receiptAmount} required><Inp type="number" value={newReceipt.amount} onChange={v=>setNewReceipt(r=>({...r,amount:v}))} placeholder="0.00"/></Field>
            </Grid2>
            <Field label={t.receiptCategory}><Sel value={newReceipt.category||t.categories[0]} onChange={v=>setNewReceipt(r=>({...r,category:v}))} options={t.categories}/></Field>
            <Field label={t.receiptNote}><Inp value={newReceipt.note} onChange={v=>setNewReceipt(r=>({...r,note:v}))} placeholder={isDE?"Notiz…":"Note…"}/></Field>
            <Btn onClick={saveReceipt}>{isDE?"Beleg speichern":"Save Receipt"}</Btn>
          </Card>

          <SecHd>{isDE?"Übersicht":"Summary"}</SecHd>
          <Card>
            <Seg
              options={[["all",t.periodAll],["month",t.periodMonth],["quarter",t.periodQuarter],["year",t.periodYear]]}
              value={period} onChange={setPeriod}
            />
            {period!=="all" && (
              <Grid2 style={{ marginBottom:14 }}>
                {period==="month"   && <Field label={isDE?"Monat":"Month"}><Sel value={t.months[selMonth]} onChange={v=>setSelMonth(t.months.indexOf(v))} options={t.months}/></Field>}
                {period==="quarter" && <Field label={isDE?"Quartal":"Quarter"}><Sel value={t.quarters[selQuarter]} onChange={v=>setSelQuarter(t.quarters.indexOf(v))} options={t.quarters}/></Field>}
                <Field label={isDE?"Jahr":"Year"}><Sel value={String(selYear)} onChange={v=>setSelYear(parseInt(v))} options={years.map(String)}/></Field>
              </Grid2>
            )}
            <MetricRow items={[
              { value:filteredReceipts.length, label:t.totalReceipts, color:D.text2 },
              { value:fmt(receiptTotal),        label:t.totalAmount,   color:D.green },
              { value:sortedCats.length,         label:t.byCategory,   color:D.dim   },
            ]}/>
            {sortedCats.map(([cat,amt]) => (
              <div key={cat} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"9px 0", borderBottom:`1px solid ${D.line}` }}>
                <div>
                  <div style={{ fontSize:13, color:D.text2 }}>{cat}</div>
                  <div style={{ height:3, background:D.line, borderRadius:2, marginTop:5, width:100 }}>
                    <div style={{ height:"100%", background:D.green, borderRadius:2, width:`${Math.round(amt/receiptTotal*100)}%` }}/>
                  </div>
                </div>
                <div style={{ textAlign:"right" }}>
                  <div style={{ fontFamily:D.serif, fontSize:15, letterSpacing:"-0.01em" }}>{fmt(amt)}</div>
                  <div style={{ fontSize:11, color:D.muted }}>{Math.round(amt/receiptTotal*100)||0}%</div>
                </div>
              </div>
            ))}
            {filteredReceipts.length===0 && <p style={{ fontSize:12, color:D.muted, textAlign:"center", padding:"12px 0" }}>{t.noReceipts}</p>}
            {filteredReceipts.length>0 && <Btn variant="secondary" onClick={exportSummary} style={{ marginTop:12 }}>↓ {t.exportSummary} ({filteredReceipts.length})</Btn>}
          </Card>

          {receipts.length > 0 && <>
            <SecHd>{isDE?"Alle Belege":"All Receipts"} <Badge color="amber">{receipts.length}</Badge></SecHd>
            <Card>
              {receipts.map(r => (
                <div key={r.id} style={{ display:"flex", alignItems:"center", gap:10, padding:"10px 0", borderBottom:`1px solid ${D.line}` }}>
                  <div style={{ width:32, height:32, borderRadius:D.radiusSm, background:D.bg2, border:`1px solid ${D.line}`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, fontFamily:D.serif, fontSize:14, color:D.muted }}>$</div>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontFamily:D.serif, fontSize:15, letterSpacing:"-0.01em" }}>{fmt(parseFloat(r.amount))}</div>
                    <div style={{ fontSize:11, color:D.muted, marginTop:2, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{r.date} · {r.category}{r.note?` · ${r.note}`:""}</div>
                  </div>
                  <button onClick={() => deleteReceipt(r.id)} style={{ background:"none", border:"none", color:D.muted, fontSize:14, cursor:"pointer", padding:"0 4px", flexShrink:0 }}>×</button>
                </div>
              ))}
            </Card>
          </>}
          {receipts.length===0 && <Empty text={isDE?"Noch keine Belege.":"No receipts yet."}/>}
        </>}

        {/* ══ TAB 2: INVOICES ══ */}
        {tab===2 && <>
          <MetricRow items={[
            { value:fmt(invTotals.open),    label:t.totalOpen.toUpperCase(),    color:D.amber },
            { value:fmt(invTotals.paid),    label:t.totalPaid.toUpperCase(),    color:D.green },
            { value:fmt(invTotals.overdue), label:t.totalOverdue.toUpperCase(), color:D.red   },
          ]}/>
          <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginBottom:14 }}>
            {[["all",t.filterAll],["open",t.filterOpen],["paid",t.filterPaid],["overdue",t.filterOverdue]].map(([k,lb]) => (
              <FilterBtn key={k} active={invFilter===k} onClick={() => setInvFilter(k)}>{lb}</FilterBtn>
            ))}
          </div>
          {filteredInvs.length===0 && <Empty text={t.noInvoices}/>}
          {filteredInvs.map(inv => {
            const st      = getStatus(inv);
            const invFmt  = inv.lang==="de" ? fmtDE : fmtUS;
            const stLabel = { paid:t.statusPaid, open:t.statusOpen, overdue:t.statusOverdue };
            return (
              <div key={inv.id} style={{ background:D.bg1, border:`1px solid ${D.line}`, borderRadius:D.radius, padding:"14px 16px", marginBottom:8 }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:10 }}>
                  <div>
                    <div style={{ fontFamily:D.serif, fontSize:15, letterSpacing:"-0.01em", marginBottom:2 }}>{inv.meta?.number}</div>
                    <div style={{ fontSize:12, color:D.dim }}>{inv.recipient?.name||"—"}</div>
                    <div style={{ fontSize:11, color:D.muted, marginTop:1 }}>{inv.meta?.invoiceDate}</div>
                  </div>
                  <div style={{ textAlign:"right" }}>
                    <div style={{ fontFamily:D.serif, fontSize:17, letterSpacing:"-0.02em", marginBottom:4 }}>{invFmt(inv.totals?.gross)}</div>
                    <StatusTag status={st} labels={stLabel}/>
                  </div>
                </div>
                <div style={{ display:"flex", gap:5, flexWrap:"wrap", marginBottom:10 }}>
                  <Badge color={inv.lang==="de"?"green":"amber"}>{inv.lang==="de"?"DE":"US"}</Badge>
                  {inv.meta?.paymentTerms && <Badge>{inv.meta.paymentTerms}</Badge>}
                  {inv.klein && <Badge color="amber">§19</Badge>}
                </div>
                <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                  <ActionBtn onClick={() => togglePaid(inv.id)} color={st==="paid"?"amber":"green"}>
                    {st==="paid" ? t.markUnpaid : t.markPaid}
                  </ActionBtn>
                  {!inv.paid && <ActionBtn onClick={() => startEdit(inv)}>{t.editInvoice}</ActionBtn>}
                  {st!=="paid" && <ActionBtn onClick={() => setReminderModal({...inv,_rt:buildReminderText(inv)})} color="amber">{t.sendReminder}</ActionBtn>}
                  <ActionBtn onClick={() => showToast(isDE?"PDF: @react-pdf im Vite-Projekt":"PDF: @react-pdf in Vite")} color="green">PDF</ActionBtn>
                  <ActionBtn onClick={() => deleteInvoice(inv.id)} color="red">×</ActionBtn>
                </div>
              </div>
            );
          })}
        </>}

        {/* ══ TAB 3: CLIENTS ══ */}
        {tab===3 && <>
          <SecHd>{t.addClient}</SecHd>
          <Card>
            <Field label={t.fullName} required><Inp value={newClient.name}   onChange={v=>setNewClient(p=>({...p,name:v}))}   placeholder={isDE?"Muster GmbH":"Acme Corp"}/></Field>
            <Field label={t.email}><Inp value={newClient.email}  onChange={v=>setNewClient(p=>({...p,email:v}))}  type="email"/></Field>
            <Field label={t.phone}><Inp value={newClient.phone}  onChange={v=>setNewClient(p=>({...p,phone:v}))}/></Field>
            <Field label={t.street}><Inp value={newClient.street} onChange={v=>setNewClient(p=>({...p,street:v}))}/></Field>
            <Field label={t.city}><Inp value={newClient.city}    onChange={v=>setNewClient(p=>({...p,city:v}))}/></Field>
            <Btn onClick={saveClient}>{t.addClient}</Btn>
          </Card>
          {clients.length===0 && <Empty text={t.noClients}/>}
          {clients.map(c => (
            <div key={c.id} style={{ background:D.bg1, border:`1px solid ${D.line}`, borderRadius:D.radius, padding:"12px 14px", marginBottom:8, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
              <div>
                <div style={{ fontSize:14, fontWeight:500, color:D.text2 }}>{c.name}</div>
                {(c.email||c.phone) && <div style={{ fontSize:12, color:D.muted, marginTop:2 }}>{c.email}{c.email&&c.phone?" · ":""}{c.phone}</div>}
              </div>
              <div style={{ display:"flex", gap:6 }}>
                <ActionBtn onClick={() => useClient(c)} color="green">{t.useClient}</ActionBtn>
                <ActionBtn onClick={() => deleteClient(c.id)} color="red">×</ActionBtn>
              </div>
            </div>
          ))}
        </>}
      </div>

      {/* ── Reminder Modal ── */}
      {reminderModal && (
        <div onClick={() => setReminderModal(null)} style={{ position:"fixed", inset:0, background:D.overlay, display:"flex", alignItems:"center", justifyContent:"center", zIndex:200, padding:16 }}>
          <div onClick={e => e.stopPropagation()} style={{ background:D.bg1, border:`1px solid ${D.line2}`, borderRadius:D.radiusLg, padding:22, maxWidth:480, width:"100%", maxHeight:"80vh", overflowY:"auto" }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
              <span style={{ fontFamily:D.serif, fontSize:17, letterSpacing:"-0.01em" }}>{t.sendReminder}</span>
              <button onClick={() => setReminderModal(null)} style={{ background:"none", border:"none", color:D.muted, fontSize:20, lineHeight:1, cursor:"pointer" }}>×</button>
            </div>
            <div style={{ background:D.bg2, border:`1px solid ${D.line}`, borderRadius:D.radiusSm, padding:"12px 14px", marginBottom:12 }}>
              <pre style={{ fontFamily:D.sans, fontSize:12, color:D.text2, whiteSpace:"pre-wrap", lineHeight:1.7, margin:0 }}>{reminderModal._rt}</pre>
            </div>
            <Btn onClick={() => { navigator.clipboard?.writeText(reminderModal._rt); showToast(isDE?"Kopiert":"Copied"); }}>{t.reminderCopy}</Btn>
          </div>
        </div>
      )}

      {/* ── Toast ── */}
      {toast && (
        <div style={{ position:"fixed", bottom:20, left:"50%", transform:"translateX(-50%)", background:D.bg3, color:D.text, padding:"8px 18px", borderRadius:D.radiusPill, fontSize:12, fontWeight:500, border:`1px solid ${D.line2}`, zIndex:999, whiteSpace:"nowrap" }}>
          {toast}
        </div>
      )}
    </div>
  );
}
