// src/components/InvoicePDF.jsx
// ─── Professionelles Rechnungs-PDF mit @react-pdf/renderer ────────────────────
// Verwendung:
//   import { InvoicePDFDocument, downloadInvoicePDF } from './InvoicePDF';
//
//   // Direkt downloaden:
//   await downloadInvoicePDF(inv);
//
//   // Oder als Preview rendern:
//   <PDFViewer><InvoicePDFDocument inv={inv} /></PDFViewer>

import {
  Document, Page, Text, View, StyleSheet, Image, Font, pdf,
} from '@react-pdf/renderer';

// ─── Fonts ────────────────────────────────────────────────────────────────────
// Helvetica ist in @react-pdf built-in — kein externes Laden nötig.
// Für eigene Fonts: Font.register({ family: 'Inter', src: '...' });

// ─── Helpers ─────────────────────────────────────────────────────────────────
const fmtDE = n => new Intl.NumberFormat('de-DE', { style:'currency', currency:'EUR' }).format(n||0);
const fmtUS = n => new Intl.NumberFormat('en-US', { style:'currency', currency:'USD' }).format(n||0);

const calcItem = (item, isDE, klein) => {
  const qty   = parseFloat(item.qty)       || 0;
  const price = parseFloat(item.unitPrice) || 0;
  const net   = qty * price;
  let vatPct  = 0;
  if (!klein) {
    vatPct = isDE
      ? (item.vatRate === '19%' ? 19 : item.vatRate === '7%' ? 7 : 0)
      : (item.vatRate === 'Sales Tax' ? 8.875 : 0);
  }
  return { net, vatPct, vat: net * vatPct / 100, gross: net * (1 + vatPct / 100) };
};

