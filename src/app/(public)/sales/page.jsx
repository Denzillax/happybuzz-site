"use client";
import { supabase } from "@/lib/supabase/supabase";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { getMySales } from "@/lib/listings";
import Link from "next/link";
import { TYP_STREIFEN } from "@/lib/constants";
import { Package, Truck, CheckCircle, Clock, CreditCard, Star, X, AlertTriangle, Loader2 } from "lucide-react";
import BeeIcon from "@/components/shared/BeeIcon";
import { colors, fonts, radius } from "@/lib/theme";
import { fmtCHF, shippingMethodLabel } from "@/lib/formatters";
import { makeBeeRef } from "@/lib/fees";

import { PURCHASE_STATUS as STATUS_CONFIG } from "@/lib/orderStatus";

// Katalog-Tokens (wie öffentliche Seiten)
const K = { ink: "#191615", sand: "#F5F6F8", paper: "#FFFFFF", honey: "#F8CA51", petrol: "#191615", moss: "#50804F" };
const MONO = "'Manrope', sans-serif";
const HEAD = "'General Sans','Manrope',sans-serif";

const FILTERS = [
  { key: "all", label: "Alle" },
  { key: "open", label: "Offen", match: s => ["confirmed","pending_payment","payment_pending","payment_marked","paid"].includes(s) },
  { key: "shipping", label: "Versendet", match: s => ["shipped","picked_up"].includes(s) },
  { key: "done", label: "Abgeschlossen", match: s => ["delivered","completed"].includes(s) },
];

