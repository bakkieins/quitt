// src/lib/erechnung.js
// ─── E-Rechnung Generator (Sprint 6) ─────────────────────────────────────────
// Erzeugt ZUGFeRD 2.3 / XRechnung 3.0 konforme XML-Dateien.
// Standard: EN 16931 (europäische Norm für elektronische Rechnungen)
//
// Ab 01.01.2027: Pflicht für alle deutschen B2B-Rechnungen (MwSt-pflichtige).
// Kleinunternehmer nach §19 UStG: vorerst ausgenommen, empfohlen trotzdem.
//
// Verwendung:
//   import { generateXRechnung, generateZUGFeRD } from './erechnung';
//
//   // XRechnung XML (für Bundesbehörden, große Unternehmen):
//   const xml = generateXRechnung(invoice);
//   downloadXML(xml, invoice.meta.number + '.xml');
//
//   // ZUGFeRD (PDF mit eingebettetem XML — für alle anderen):
//   // → wird in InvoicePDF.jsx integriert (Sprint 6b)
//   const xml = generateZUGFeRD(invoice);

// ─── Helpers ─────────────────────────────────────────────────────────────────

const pad2 = n => String(n).padStart(2, "0");

/** ISO 8601 Datum ohne Trennzeichen: 20260115 */
const isoDate = dateStr => {
  if (!dateStr) return "";
  return dateStr.replace(/-/g, "");
};

/** Betrag als String mit 2 Dezimalstellen */
const amt = n => (parseFloat(n) || 0).toFixed(2);

/** XML-Zeichen escapen */
const esc = s => String(s || "")
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;")
  .replace(/'/g, "&apos;");

/** MwSt-Kategoriecode nach EN 16931 */
function vatCategoryCode(vatRate, klein) {
  if (klein) return "E"; // Exempt
  if (vatRate === "0%") return "Z"; // Zero-rated
  return "S"; // Standard
}

/** Zahlungsziel in Tagen aus dem Freitext */
function parseDueDays(paymentTerms) {
  const match = paymentTerms?.match(/\d+/);
  return match ? parseInt(match[0]) : 30;
}

/** Fälligkeitsdatum berechnen */
function dueDate(invoiceDate, paymentTerms) {
  if (!invoiceDate) return "";
  const d = new Date(invoiceDate);
  const days = parseDueDays(paymentTerms);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10).replace(/-/g, "");
}

// ─── Line item calculator ─────────────────────────────────────────────────────
function calcItem(item, klein) {
  const qty   = parseFloat(item.qty)       || 0;
  const price = parseFloat(item.unitPrice) || 0;
  const net   = qty * price;
  let vatPct  = 0;
  if (!klein) {
    vatPct = item.vatRate === "19%" ? 19 : item.vatRate === "7%" ? 7 : 0;
  }
  return {
    net,
    vatPct,
    vat:   net * vatPct / 100,
    gross: net * (1 + vatPct / 100),
  };
}

