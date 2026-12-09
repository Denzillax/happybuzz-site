"use client";
import { Ban, CheckCircle, Pause, Play, BellRing, XCircle, ShieldCheck, Star, Megaphone, Clock, Building2, Users2, Target } from "lucide-react";
import { colors, radius } from "@/lib/theme";

export const AUDIT_META = {
  ban:                  { label: "Konto gesperrt",        Icon: Ban,         color: "#C62828", bg: "#FDECEA" },
  site_mode_set:        { label: "Betriebsmodus geändert", Icon: ShieldCheck, color: "#c62828", bg: "#FDECEA" },
  application_done:     { label: "Bewerbung erledigt",     Icon: CheckCircle, color: "#3D6B3C", bg: "#E7F3E4" },
  beta_access_set:      { label: "Beta-Zugang geändert",  Icon: ShieldCheck, color: "#A66700", bg: "#FBF1D2" },
  challenge_created:    { label: "Challenge angelegt",    Icon: Target,      color: "#191615", bg: "#F5F6F8" },
  challenge_toggled:    { label: "Challenge (de)aktiviert", Icon: Target,    color: "#8A5A00", bg: "#FFF4D6" },
  challenge_updated:    { label: "Challenge-Vorlage geändert", Icon: Target, color: "#191615", bg: "#F5F6F8" },
  unban:                { label: "Konto entsperrt",       Icon: CheckCircle, color: "#3D6B3C", bg: "#E7F3E4" },
  report_resolve:       { label: "Meldung erledigt",      Icon: CheckCircle, color: "#3D6B3C", bg: "#E7F3E4" },
  report_status:        { label: "Meldungs-Status geändert", Icon: CheckCircle, color: "#8A5A00", bg: "#FFF4D6" },
  report_pause_listing: { label: "Inserat pausiert (Meldung)", Icon: Pause,  color: "#8A5A00", bg: "#FFF4D6" },
  feedback_status:      { label: "Feedback-Status geändert", Icon: CheckCircle, color: "#191615", bg: "#F5F6F8" },
  feedback_note:        { label: "Feedback-Notiz gespeichert", Icon: Star,   color: "#191615", bg: "#F5F6F8" },
  category_create:      { label: "Kategorie angelegt",       Icon: CheckCircle, color: "#3D6B3C", bg: "#E7F3E4" },
  category_update:      { label: "Kategorie umbenannt",      Icon: Clock,       color: "#191615", bg: "#F5F6F8" },
  category_toggle:      { label: "Kategorie (de)aktiviert",  Icon: Pause,       color: "#8A5A00", bg: "#FFF4D6" },
  category_move:        { label: "Kategorie sortiert",       Icon: Clock,       color: "#191615", bg: "#F5F6F8" },
  category_delete:      { label: "Kategorie gelöscht",       Icon: XCircle,     color: "#c62828", bg: "#FDECEA" },
  listing_pause:        { label: "Inserat pausiert",      Icon: Pause,       color: "#8A5A00", bg: "#FFF4D6" },
  listing_activate:     { label: "Inserat aktiviert",     Icon: Play,        color: "#3D6B3C", bg: "#E7F3E4" },
  listing_approve:      { label: "Inserat freigegeben",   Icon: Play,        color: "#3D6B3C", bg: "#E7F3E4" },
  listing_reject:       { label: "Inserat abgelehnt",     Icon: XCircle,     color: "#c62828", bg: "#FDECEA" },
  reminder:             { label: "Mahnung gesendet",      Icon: BellRing,    color: "#8A5A00", bg: "#FFF4D6" },
  fee_paid:             { label: "Bezahlt + reaktiviert", Icon: CheckCircle, color: "#3D6B3C", bg: "#E7F3E4" },
  order_cancel:         { label: "Bestellung storniert",  Icon: XCircle,     color: "#c62828", bg: "#FDECEA" },
  id_verify:            { label: "ID verifiziert",        Icon: ShieldCheck, color: "#191615", bg: "#F5F6F8" },
  id_reject:            { label: "ID abgelehnt",          Icon: XCircle,     color: "#c62828", bg: "#FDECEA" },
  review_delete:        { label: "Bewertung gelöscht",    Icon: Star,        color: "#c62828", bg: "#FDECEA" },
  broadcast:            { label: "Ankündigung gesendet",  Icon: Megaphone,   color: "#191615", bg: "#F5F6F8" },
  announcement_bar:     { label: "Banner geändert",       Icon: Megaphone,   color: "#191615", bg: "#F5F6F8" },
  company_update:       { label: "Firmendaten geändert",  Icon: Building2,   color: "#191615", bg: "#F5F6F8" },
  staff_role_set:       { label: "Mitarbeiter-Rolle gesetzt", Icon: Users2,  color: "#191615", bg: "#F5F6F8" },
  listing_auto_approve: { label: "Inserat automatisch freigegeben (KI)", Icon: Play, color: "#3D6B3C", bg: "#E7F3E4" },
  listing_auto_hold:    { label: "Inserat zur Prüfung zurückgehalten (KI)", Icon: Pause, color: "#8A5A00", bg: "#FFF4D6" },
  auto_review_toggle:   { label: "Automatische Freigabe umgeschaltet", Icon: ShieldCheck, color: "#191615", bg: "#F5F6F8" },
  application_rejected: { label: "Bewerbung abgelehnt",   Icon: XCircle,     color: "#c62828", bg: "#FDECEA" },
  challenge_deleted:    { label: "Challenge gelöscht",    Icon: XCircle,     color: "#c62828", bg: "#FDECEA" },
  ticker:               { label: "Ticker geändert",       Icon: Megaphone,   color: "#191615", bg: "#F5F6F8" },
};
// Unbekannte Codes nie roh anzeigen (Denis 17.09.): "foo_bar_baz" -> "Foo bar baz"
export const auditLabel = (action) => AUDIT_META[action]?.label || String(action || "").replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
const dayLabel = (ds) => {
  const d = new Date(ds), now = new Date(), DAY = 86400000;
  const t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const t = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  if (t === t0) return "Heute";
  if (t === t0 - DAY) return "Gestern";
  return d.toLocaleDateString("de-CH", { weekday: "short", day: "numeric", month: "long" });
};