export default function SalesPage() {
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    async function load() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) { window.location.href = "/login"; return; }
        setSales(await getMySales(session.user.id));
      } catch (err) { console.error(err); toast.error("Verkäufe konnten nicht geladen werden."); }
      finally { setLoading(false); }
    }
    load();
  }, []);

  const fmtDate = (d) => new Date(d).toLocaleDateString("de-CH", { day: "numeric", month: "short", year: "numeric" });

  const filtered = sales.filter((s) => {
    if (filter === "all") return true;
    const f = FILTERS.find(f => f.key === filter);
    return f?.match ? f.match(s.status) : true;
  });

  const openCount = sales.filter(s => ["confirmed","pending_payment","payment_pending","payment_marked","paid"].includes(s.status)).length;
  const totalRevenue = sales.reduce((sum, s) => sum + parseFloat(s.price) - parseFloat(s.fee_amount || 0), 0);
  const totalBee = sales.reduce((sum, s) => sum + (parseFloat(s.bee_impact) || 0), 0);

  const colHead = { fontSize: 12, fontWeight: 600, color: colors.muted, padding: "12px 10px", textAlign: "left", borderBottom: `1px solid ${colors.border}` };

  return (
    <div style={{ fontFamily: fonts.body, background: "var(--bd-grund)", minHeight: "100vh", color: K.ink }}>
      <div className="bd-seite">

        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 10, fontWeight: 700, fontFamily: MONO, letterSpacing: ".18em", textTransform: "uppercase", color: K.petrol, marginBottom: 6 }}>Meine Verkäufe</div>
          <h1 className="bd-seitentitel" style={{ fontSize: 26, fontWeight: 700, margin: "0 0 4px", fontFamily: HEAD, letterSpacing: "-0.01em" }}>Meine Verkäufe</h1>
          <p style={{ fontSize: 13, color: colors.mutedLt, margin: 0 }}>{sales.length} verkauft{openCount > 0 ? ` · ${openCount} offen` : ""}</p>
        </div>

        {/* Filters */}
        <div className="bd-reiter" role="tablist">
          {FILTERS.map(f => (
            <button key={f.key} role="tab" aria-selected={filter === f.key} className="bd-reiter-knopf eckig kein-akzent" onClick={() => setFilter(f.key)}>{f.label}</button>
          ))}
        </div>

        {loading && <div style={{ textAlign: "center", padding: 60, color: colors.mutedLt }}><Loader2 size={20} style={{ animation: "spin 1s linear infinite" }} /><style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style></div>}

        {!loading && filtered.length === 0 && (
          <div style={{ textAlign: "center", padding: 60, background: "#fff", borderRadius: 8, border: "1px solid #E5E8EC" }}>
            <Package size={40} color={colors.mutedLt} style={{ marginBottom: 8 }} />
            <p style={{ fontSize: 16, fontWeight: 700, margin: "0 0 4px" }}>Noch keine Verkäufe</p>
            <p style={{ fontSize: 14, color: colors.muted, margin: "0 0 18px" }}>Stell dein erstes Inserat ein. Gebühr ab 3%, ein Teil geht in den Naturschutz.</p>
            <Link href="/listings/new" style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "11px 22px", borderRadius: 8, background: K.honey, color: K.ink, fontSize: 14, fontWeight: 800, textDecoration: "none", border: "1px solid #E5E8EC" }}>
              Erstes Inserat erstellen
            </Link>
          </div>
        )}

        {/* Tabelle (Desktop) */}
        {!loading && filtered.length > 0 && (
          <div className="po-table" style={{ background: "#fff", borderRadius: 8, border: "1px solid #E5E8EC", overflow: "hidden" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr>
                  <th style={colHead}>Artikel</th>
                  <th style={colHead}>Verkauft an</th>
                  <th style={colHead}>Lieferung</th>
                  <th style={{ ...colHead, textAlign: "right" }}>Preis</th>
                  <th style={colHead}>Status</th>
                  <th style={{ ...colHead, width: 50 }}></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(s => {
                  const st = STATUS_CONFIG[s.status] || STATUS_CONFIG.confirmed;
                  const StIcon = st.icon;
                  const ref = makeBeeRef(s.id);
                  return (
                    <tr key={s.id} className="fmt-zeile" style={{ "--fmt": TYP_STREIFEN[s.listing?.listing_type], borderBottom: `1px solid ${colors.borderLt}`, transition: "background .1s" }}
                      onMouseEnter={e => e.currentTarget.style.background = colors.cream}
                      onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                      <td style={{ padding: "14px 10px", display: "flex", gap: 12, alignItems: "center" }}>
                        <div style={{ width: 64, height: 64, borderRadius: 8, border: "1px solid #E5E8EC", background: colors.warm, overflow: "hidden", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                          {s.listingImage ? <img src={s.listingImage} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <Package size={22} color={colors.mutedLt} />}
                        </div>
                        <div>
                          <Link href={`/order/${s.id}`} style={{ fontSize: 14, fontWeight: 700, color: colors.dark, textDecoration: "none", display: "block", marginBottom: 2 }}>{s.listingTitle}</Link>
                          <div style={{ fontSize: 11, color: colors.muted }}>{s.listing?.listing_type === "rent" ? "Vermietung" : "Verkauf"}: {ref}</div>
                        </div>
                      </td>
                      <td style={{ padding: "14px 10px", verticalAlign: "middle" }}>
                        <div style={{ fontWeight: 600 }}>{s.buyerName}</div>
                        <div style={{ fontSize: 12, color: colors.muted }}>{fmtDate(s.created_at)}</div>
                      </td>
                      <td style={{ padding: "14px 10px", verticalAlign: "middle" }}>
                        {s.shipping_method && <div>{shippingMethodLabel(s.shipping_method)}</div>}
                        {parseFloat(s.shipping_cost) > 0 && <div style={{ fontSize: 12, color: colors.muted }}>CHF {fmtCHF(s.shipping_cost)}</div>}
                      </td>
                      <td style={{ padding: "14px 10px", textAlign: "right", verticalAlign: "middle", fontWeight: 700, fontSize: 15 }}>
                        {fmtCHF(s.price)}
                      </td>
                      <td style={{ padding: "14px 10px", verticalAlign: "middle" }}>
                        <div style={{ display: "inline-flex", alignItems: "center", gap: 5, color: st.color, background: st.bg, padding: "4px 10px 5px", borderRadius: 999, fontSize: 12, fontWeight: 700, whiteSpace: "nowrap" }}>
                          <StIcon size={14} /> {st.label}
                        </div>
                      </td>
                      <td style={{ padding: "14px 10px", verticalAlign: "middle", textAlign: "center" }}>
                        <Link href={`/order/${s.id}`} style={{ display: "inline-flex", padding: "8px 14px", borderRadius: 8, background: "#F5F6F8", color: K.ink, fontSize: 13, fontWeight: 700, textDecoration: "none" }}>Details</Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Karten (Mobil): gleiche Daten, untereinander statt breiter Tabelle */}
        {!loading && filtered.length > 0 && (
          <div className="po-cards" style={{ background: "#fff", borderRadius: 8, border: "1px solid #E5E8EC" }}>
            {filtered.map(s => {
              const st = STATUS_CONFIG[s.status] || STATUS_CONFIG.confirmed;
              const StIcon = st.icon;
              const ref = makeBeeRef(s.id);
              return (
                <Link key={s.id} href={`/order/${s.id}`} className="fmt-zeile" style={{ "--fmt": TYP_STREIFEN[s.listing?.listing_type], display: "block", padding: "12px 14px", borderBottom: `1px solid ${colors.borderLt}`, textDecoration: "none", color: colors.dark }}>
                  <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                    <div style={{ width: 56, height: 56, borderRadius: 8, border: "1px solid #E5E8EC", background: colors.warm, overflow: "hidden", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      {s.listingImage ? <img src={s.listingImage} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <Package size={20} color={colors.mutedLt} />}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ margin: "0 0 2px", fontSize: 14, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{s.listingTitle}</p>
                      <p style={{ margin: "0 0 2px", fontSize: 11, color: colors.muted }}>{s.listing?.listing_type === "rent" ? "Vermietung" : "Verkauf"}: {ref} · {fmtDate(s.created_at)}</p>
                      <p style={{ margin: 0, fontSize: 11, color: colors.muted }}>an {s.buyerName}</p>
                    </div>
                    <div style={{ textAlign: "right", flexShrink: 0 }}>
                      <p style={{ margin: "0 0 4px", fontSize: 14, fontWeight: 800 }}>CHF {fmtCHF(s.price)}</p>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 4, color: st.color, background: st.bg, padding: "3px 9px 4px", borderRadius: 999, fontSize: 11, fontWeight: 700, whiteSpace: "nowrap" }}><StIcon size={12} /> {st.label}</span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {/* Summary */}
        {!loading && sales.length > 0 && (
          <div style={{ display: "flex", gap: 12, marginTop: 20, flexWrap: "wrap" }}>
            <div style={{ flex: 1, minWidth: 200, background: "#fff", borderRadius: 8, border: "1px solid #E5E8EC", padding: "16px 20px" }}>
              <p style={{ margin: 0, fontSize: 10, fontFamily: MONO, letterSpacing: ".12em", textTransform: "uppercase", color: colors.muted, fontWeight: 700 }}>Umsatz (nach Gebühren)</p>
              <p style={{ margin: "4px 0 0", fontSize: 22, fontWeight: 700, fontFamily: HEAD, color: K.ink }}>CHF {fmtCHF(totalRevenue)}</p>
            </div>
            <div style={{ flex: 1, minWidth: 200, background: "#EEF4EC", borderRadius: 8, border: "1px solid #E5E8EC", padding: "16px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <p style={{ margin: 0, fontSize: 10, fontFamily: MONO, letterSpacing: ".12em", textTransform: "uppercase", color: K.moss, fontWeight: 700 }}>Bee-Impact</p>
                <p style={{ margin: "4px 0 0", fontSize: 22, fontWeight: 700, fontFamily: HEAD, color: K.moss }}>CHF {fmtCHF(totalBee)}</p>
              </div>
              <BeeIcon size={28} color={K.moss} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