// ─── Core XML builder ─────────────────────────────────────────────────────────
function buildCoreXML(inv, profile = "EN16931") {
  const isKlein = inv.klein ?? false;
  const items   = inv.items || [];
  const totals  = inv.totals || { net: 0, vat: 0, gross: 0 };
  const meta    = inv.meta  || {};
  const sender  = inv.sender    || {};
  const recipient = inv.recipient || {};

  // Group items by VAT rate for tax breakdown
  const vatGroups = {};
  items.forEach(item => {
    const c   = calcItem(item, isKlein);
    const key = isKlein ? "E" : (c.vatPct === 19 ? "19" : c.vatPct === 7 ? "7" : "0");
    if (!vatGroups[key]) vatGroups[key] = { net: 0, vat: 0, gross: 0, vatPct: c.vatPct, code: vatCategoryCode(item.vatRate, isKlein) };
    vatGroups[key].net   += c.net;
    vatGroups[key].vat   += c.vat;
    vatGroups[key].gross += c.gross;
  });

  const vatBreakdown = Object.entries(vatGroups).map(([, g]) => `
    <ram:ApplicableTradeTax>
      <ram:CalculatedAmount>${amt(g.vat)}</ram:CalculatedAmount>
      <ram:TypeCode>VAT</ram:TypeCode>
      <ram:ExemptionReason>${isKlein ? "Steuerbefreiung gem. § 19 UStG" : ""}</ram:ExemptionReason>
      <ram:BasisAmount>${amt(g.net)}</ram:BasisAmount>
      <ram:CategoryCode>${g.code}</ram:CategoryCode>
      <ram:RateApplicablePercent>${g.vatPct.toFixed(2)}</ram:RateApplicablePercent>
    </ram:ApplicableTradeTax>`).join("");

  const lineItems = items.map((item, idx) => {
    const c = calcItem(item, isKlein);
    return `
  <ram:IncludedSupplyChainTradeLineItem>
    <ram:AssociatedDocumentLineDocument>
      <ram:LineID>${idx + 1}</ram:LineID>
    </ram:AssociatedDocumentLineDocument>
    <ram:SpecifiedTradeProduct>
      <ram:Name>${esc(item.description)}</ram:Name>
    </ram:SpecifiedTradeProduct>
    <ram:SpecifiedLineTradeAgreement>
      <ram:NetPriceProductTradePrice>
        <ram:ChargeAmount>${amt(item.unitPrice)}</ram:ChargeAmount>
      </ram:NetPriceProductTradePrice>
    </ram:SpecifiedLineTradeAgreement>
    <ram:SpecifiedLineTradeDelivery>
      <ram:BilledQuantity unitCode="${item.unit === "Stunden" || item.unit === "Hours" ? "HUR" : "C62"}">${amt(item.qty)}</ram:BilledQuantity>
    </ram:SpecifiedLineTradeDelivery>
    <ram:SpecifiedLineTradeSettlement>
      <ram:ApplicableTradeTax>
        <ram:TypeCode>VAT</ram:TypeCode>
        <ram:CategoryCode>${vatCategoryCode(item.vatRate, isKlein)}</ram:CategoryCode>
        <ram:RateApplicablePercent>${c.vatPct.toFixed(2)}</ram:RateApplicablePercent>
      </ram:ApplicableTradeTax>
      <ram:SpecifiedTradeSettlementLineMonetarySummation>
        <ram:LineTotalAmount>${amt(c.net)}</ram:LineTotalAmount>
      </ram:SpecifiedTradeSettlementLineMonetarySummation>
    </ram:SpecifiedLineTradeSettlement>
  </ram:IncludedSupplyChainTradeLineItem>`;
  }).join("");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rsm:CrossIndustryInvoice
  xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100"
  xmlns:qdt="urn:un:unece:uncefact:data:standard:QualifiedDataType:100"
  xmlns:ram="urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100"
  xmlns:xs="http://www.w3.org/2001/XMLSchema"
  xmlns:udt="urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100">

  <rsm:ExchangedDocumentContext>
    <ram:GuidelineSpecifiedDocumentContextParameter>
      <ram:ID>urn:cen.eu:en16931:2017#compliant#urn:xeinkauf.de:kosit:xrechnung_3.0</ram:ID>
    </ram:GuidelineSpecifiedDocumentContextParameter>
  </rsm:ExchangedDocumentContext>

  <rsm:ExchangedDocument>
    <ram:ID>${esc(meta.number)}</ram:ID>
    <ram:TypeCode>380</ram:TypeCode>
    <ram:IssueDateTime>
      <udt:DateTimeString format="102">${isoDate(meta.invoiceDate)}</udt:DateTimeString>
    </ram:IssueDateTime>
    ${meta.notes ? `<ram:IncludedNote><ram:Content>${esc(meta.notes)}</ram:Content></ram:IncludedNote>` : ""}
  </rsm:ExchangedDocument>

  <rsm:SupplyChainTradeTransaction>

    <!-- Verkäufer / Seller -->
    <ram:ApplicableHeaderTradeAgreement>
      <ram:SellerTradeParty>
        <ram:Name>${esc(sender.name)}</ram:Name>
        <ram:PostalTradeAddress>
          <ram:LineOne>${esc(sender.street)}</ram:LineOne>
          <ram:CityName>${esc(sender.city?.split(" ").slice(1).join(" "))}</ram:CityName>
          <ram:PostcodeCode>${esc(sender.city?.split(" ")[0])}</ram:PostcodeCode>
          <ram:CountryID>DE</ram:CountryID>
        </ram:PostalTradeAddress>
        <ram:SpecifiedTaxRegistration>
          <ram:ID schemeID="${sender.taxId?.startsWith("DE") ? "VA" : "FC"}">${esc(sender.taxId)}</ram:ID>
        </ram:SpecifiedTaxRegistration>
      </ram:SellerTradeParty>

      <!-- Käufer / Buyer -->
      <ram:BuyerTradeParty>
        <ram:Name>${esc(recipient.name)}</ram:Name>
        <ram:PostalTradeAddress>
          <ram:LineOne>${esc(recipient.street)}</ram:LineOne>
          <ram:CityName>${esc(recipient.city?.split(" ").slice(1).join(" "))}</ram:CityName>
          <ram:PostcodeCode>${esc(recipient.city?.split(" ")[0])}</ram:PostcodeCode>
          <ram:CountryID>DE</ram:CountryID>
        </ram:PostalTradeAddress>
        ${recipient.email ? `<ram:URIUniversalCommunication><ram:URIID schemeID="EM">${esc(recipient.email)}</ram:URIID></ram:URIUniversalCommunication>` : ""}
      </ram:BuyerTradeParty>

      <ram:BuyerOrderReferencedDocument>
        <ram:IssuerAssignedID>${esc(meta.number)}</ram:IssuerAssignedID>
      </ram:BuyerOrderReferencedDocument>
    </ram:ApplicableHeaderTradeAgreement>

    <!-- Lieferung -->
    <ram:ApplicableHeaderTradeDelivery>
      <ram:ActualDeliverySupplyChainEvent>
        <ram:OccurrenceDateTime>
          <udt:DateTimeString format="102">${isoDate(meta.serviceDate || meta.invoiceDate)}</udt:DateTimeString>
        </ram:OccurrenceDateTime>
      </ram:ActualDeliverySupplyChainEvent>
    </ram:ApplicableHeaderTradeDelivery>

    <!-- Konditionen & Summen -->
    <ram:ApplicableHeaderTradeSettlement>
      <ram:PaymentReference>${esc(meta.number)}</ram:PaymentReference>
      <ram:InvoiceCurrencyCode>EUR</ram:InvoiceCurrencyCode>

      ${sender.iban ? `
      <ram:SpecifiedTradeSettlementPaymentMeans>
        <ram:TypeCode>58</ram:TypeCode>
        <ram:PayeePartyCreditorFinancialAccount>
          <ram:IBANID>${esc(sender.iban)}</ram:IBANID>
        </ram:PayeePartyCreditorFinancialAccount>
        ${sender.bic ? `<ram:PayeeSpecifiedCreditorFinancialInstitution><ram:BICID>${esc(sender.bic)}</ram:BICID></ram:PayeeSpecifiedCreditorFinancialInstitution>` : ""}
      </ram:SpecifiedTradeSettlementPaymentMeans>` : ""}

      ${vatBreakdown}

      <ram:SpecifiedTradePaymentTerms>
        <ram:Description>${esc(meta.paymentTerms || "30 Tage")}</ram:Description>
        <ram:DueDateDateTime>
          <udt:DateTimeString format="102">${dueDate(meta.invoiceDate, meta.paymentTerms)}</udt:DateTimeString>
        </ram:DueDateDateTime>
      </ram:SpecifiedTradePaymentTerms>

      <ram:SpecifiedTradeSettlementHeaderMonetarySummation>
        <ram:LineTotalAmount>${amt(totals.net)}</ram:LineTotalAmount>
        <ram:TaxBasisTotalAmount>${amt(totals.net)}</ram:TaxBasisTotalAmount>
        <ram:TaxTotalAmount currencyID="EUR">${amt(totals.vat)}</ram:TaxTotalAmount>
        <ram:GrandTotalAmount>${amt(totals.gross)}</ram:GrandTotalAmount>
        <ram:DuePayableAmount>${amt(totals.gross)}</ram:DuePayableAmount>
      </ram:SpecifiedTradeSettlementHeaderMonetarySummation>
    </ram:ApplicableHeaderTradeSettlement>

    <!-- Positionen -->
    ${lineItems}

  </rsm:SupplyChainTradeTransaction>
</rsm:CrossIndustryInvoice>`;
}

// ─── Public API ───────────────────────────────────────────────────────────────

/** XRechnung XML erzeugen (standalone XML-Datei) */
export function generateXRechnung(inv) {
  return buildCoreXML(inv, "XRECHNUNG");
}

/** ZUGFeRD XML erzeugen (zum Einbetten in PDF via @react-pdf) */
export function generateZUGFeRD(inv) {
  return buildCoreXML(inv, "ZUGFERD");
}

/** XML-Datei herunterladen */
export function downloadXML(xmlString, filename) {
  const blob = new Blob([xmlString], { type: "application/xml;charset=utf-8" });
  const url  = URL.createObjectURL(blob);
  Object.assign(document.createElement("a"), { href: url, download: filename }).click();
  URL.revokeObjectURL(url);
}

/** Prüft ob eine Rechnung für E-Rechnung qualifiziert (DE, nicht Kleinunternehmer) */
export function isEligibleForErechnung(inv) {
  return inv.lang === "de" && !inv.klein;
}

/** Liefert einen menschenlesbaren Validierungsbericht */
export function validateForErechnung(inv) {
  const errors = [];
  const warn   = [];
  const s = inv.sender || {}, r = inv.recipient || {}, m = inv.meta || {};

  if (!s.name)   errors.push("Absender: Name fehlt");
  if (!s.street) errors.push("Absender: Straße fehlt");
  if (!s.city)   errors.push("Absender: PLZ & Ort fehlen");
  if (!s.taxId)  errors.push("Absender: Steuernummer / USt-IdNr. fehlt");
  if (!r.name)   errors.push("Empfänger: Name fehlt");
  if (!r.street) warn.push("Empfänger: Straße fehlt (empfohlen)");
  if (!r.city)   warn.push("Empfänger: PLZ & Ort fehlen (empfohlen)");
  if (!m.number) errors.push("Rechnungsnummer fehlt");
  if (!m.invoiceDate) errors.push("Rechnungsdatum fehlt");
  if (!s.iban)   warn.push("IBAN fehlt — Zahlung per Überweisung nicht möglich");
  if (!(inv.items?.length)) errors.push("Keine Positionen vorhanden");

  return { valid: errors.length === 0, errors, warnings: warn };
}
