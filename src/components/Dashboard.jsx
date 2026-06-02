// src/components/Dashboard.jsx
// ─── Dashboard / Monatsübersicht (Sprint 8) ───────────────────────────────────
// Zeigt: Umsatz pro Monat, offene Rechnungen, Ausgaben nach Kategorie,
//        Cashflow-Vergleich Einnahmen vs. Ausgaben.
//
// Abhängigkeit: npm install recharts
// Wird als neuer Tab "Dashboard" in InvoiceApp integriert.

import { useMemo } from "react";
import {
  BarChart, Bar, LineChart, Line,
  XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";

// ─── Helpers ─────────────────────────────────────────────────────────────────
const fmtDE = n => new Intl.NumberFormat("de-DE", { style:"currency", currency:"EUR" }).format(n||0);
const fmtUS = n => new Intl.NumberFormat("en-US", { style:"currency", currency:"USD" }).format(n||0);

const MONTHS_DE = ["Jan","Feb","Mär","Apr","Mai","Jun","Jul","Aug","Sep","Okt","Nov","Dez"];
const MONTHS_EN = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

const CHART_COLORS = ["#1D4ED8","#0F766E","#7C3AED","#B45309","#DC2626","#15803D","#0369A1","#9333EA"];

// ─── Data processors ─────────────────────────────────────────────────────────
function buildMonthlyRevenue(history, year, isDE) {
  const months = MONTHS_DE; // Labels
  const data = months.map((m, i) => ({
    month: isDE ? MONTHS_DE[i] : MONTHS_EN[i],
    paid: 0, open: 0, overdue: 0,
  }));

  history.forEach(inv => {
    if (!inv.meta?.invoiceDate) return;
    const d = new Date(inv.meta.invoiceDate);
    if (d.getFullYear() !== year) return;
    const m = d.getMonth();
    const gross = inv.totals?.gross || 0;
    if (inv.paid) data[m].paid += gross;
    else {
      const due = new Date(inv.meta.invoiceDate);
      due.setDate(due.getDate() + parseInt(inv.meta.paymentTerms?.match(/\d+/)?.[0] || 30));
      if (due.toISOString().slice(0,10) < new Date().toISOString().slice(0,10)) data[m].overdue += gross;
      else data[m].open += gross;
    }
  });
  return data;
}

function buildExpensesByCategory(receipts, year) {
  const filtered = receipts.filter(r => r.date && new Date(r.date).getFullYear() === year);
  const byCat = {};
  filtered.forEach(r => {
    const k = r.category || "Sonstiges";
    byCat[k] = (byCat[k] || 0) + (parseFloat(r.amount) || 0);
  });
  return Object.entries(byCat)
    .sort((a, b) => b[1] - a[1])
    .map(([name, value]) => ({ name, value }));
}

function buildCashflow(history, receipts, year, isDE) {
  const months = isDE ? MONTHS_DE : MONTHS_EN;
  const data = months.map((m, i) => ({ month: m, revenue: 0, expenses: 0, net: 0 }));

  history.forEach(inv => {
    if (!inv.paid || !inv.meta?.invoiceDate) return;
    const d = new Date(inv.meta.invoiceDate);
    if (d.getFullYear() !== year) return;
    data[d.getMonth()].revenue += inv.totals?.gross || 0;
  });

  receipts.forEach(r => {
    if (!r.date) return;
    const d = new Date(r.date);
    if (d.getFullYear() !== year) return;
    data[d.getMonth()].expenses += parseFloat(r.amount) || 0;
  });

  data.forEach(d => { d.net = d.revenue - d.expenses; });
  return data;
}

function buildKPIs(history, receipts, year) {
  const yearHistory  = history.filter(inv => inv.meta?.invoiceDate?.startsWith(String(year)));
  const yearReceipts = receipts.filter(r => r.date?.startsWith(String(year)));

  const totalRevenue = yearHistory.filter(i => i.paid).reduce((a, i) => a + (i.totals?.gross||0), 0);
  const openRevenue  = yearHistory.filter(i => !i.paid).reduce((a, i) => a + (i.totals?.gross||0), 0);
  const totalExpenses= yearReceipts.reduce((a, r) => a + (parseFloat(r.amount)||0), 0);
  const avgInvoice   = yearHistory.length ? totalRevenue / yearHistory.filter(i=>i.paid).length : 0;

  const now = new Date().toISOString().slice(0,10);
  const overdueCount = yearHistory.filter(inv => {
    if (inv.paid) return false;
    const d = new Date(inv.meta.invoiceDate);
    d.setDate(d.getDate() + parseInt(inv.meta.paymentTerms?.match(/\d+/)?.[0]||30));
    return d.toISOString().slice(0,10) < now;
  }).length;

  return { totalRevenue, openRevenue, totalExpenses, avgInvoice, overdueCount, invoiceCount: yearHistory.length };
}

// ─── Custom Tooltip ───────────────────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label, fmt }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background:"var(--color-background-primary)", border:"0.5px solid var(--color-border-secondary)", borderRadius:8, padding:"8px 12px", fontSize:12 }}>
      <p style={{ fontWeight:500, marginBottom:4 }}>{label}</p>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color, display:"flex", justifyContent:"space-between", gap:16 }}>
          <span>{p.name}</span>
          <strong>{fmt(p.value)}</strong>
        </div>
      ))}
    </div>
  );
};

