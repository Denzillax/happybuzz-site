"use client";
import { ChevronDown, ChevronUp } from "lucide-react";
import { fmtCHF, fmtDate } from "@/lib/formatters";
import { colors, fonts, radius } from "@/lib/theme";
import { makeBeeRef, makeArtRef } from "@/lib/fees";
import { pill, th, td, useSort, SortTh } from "@/components/admin/adminStyles";

// Detail-Inhalte — identisch fuer Tabellenzeile (Desktop) und Karte (Mobil).
// Aufgeräumt (Denis 09.12.2026): Positionen als echte Tabelle mit Spalten statt einer Textwurst mit Punkten, Summe darunter,
// rechts ein Kasten mit Mahnstand und Aktionen. Pro Detail nur EIN gelber Knopf (der nächste Mahnschritt), alles andere neutral.
const nebenKnopf = { display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "8px 14px", borderRadius: 8, border: `1px solid ${colors.border}`, background: "#fff", color: colors.dark, fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: fonts.body, textDecoration: "none", whiteSpace: "nowrap" };
const kopf = { fontSize: 10.5, fontWeight: 700, letterSpacing: ".06em", textTransform: "uppercase", color: colors.muted, textAlign: "left", padding: "0 10px 6px 0", whiteSpace: "nowrap" };
const zelle = { padding: "7px 10px 7px 0", borderTop: `1px solid ${colors.borderLt}`, fontSize: 12.5, verticalAlign: "top" };
const mono = { fontFamily: "monospace", fontSize: 11, color: colors.muted, whiteSpace: "nowrap" };
const betrag = { textAlign: "right", fontWeight: 600, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", paddingRight: 0 };
const kastenTitel = { margin: "0 0 10px", fontSize: 10.5, fontWeight: 700, letterSpacing: ".06em", textTransform: "uppercase", color: colors.muted };

function BeeDetail({ r }) {
  return (
    <div style={{ display: "flex", gap: 20, flexWrap: "wrap", alignItems: "flex-start" }}>
      <table style={{ borderCollapse: "collapse", flex: "1 1 320px", maxWidth: 520 }}>
        <tbody>
          <tr><td style={{ ...zelle, borderTop: "none", color: colors.muted }}>Käufer</td><td style={{ ...zelle, borderTop: "none", ...betrag, fontWeight: 500 }}>{r.payer}</td></tr>
          <tr><td style={{ ...zelle, color: colors.muted }}>Verkäufer</td><td style={{ ...zelle, ...betrag, fontWeight: 500 }}>{r.payee}</td></tr>
          <tr><td style={{ ...zelle, fontWeight: 700 }}>Betrag</td><td style={{ ...zelle, ...betrag, fontWeight: 800 }}>CHF {fmtCHF(r.amount)}</td></tr>
        </tbody>
      </table>
      <a href={`/order/${r.id}/invoice`} target="_blank" rel="noopener noreferrer" style={nebenKnopf}>Rechnung öffnen</a>
    </div>
  );
}

function FeeDetail({ inv, feeLedger, dunningTimeline, mahnButton, confirmAndReactivate }) {
  const ledger = feeLedger[inv.id] || [];
  const summe = ledger.reduce((s, f) => s + parseFloat(f.fee_amount || 0), 0);
  return (
    <div style={{ display: "flex", gap: 24, flexWrap: "wrap", alignItems: "flex-start" }}>
      {/* Positionen */}
      <div style={{ flex: "1 1 460px", minWidth: 0, overflowX: "auto" }}>
        <p style={kastenTitel}>Positionen ({ledger.length})</p>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr>
            <th style={kopf}>Datum</th><th style={kopf}>Bestellung</th><th style={kopf}>Artikel</th><th style={{ ...kopf, textAlign: "right", paddingRight: 0 }}>Gebühr</th>
          </tr></thead>
          <tbody>
            {ledger.map(f => (
              <tr key={f.id}>
                <td style={{ ...zelle, whiteSpace: "nowrap", color: colors.muted }}>{fmtDate(f.created_at)}</td>
                <td style={{ ...zelle, ...mono }}>{f.purchase_id ? makeBeeRef(f.purchase_id) : "–"}</td>
                <td style={zelle}>{f.listing_title}{f.listing_id && <span style={{ ...mono, marginLeft: 8 }}>{makeArtRef(f.listing_id)}</span>}</td>
                <td style={{ ...zelle, ...betrag }}>CHF {fmtCHF(f.fee_amount)}</td>
              </tr>
            ))}
            <tr>
              <td colSpan={3} style={{ ...zelle, borderTop: `2px solid ${colors.dark}`, fontWeight: 800 }}>Total Gebühren</td>
              <td style={{ ...zelle, ...betrag, borderTop: `2px solid ${colors.dark}`, fontWeight: 800 }}>CHF {fmtCHF(ledger.length ? summe : inv.total_fees)}</td>
            </tr>
            <tr>
              <td colSpan={3} style={{ ...zelle, borderTop: "none", paddingTop: 0, color: "#3D6B3C" }}>davon Bee-Impact</td>
              <td style={{ ...zelle, ...betrag, borderTop: "none", paddingTop: 0, color: "#3D6B3C", fontWeight: 600 }}>CHF {fmtCHF(inv.total_bee_impact)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Mahnstand und Aktionen */}
      <div style={{ flex: "0 1 330px", background: "#fff", border: `1px solid ${colors.border}`, borderRadius: 8, padding: "14px 16px 16px" }}>
        <p style={kastenTitel}>{inv.status === "paid" ? "Zahlung" : "Mahnstand"}</p>
        {dunningTimeline(inv)}
        {inv.status !== "paid" ? (
          <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap", alignItems: "center" }}>
            {mahnButton(inv)}
            <button onClick={(e) => { e.stopPropagation(); confirmAndReactivate(inv.id, inv.seller_id); }} style={nebenKnopf}>Als bezahlt markieren</button>
          </div>
        ) : <p style={{ margin: "12px 0 0", fontSize: 12.5, fontWeight: 600, color: "#3D6B3C" }}>Bezahlt am {fmtDate(inv.paid_at)}</p>}
        <a href={`/fees/invoice/${inv.id}`} target="_blank" rel="noopener noreferrer" style={{ ...nebenKnopf, marginTop: 8 }}>Rechnung öffnen</a>
      </div>
    </div>
  );
}

// Rechnungen: sortierbare Tabelle (Desktop) + Karten (Mobil), Detail aufklappbar.
export function InvoicesTab({ admin }) {
  const { invoiceType, setInvoiceType, invoiceRows, openInvoiceKey, toggleInvoiceRow, sc, feeLedger, dunningTimeline, mahnButton, confirmAndReactivate, modPill } = admin;

  const sort = useSort(invoiceRows, (r, key) => {
    if (key === "ref") return r.ref || "";
    if (key === "kind") return r.kind || "";
    if (key === "payer") return r.payer || "";
    if (key === "amount") return parseFloat(r.amount || 0);
    if (key === "status") return r.status || "";
    return null;
  });

  const feeProps = { feeLedger, dunningTimeline, mahnButton, confirmAndReactivate };
  const statusOf = (r) => sc[r.status] || (r.status === "cancelled" ? { bg: "#FDECEA", color: "#c62828", label: "Storniert" } : { bg: "#F5F6F8", color: "#191615", label: "Offen" });
  const badgeOf = (r) => r.kind === "bee" ? pill("#F5F6F8", "#191615", "BEE") : pill("#FFF5D8", "#5c4708", "FEE");

  return (
    <div>
      <div style={{ display: "flex", gap: 6, marginBottom: 16, flexWrap: "wrap" }}>
        {[{ k: "all", l: "Alle" }, { k: "bee", l: "Bestell-Rechnungen (BEE)" }, { k: "fee", l: "Gebühren-Rechnungen (FEE)" }].map(f => (
          <button key={f.k} onClick={() => setInvoiceType(f.k)} style={modPill(invoiceType === f.k)}>{f.l}</button>
        ))}
      </div>

      <div style={{ background: colors.surface, borderRadius: radius.lg, border: `1px solid ${colors.border}`, overflow: "hidden" }}>
        {sort.sorted.length === 0 ? (
          <div style={{ padding: 36, textAlign: "center", color: colors.muted, fontSize: 13 }}>Keine Rechnungen gefunden.</div>
        ) : (
        <>
        <table className="po-table" style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr style={{ borderBottom: `1px solid ${colors.border}`, background: colors.cream }}>
            <SortTh label="Nr" k="ref" sort={sort} />
            <SortTh label="Typ" k="kind" sort={sort} />
            <SortTh label="Von → An" k="payer" sort={sort} />
            <SortTh label="Betrag" k="amount" sort={sort} align="right" />
            <SortTh label="Status" k="status" sort={sort} align="center" />
            <th style={{ ...th, width: 34 }} />
          </tr></thead>
          <tbody>
            {sort.sorted.map(r => {
              const key = `${r.kind}:${r.id}`;
              const isOpen = openInvoiceKey === key;
              const sc2 = statusOf(r);
              return [
                <tr key={key} onClick={() => toggleInvoiceRow(r.kind, r.kind === "bee" ? r.id : r.inv)} className="adm-row"
                  style={{ borderBottom: `1px solid ${colors.borderLt}`, cursor: "pointer", background: isOpen ? "#F5F6F8" : undefined }}>
                  <td style={{ ...td, fontFamily: "monospace", fontSize: 11, fontWeight: 600, color: isOpen ? "#191615" : colors.muted, whiteSpace: "nowrap" }}>{r.ref}</td>
                  <td style={td}>{badgeOf(r)}</td>
                  <td style={{ ...td, color: colors.muted, maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.payer} → {r.payee}</td>
                  <td style={{ ...td, textAlign: "right", fontWeight: 600, whiteSpace: "nowrap" }}>CHF {fmtCHF(r.amount)}</td>
                  <td style={{ ...td, textAlign: "center" }}>{pill(sc2.bg, sc2.color, sc2.label)}</td>
                  <td style={{ ...td, textAlign: "center" }}>{isOpen ? <ChevronUp size={14} color={colors.muted} /> : <ChevronDown size={14} color={colors.muted} />}</td>
                </tr>,
                isOpen && (
                  <tr key={`${key}-det`} style={{ borderBottom: `1px solid ${colors.borderLt}`, background: "#FAFBFC" }}>
                    <td colSpan={6} style={{ padding: "18px 20px 20px" }}>
                      {r.kind === "bee" ? <BeeDetail r={r} /> : <FeeDetail inv={r.inv} {...feeProps} />}
                    </td>
                  </tr>
                ),
              ];
            })}
          </tbody>
        </table>

        {/* Mobil: Karten mit denselben aufklappbaren Details */}
        <div className="po-cards">
          {sort.sorted.map(r => {
            const key = `${r.kind}:${r.id}`;
            const isOpen = openInvoiceKey === key;
            const sc2 = statusOf(r);
            return (
              <div key={key} style={{ borderBottom: `1px solid ${colors.borderLt}`, fontFamily: fonts.body }}>
                <div onClick={() => toggleInvoiceRow(r.kind, r.kind === "bee" ? r.id : r.inv)} style={{ padding: "12px 14px", cursor: "pointer", background: isOpen ? "#F5F6F8" : undefined }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                    <span style={{ fontFamily: "monospace", fontSize: 11, fontWeight: 700, color: colors.dark }}>{r.ref}</span>
                    {isOpen ? <ChevronUp size={15} color={colors.muted} /> : <ChevronDown size={15} color={colors.muted} />}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6, flexWrap: "wrap" }}>
                    {badgeOf(r)}
                    <span style={{ fontSize: 13, fontWeight: 700 }}>CHF {fmtCHF(r.amount)}</span>
                    {pill(sc2.bg, sc2.color, sc2.label)}
                  </div>
                  <p style={{ margin: "5px 0 0", fontSize: 12, color: colors.muted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.payer} → {r.payee}</p>
                </div>
                {isOpen && (
                  <div style={{ padding: "0 14px 14px", background: "#FAFBFC" }}>
                    {r.kind === "bee" ? <BeeDetail r={r} /> : <FeeDetail inv={r.inv} {...feeProps} />}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        </>
        )}
      </div>
    </div>
  );
}