export function AuditTab({ admin }) {
  const { auditLog, auditLoading, search, users } = admin;
  return (
    <div>
      {(() => {
        const filtered = auditLog.filter(a => !search || (a.target_label || "").toLowerCase().includes(search.toLowerCase()) || auditLabel(a.action).toLowerCase().includes(search.toLowerCase()));
        if (auditLoading && filtered.length === 0) return <div style={{ padding: 40, textAlign: "center", color: colors.muted, fontSize: 13 }}>Lade Protokoll…</div>;
        if (filtered.length === 0) return <div style={{ padding: 36, textAlign: "center", color: colors.muted, fontSize: 13, background: "#fff", border: `1px solid ${colors.border}`, borderRadius: radius.lg }}>Noch keine protokollierten Aktionen.</div>;
        return filtered.map((a, i) => {
          const meta = AUDIT_META[a.action] || { label: auditLabel(a.action), Icon: Clock, color: colors.muted, bg: colors.cream };
          const Icon = meta.Icon;
          const day = dayLabel(a.created_at);
          const showHeader = i === 0 || day !== dayLabel(filtered[i - 1].created_at);
          const adminName = users.find(u => u.id === a.admin_id)?.display_name || "Admin";
          const time = a.created_at ? new Date(a.created_at).toLocaleTimeString("de-CH", { hour: "2-digit", minute: "2-digit" }) : "";
          return (
            <div key={a.id}>
              {showHeader && <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: ".07em", color: "#686E78", textTransform: "uppercase", padding: "14px 0 4px" }}>{day}</div>}
              <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "9px 0", borderBottom: `1px solid ${colors.borderLt}` }}>
                <span style={{ width: 34, height: 34, borderRadius: 8, background: meta.bg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Icon size={17} color={meta.color} /></span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: colors.dark }}>{meta.label}{a.action === "reminder" && a.detail?.level ? <span style={{ fontSize: 10, fontWeight: 700, color: "#8A5A00", background: "#FFF4D6", padding: "1px 7px", borderRadius: 999, marginLeft: 6 }}>Stufe {a.detail.level}</span> : null}</div>
                  <div style={{ fontSize: 11.5, color: colors.muted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.target_label || "—"}</div>
                </div>
                <div style={{ textAlign: "right", flexShrink: 0 }}><div style={{ fontSize: 11, color: colors.muted }}>{time}</div><div style={{ fontSize: 10, color: "#686E78" }}>{adminName}</div></div>
              </div>
            </div>
          );
        });
      })()}
    </div>
  );
}