// ─── Dashboard Component ──────────────────────────────────────────────────────
export default function Dashboard({ history = [], receipts = [], lang = "de", selectedYear }) {
  const isDE  = lang === "de";
  const fmt   = isDE ? fmtDE : fmtUS;
  const year  = selectedYear || new Date().getFullYear();
  const months = isDE ? MONTHS_DE : MONTHS_EN;

  const kpis         = useMemo(() => buildKPIs(history, receipts, year), [history, receipts, year]);
  const monthlyRev   = useMemo(() => buildMonthlyRevenue(history, year, isDE), [history, year, isDE]);
  const expenseCats  = useMemo(() => buildExpensesByCategory(receipts, year), [receipts, year]);
  const cashflow     = useMemo(() => buildCashflow(history, receipts, year, isDE), [history, receipts, year, isDE]);

  const s = {
    section:    { marginBottom: 24 },
    sectionTitle:{ fontSize:11, fontWeight:600, color:"var(--color-text-secondary)", letterSpacing:".07em", textTransform:"uppercase", marginBottom:12 },
    kpiGrid:    { display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:8, marginBottom:20 },
    kpi:        { background:"var(--color-background-secondary)", borderRadius:8, padding:"10px 12px", textAlign:"center" },
    kpiVal:     { fontSize:18, fontWeight:500, marginBottom:2 },
    kpiLabel:   { fontSize:10, color:"var(--color-text-secondary)" },
    chartWrap:  { background:"var(--color-background-primary)", border:"0.5px solid var(--color-border-tertiary)", borderRadius:12, padding:"14px 10px", marginBottom:12 },
    chartTitle: { fontSize:13, fontWeight:500, marginBottom:12, paddingLeft:4 },
    empty:      { textAlign:"center", padding:"32px 0", color:"var(--color-text-secondary)", fontSize:13 },
  };

  const hasRevData   = monthlyRev.some(d => d.paid > 0 || d.open > 0);
  const hasCatData   = expenseCats.length > 0;
  const hasCashflow  = cashflow.some(d => d.revenue > 0 || d.expenses > 0);

  return (
    <div>
      {/* KPIs */}
      <div style={s.section}>
        <p style={s.sectionTitle}>{isDE ? `Übersicht ${year}` : `Overview ${year}`}</p>
        <div style={s.kpiGrid}>
          <div style={s.kpi}>
            <div style={{...s.kpiVal, color:"#15803D"}}>{fmt(kpis.totalRevenue)}</div>
            <div style={s.kpiLabel}>{isDE ? "Umsatz (bezahlt)" : "Revenue (paid)"}</div>
          </div>
          <div style={s.kpi}>
            <div style={{...s.kpiVal, color:"#B45309"}}>{fmt(kpis.openRevenue)}</div>
            <div style={s.kpiLabel}>{isDE ? "Offen" : "Outstanding"}</div>
          </div>
          <div style={s.kpi}>
            <div style={{...s.kpiVal, color:"#DC2626"}}>{fmt(kpis.totalExpenses)}</div>
            <div style={s.kpiLabel}>{isDE ? "Ausgaben" : "Expenses"}</div>
          </div>
          <div style={s.kpi}>
            <div style={{...s.kpiVal, color:"#1D4ED8"}}>{fmt(kpis.totalRevenue - kpis.totalExpenses)}</div>
            <div style={s.kpiLabel}>{isDE ? "Gewinn (netto)" : "Net profit"}</div>
          </div>
          <div style={s.kpi}>
            <div style={{...s.kpiVal}}>{kpis.invoiceCount}</div>
            <div style={s.kpiLabel}>{isDE ? "Rechnungen" : "Invoices"}</div>
          </div>
          <div style={s.kpi}>
            <div style={{...s.kpiVal, color: kpis.overdueCount > 0 ? "#DC2626" : "var(--color-text-primary)"}}>{kpis.overdueCount}</div>
            <div style={s.kpiLabel}>{isDE ? "Überfällig" : "Overdue"}</div>
          </div>
        </div>
      </div>

      {/* Monatlicher Umsatz */}
      <div style={s.chartWrap}>
        <p style={s.chartTitle}>{isDE ? "Monatlicher Umsatz" : "Monthly Revenue"}</p>
        {hasRevData ? (
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={monthlyRev} margin={{ top:0, right:8, left:-10, bottom:0 }}>
              <XAxis dataKey="month" tick={{ fontSize:10, fill:"var(--color-text-secondary)" }} axisLine={false} tickLine={false}/>
              <YAxis tick={{ fontSize:10, fill:"var(--color-text-secondary)" }} axisLine={false} tickLine={false} tickFormatter={n => n >= 1000 ? `${(n/1000).toFixed(0)}k` : n}/>
              <Tooltip content={<CustomTooltip fmt={fmt}/>}/>
              <Bar dataKey="paid"    name={isDE?"Bezahlt":"Paid"}     fill="#15803D" radius={[3,3,0,0]} stackId="a"/>
              <Bar dataKey="open"    name={isDE?"Offen":"Open"}       fill="#B45309" radius={[0,0,0,0]} stackId="a"/>
              <Bar dataKey="overdue" name={isDE?"Überfällig":"Overdue"}fill="#DC2626" radius={[3,3,0,0]} stackId="a"/>
            </BarChart>
          </ResponsiveContainer>
        ) : <p style={s.empty}>{isDE ? "Noch keine Rechnungen für dieses Jahr." : "No invoices yet for this year."}</p>}
      </div>

      {/* Cashflow */}
      <div style={s.chartWrap}>
        <p style={s.chartTitle}>{isDE ? "Cashflow — Einnahmen vs. Ausgaben" : "Cashflow — Revenue vs. Expenses"}</p>
        {hasCashflow ? (
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={cashflow} margin={{ top:0, right:8, left:-10, bottom:0 }}>
              <XAxis dataKey="month" tick={{ fontSize:10, fill:"var(--color-text-secondary)" }} axisLine={false} tickLine={false}/>
              <YAxis tick={{ fontSize:10, fill:"var(--color-text-secondary)" }} axisLine={false} tickLine={false} tickFormatter={n => n >= 1000 ? `${(n/1000).toFixed(0)}k` : n}/>
              <Tooltip content={<CustomTooltip fmt={fmt}/>}/>
              <Line dataKey="revenue"  name={isDE?"Einnahmen":"Revenue"}  stroke="#15803D" strokeWidth={2} dot={false}/>
              <Line dataKey="expenses" name={isDE?"Ausgaben":"Expenses"}  stroke="#DC2626" strokeWidth={2} dot={false}/>
              <Line dataKey="net"      name={isDE?"Netto":"Net"}          stroke="#1D4ED8" strokeWidth={2} dot={false} strokeDasharray="4 2"/>
            </LineChart>
          </ResponsiveContainer>
        ) : <p style={s.empty}>{isDE ? "Noch keine Daten." : "No data yet."}</p>}
      </div>

      {/* Ausgaben nach Kategorie */}
      {hasCatData && (
        <div style={s.chartWrap}>
          <p style={s.chartTitle}>{isDE ? "Ausgaben nach Kategorie" : "Expenses by Category"}</p>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={expenseCats} cx="50%" cy="50%" outerRadius={70} dataKey="value" nameKey="name" label={({ name, percent }) => `${name} ${Math.round(percent*100)}%`} labelLine={false}>
                {expenseCats.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]}/>)}
              </Pie>
              <Tooltip formatter={(v) => fmt(v)}/>
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Top Kunden */}
      {history.length > 0 && (() => {
        const byClient = {};
        history.filter(i => i.paid && i.meta?.invoiceDate?.startsWith(String(year))).forEach(inv => {
          const k = inv.recipient?.name || "—";
          byClient[k] = (byClient[k] || 0) + (inv.totals?.gross || 0);
        });
        const top = Object.entries(byClient).sort((a,b) => b[1]-a[1]).slice(0, 5);
        if (!top.length) return null;
        const maxVal = top[0][1];
        return (
          <div style={s.chartWrap}>
            <p style={s.chartTitle}>{isDE ? "Top Kunden" : "Top Clients"}</p>
            {top.map(([name, val], i) => (
              <div key={i} style={{ marginBottom: 10 }}>
                <div style={{ display:"flex", justifyContent:"space-between", fontSize:12, marginBottom:3 }}>
                  <span style={{ color:"var(--color-text-primary)", fontWeight: i===0?"500":"400" }}>{name}</span>
                  <span style={{ color:"var(--color-text-secondary)" }}>{fmt(val)}</span>
                </div>
                <div style={{ height:5, background:"var(--color-background-secondary)", borderRadius:3, overflow:"hidden" }}>
                  <div style={{ height:"100%", width:`${(val/maxVal*100).toFixed(1)}%`, background: CHART_COLORS[i], borderRadius:3, transition:"width 0.4s" }}/>
                </div>
              </div>
            ))}
          </div>
        );
      })()}
    </div>
  );
}