// ─── Styles ───────────────────────────────────────────────────────────────────
const mkStyles = (accentHex) => StyleSheet.create({
  page:         { fontFamily:'Helvetica', fontSize:9, color:'#1A1A18', paddingBottom:50 },
  // Header
  header:       { backgroundColor:accentHex, padding:'24 28 20 28', flexDirection:'row', justifyContent:'space-between', alignItems:'flex-start' },
  headerLeft:   { flexDirection:'row', alignItems:'center', gap:10 },
  logoBox:      { width:36, height:36, borderRadius:6, backgroundColor:'rgba(255,255,255,0.2)', justifyContent:'center', alignItems:'center' },
  logoImg:      { width:36, height:36, borderRadius:6 },
  logoFallback: { color:'#fff', fontSize:16, fontFamily:'Helvetica-Bold' },
  senderName:   { color:'#fff', fontSize:14, fontFamily:'Helvetica-Bold', marginBottom:2 },
  senderSub:    { color:'rgba(255,255,255,0.75)', fontSize:8 },
  headerRight:  { alignItems:'flex-end' },
  invLabel:     { color:'rgba(255,255,255,0.7)', fontSize:8, letterSpacing:1.5, marginBottom:3 },
  invNumber:    { color:'#fff', fontSize:16, fontFamily:'Helvetica-Bold', marginBottom:4 },
  invMeta:      { color:'rgba(255,255,255,0.8)', fontSize:8 },
  // Address block
  addrSection:  { flexDirection:'row', padding:'18 28 14 28', borderBottom:'0.5 solid #E4E4DF' },
  addrCol:      { flex:1 },
  addrLabel:    { fontSize:7, color:'#78786E', letterSpacing:1, textTransform:'uppercase', marginBottom:5, fontFamily:'Helvetica-Bold' },
  addrName:     { fontSize:9.5, fontFamily:'Helvetica-Bold', color:'#1A1A18', marginBottom:2 },
  addrLine:     { fontSize:8.5, color:'#444441', marginBottom:1.5 },
  // Payment terms pill
  termsPill:    { marginHorizontal:28, marginTop:10, marginBottom:4, backgroundColor:'#EFF6FF', borderRadius:4, padding:'4 8', alignSelf:'flex-start' },
  termsText:    { fontSize:8, color:accentHex, fontFamily:'Helvetica-Bold' },
  // Table
  tableWrap:    { marginHorizontal:28, marginTop:10 },
  tableHead:    { backgroundColor:accentHex, flexDirection:'row', padding:'5 6' },
  tableHeadTxt: { color:'#fff', fontSize:7.5, fontFamily:'Helvetica-Bold' },
  tableRow:     { flexDirection:'row', padding:'5 6', borderBottom:'0.3 solid #E4E4DF' },
  tableRowAlt:  { flexDirection:'row', padding:'5 6', borderBottom:'0.3 solid #E4E4DF', backgroundColor:'#F7F7F5' },
  cellDesc:     { flex:1 },
  cellQty:      { width:35, textAlign:'right' },
  cellUnit:     { width:35, textAlign:'left', paddingLeft:4, color:'#78786E' },
  cellPrice:    { width:52, textAlign:'right' },
  cellVat:      { width:32, textAlign:'right', color:'#78786E' },
  cellTotal:    { width:55, textAlign:'right', fontFamily:'Helvetica-Bold' },
  descMain:     { fontSize:8.5, color:'#1A1A18' },
  numTxt:       { fontSize:8.5, color:'#1A1A18' },
  // Totals
  totalsWrap:   { marginHorizontal:28, marginTop:6, alignItems:'flex-end' },
  totalRow:     { flexDirection:'row', justifyContent:'space-between', width:145, padding:'2 0' },
  totalLabel:   { fontSize:8.5, color:'#78786E' },
  totalVal:     { fontSize:8.5, color:'#78786E' },
  totalFinalBg: { backgroundColor:accentHex, borderRadius:4, padding:'5 8', flexDirection:'row', justifyContent:'space-between', width:145, marginTop:4 },
  totalFinalL:  { fontSize:10, fontFamily:'Helvetica-Bold', color:'#fff' },
  totalFinalR:  { fontSize:10, fontFamily:'Helvetica-Bold', color:'#fff' },
  kleinNote:    { fontSize:7.5, color:'#B45309', marginTop:2 },
  // Bank
  bankWrap:     { marginHorizontal:28, marginTop:14, backgroundColor:'#F7F7F5', borderRadius:4, padding:'8 10', width:160 },
  bankLabel:    { fontSize:7, color:'#78786E', letterSpacing:1, fontFamily:'Helvetica-Bold', marginBottom:4 },
  bankLine:     { fontSize:8, color:'#1A1A18', marginBottom:1.5 },
  // Notes
  notesWrap:    { marginHorizontal:28, marginTop:10 },
  notesLabel:   { fontSize:7, color:'#78786E', letterSpacing:1, fontFamily:'Helvetica-Bold', marginBottom:3 },
  notesTxt:     { fontSize:8.5, color:'#444441', lineHeight:1.5 },
  // Kleinunternehmer box
  kleinBox:     { marginHorizontal:28, marginTop:10, backgroundColor:'#FFFBEB', borderRadius:4, padding:'6 8', border:'0.5 solid #FDE68A' },
  kleinTxt:     { fontSize:8, color:'#B45309' },
  // Footer
  footer:       { position:'absolute', bottom:18, left:28, right:28, borderTop:'0.3 solid #E4E4DF', paddingTop:6, flexDirection:'row', justifyContent:'space-between' },
  footerTxt:    { fontSize:7, color:'#78786E' },
  footerCenter: { fontSize:7, color:'#78786E', textAlign:'center' },
});

// ─── PDF Document Component ───────────────────────────────────────────────────
export function InvoicePDFDocument({ inv }) {
  const isDE    = inv.lang === 'de';
  const fmt     = isDE ? fmtDE : fmtUS;
  const accent  = isDE ? '#1D4ED8' : '#0F766E';
  const styles  = mkStyles(accent);

  const totals  = inv.totals || { net:0, vat:0, gross:0 };
  const { iban, bic, bank } = inv.sender || {};
  const hasBankInfo = iban || bic || bank;

  return (
    <Document title={inv.meta?.number || 'Invoice'} author={inv.sender?.name || ''}>
      <Page size="A4" style={styles.page}>

        {/* ── Header ── */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            {inv.logoBase64
              ? <Image src={inv.logoBase64} style={styles.logoImg}/>
              : <View style={styles.logoBox}><Text style={styles.logoFallback}>✦</Text></View>
            }
            <View>
              <Text style={styles.senderName}>{inv.sender?.name || (isDE ? 'Mein Unternehmen' : 'My Business')}</Text>
              <Text style={styles.senderSub}>{inv.sender?.city || ''}</Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            <Text style={styles.invLabel}>{isDE ? 'RECHNUNG' : 'INVOICE'}</Text>
            <Text style={styles.invNumber}>{inv.meta?.number || ''}</Text>
            <Text style={styles.invMeta}>{isDE ? 'Datum: ' : 'Date: '}{inv.meta?.invoiceDate || ''}</Text>
            {inv.meta?.serviceDate && (
              <Text style={styles.invMeta}>{isDE ? 'Leistung: ' : 'Service: '}{inv.meta.serviceDate}</Text>
            )}
          </View>
        </View>

        {/* ── Address block ── */}
        <View style={styles.addrSection}>
          <View style={styles.addrCol}>
            <Text style={styles.addrLabel}>{isDE ? 'VON' : 'FROM'}</Text>
            <Text style={styles.addrName}>{inv.sender?.name || ''}</Text>
            {inv.sender?.street && <Text style={styles.addrLine}>{inv.sender.street}</Text>}
            {inv.sender?.city   && <Text style={styles.addrLine}>{inv.sender.city}</Text>}
            {inv.sender?.taxId  && <Text style={styles.addrLine}>{isDE ? 'St-Nr: ' : 'EIN: '}{inv.sender.taxId}</Text>}
            {inv.sender?.email  && <Text style={styles.addrLine}>{inv.sender.email}</Text>}
          </View>
          <View style={styles.addrCol}>
            <Text style={styles.addrLabel}>{isDE ? 'AN' : 'BILL TO'}</Text>
            <Text style={styles.addrName}>{inv.recipient?.name || ''}</Text>
            {inv.recipient?.street && <Text style={styles.addrLine}>{inv.recipient.street}</Text>}
            {inv.recipient?.city   && <Text style={styles.addrLine}>{inv.recipient.city}</Text>}
            {inv.recipient?.email  && <Text style={styles.addrLine}>{inv.recipient.email}</Text>}
            {inv.recipient?.phone  && <Text style={styles.addrLine}>{inv.recipient.phone}</Text>}
          </View>
        </View>

        {/* ── Payment terms ── */}
        {inv.meta?.paymentTerms && (
          <View style={styles.termsPill}>
            <Text style={styles.termsText}>{isDE ? 'Zahlungsziel: ' : 'Terms: '}{inv.meta.paymentTerms}</Text>
          </View>
        )}

        {/* ── Line items table ── */}
        <View style={styles.tableWrap}>
          <View style={styles.tableHead}>
            <Text style={[styles.tableHeadTxt, styles.cellDesc]}>{isDE ? 'Leistung' : 'Description'}</Text>
            <Text style={[styles.tableHeadTxt, styles.cellQty]}>{isDE ? 'Menge' : 'Qty'}</Text>
            <Text style={[styles.tableHeadTxt, styles.cellUnit]}>{isDE ? 'Einh.' : 'Unit'}</Text>
            <Text style={[styles.tableHeadTxt, styles.cellPrice]}>{isDE ? 'Preis' : 'Price'}</Text>
            {!inv.klein && <Text style={[styles.tableHeadTxt, styles.cellVat]}>{isDE ? 'MwSt' : 'Tax'}</Text>}
            <Text style={[styles.tableHeadTxt, styles.cellTotal]}>{isDE ? 'Gesamt' : 'Total'}</Text>
          </View>

          {(inv.items || []).map((item, idx) => {
            const c = calcItem(item, isDE, inv.klein);
            const rowStyle = idx % 2 === 1 ? styles.tableRowAlt : styles.tableRow;
            return (
              <View key={item.id || idx} style={rowStyle} wrap={false}>
                <Text style={[styles.descMain, styles.cellDesc]}>{item.description || ''}</Text>
                <Text style={[styles.numTxt, styles.cellQty]}>{item.qty || ''}</Text>
                <Text style={[styles.numTxt, styles.cellUnit]}>{item.unit || ''}</Text>
                <Text style={[styles.numTxt, styles.cellPrice]}>{fmt(parseFloat(item.unitPrice)||0)}</Text>
                {!inv.klein && <Text style={[styles.numTxt, styles.cellVat]}>{c.vatPct > 0 ? c.vatPct + '%' : '0%'}</Text>}
                <Text style={[styles.numTxt, styles.cellTotal]}>{fmt(c.gross)}</Text>
              </View>
            );
          })}
        </View>

        {/* ── Totals ── */}
        <View style={styles.totalsWrap}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>{isDE ? 'Nettobetrag' : 'Subtotal'}</Text>
            <Text style={styles.totalVal}>{fmt(totals.net)}</Text>
          </View>
          {inv.klein
            ? <Text style={styles.kleinNote}>§ 19 UStG — keine Umsatzsteuer</Text>
            : <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>{isDE ? 'Umsatzsteuer' : 'Sales Tax'}</Text>
                <Text style={styles.totalVal}>{fmt(totals.vat)}</Text>
              </View>
          }
          <View style={[styles.totalFinalBg, { marginTop:6 }]}>
            <Text style={styles.totalFinalL}>{isDE ? 'Gesamtbetrag' : 'Total Due'}</Text>
            <Text style={styles.totalFinalR}>{fmt(totals.gross)}</Text>
          </View>
        </View>

        {/* ── Bank details ── */}
        {hasBankInfo && (
          <View style={styles.bankWrap}>
            <Text style={styles.bankLabel}>{isDE ? 'BANKVERBINDUNG' : 'PAYMENT DETAILS'}</Text>
            {iban && <Text style={styles.bankLine}>{isDE ? 'IBAN: ' : 'Account: '}{iban}</Text>}
            {bic  && <Text style={styles.bankLine}>{isDE ? 'BIC: '  : 'Bank: '  }{bic}</Text>}
            {bank && <Text style={styles.bankLine}>{isDE ? 'Bank: ' : 'Method: '}{bank}</Text>}
          </View>
        )}

        {/* ── Notes ── */}
        {inv.meta?.notes && (
          <View style={styles.notesWrap}>
            <Text style={styles.notesLabel}>{isDE ? 'HINWEISE' : 'NOTES'}</Text>
            <Text style={styles.notesTxt}>{inv.meta.notes}</Text>
          </View>
        )}

        {/* ── Kleinunternehmer notice ── */}
        {inv.klein && isDE && (
          <View style={styles.kleinBox}>
            <Text style={styles.kleinTxt}>
              Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.
            </Text>
          </View>
        )}

        {/* ── Footer ── */}
        <View style={styles.footer} fixed>
          <Text style={styles.footerTxt}>{inv.sender?.name || ''}</Text>
          <Text style={styles.footerCenter}>
            {isDE
              ? 'Diese Rechnung wurde maschinell erstellt und ist ohne Unterschrift gültig.'
              : 'This invoice was computer-generated and is valid without a signature.'}
          </Text>
          <Text style={styles.footerTxt} render={({ pageNumber, totalPages }) => `${isDE ? 'Seite' : 'Page'} ${pageNumber} / ${totalPages}`}/>
        </View>

      </Page>
    </Document>
  );
}

// ─── Download helper ──────────────────────────────────────────────────────────
export async function downloadInvoicePDF(inv) {
  const blob     = await pdf(<InvoicePDFDocument inv={inv}/>).toBlob();
  const url      = URL.createObjectURL(blob);
  const filename = (inv.meta?.number || 'invoice').replace(/[^a-zA-Z0-9\-_]/g, '-') + '.pdf';
  Object.assign(document.createElement('a'), { href:url, download:filename }).click();
  URL.revokeObjectURL(url);
}
