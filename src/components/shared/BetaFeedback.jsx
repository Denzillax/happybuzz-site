"use client";
import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { MessageSquarePlus, X, Bug, Lightbulb, HelpCircle, Send, CheckCircle, MessageCircle } from "lucide-react";
import { supabase } from "@/lib/supabase/supabase";
import { colors, fonts } from "@/lib/theme";

// Feedback für alle Nutzer (Denis 09.12.2026). Vorher war das hier das "Beta Cockpit" mit Test-Checkliste pro Seite
// und zwei Reitern. Die Checkliste und alle Tester-Begriffe sind weg, geblieben ist ein kurzes Formular: Art wählen,
// ein Satz, optional Details. Die Meldungen landen weiter in der Tabelle beta_feedback (Admin, Reiter Feedback),
// Dateiname und Tabellenname bleiben deshalb. Farben nach der Regel: gewählt = dunkel, Gelb nur der Senden-Knopf.
const ARTEN = [
  { value: "bug", label: "Problem", icon: Bug, platzhalter: "Was funktioniert nicht?" },
  { value: "idea", label: "Idee", icon: Lightbulb, platzhalter: "Was fehlt dir?" },
  { value: "frage", label: "Frage", icon: HelpCircle, platzhalter: "Was möchtest du wissen?" },
  { value: "feedback", label: "Anderes", icon: MessageCircle, platzhalter: "Was möchtest du uns sagen?" },
];

const feld = {
  width: "100%", padding: "10px 12px", borderRadius: 8, border: `1px solid ${colors.border}`, background: "#fff",
  fontSize: 14, fontFamily: fonts.body, color: colors.dark, outline: "none", boxSizing: "border-box",
};

export default function BetaFeedback() {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const [fehler, setFehler] = useState("");
  const [sendet, setSendet] = useState(false);
  const [form, setForm] = useState({ type: "bug", title: "", description: "" });
  const pagePath = usePathname();
  const [userName, setUserName] = useState("");
  const [userId, setUserId] = useState(null);

  useEffect(() => {
    async function loadUser() {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserId(user.id);
        const { data } = await supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle();
        if (data) setUserName(data.display_name || "");
      }
    }
    loadUser();
  }, []);

  const art = ARTEN.find((a) => a.value === form.type) || ARTEN[0];
  const bereit = form.title.trim().length > 0 && !sendet;

  const submitFeedback = async () => {
    if (!bereit) return;
    setSendet(true); setFehler("");
    const { error } = await supabase.from("beta_feedback").insert({
      user_id: userId, display_name: userName, page_url: pagePath,
      feedback_type: form.type, title: form.title.trim(),
      description: form.description.trim() || null,
      browser_info: navigator.userAgent.slice(0, 200),
      screen_size: `${window.innerWidth}x${window.innerHeight}`,
    });
    setSendet(false);
    if (error) { setFehler(userId ? "Senden hat nicht geklappt. Versuch es bitte nochmals." : "Senden hat nicht geklappt. Melde dich an und versuch es nochmals."); return; }
    setSent(true);
    setTimeout(() => { setSent(false); setOpen(false); setForm({ type: "bug", title: "", description: "" }); }, 2200);
  };

  // Schwebender Knopf
  if (!open) {
    return (
      <button onClick={() => setOpen(true)} title="Feedback geben" aria-label="Feedback geben" className="beta-fab rund" style={{
        // Desktop: mittig ueber dem gelben Inserieren-Kreis (der sitzt bei right 28, Breite 50,
        // Mitte also 53 von rechts; 53 - 20 = 33) und etwas hoeher (Denis 18.09.)
        position: "fixed", bottom: 104, right: 33, zIndex: 9990,
        width: 40, height: 40, borderRadius: "50%",
        background: colors.dark, border: "none", cursor: "pointer",
        display: "flex", alignItems: "center", justifyContent: "center",
        boxShadow: "0 3px 10px rgba(25,22,21,.25)", transition: "transform .2s",
      }}
        onMouseEnter={e => e.currentTarget.style.transform = "scale(1.1)"}
        onMouseLeave={e => e.currentTarget.style.transform = "scale(1)"}
      >
        <MessageSquarePlus size={18} color="#fff" />
      </button>
    );
  }

  return (
    <div role="dialog" aria-label="Feedback" style={{
      position: "fixed", bottom: 96, right: 14, zIndex: 9990,
      width: "min(380px, calc(100vw / var(--bd-zoom, 1) - 28px))", maxHeight: "75vh", borderRadius: 8, overflow: "hidden",
      background: "#fff", border: `1px solid ${colors.border}`,
      boxShadow: "0 8px 32px rgba(0,0,0,.18)", fontFamily: fonts.body, color: colors.dark,
      display: "flex", flexDirection: "column",
    }}>
      <div style={{ padding: "16px 16px 0", display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexShrink: 0 }}>
        <div>
          <div style={{ fontSize: 16, fontWeight: 800, lineHeight: 1.2 }}>Feedback</div>
          <div style={{ fontSize: 13, color: colors.muted, marginTop: 3, lineHeight: 1.4 }}>Etwas klemmt oder fehlt? Schreib es uns, wir lesen alles.</div>
        </div>
        <button onClick={() => setOpen(false)} aria-label="Schliessen" className="eckig kein-akzent" style={{ background: "none", border: "none", cursor: "pointer", color: colors.dark, padding: 4, margin: "-4px -4px 0 0", borderRadius: 8, display: "flex" }}><X size={18} /></button>
      </div>

      <div style={{ flex: 1, overflow: "auto", padding: 16 }}>
        {sent ? (
          <div style={{ textAlign: "center", padding: "26px 0 22px" }}>
            <CheckCircle size={34} color="#3D6B3C" style={{ marginBottom: 8 }} />
            <p style={{ fontSize: 15, fontWeight: 800, margin: 0 }}>Danke, ist angekommen.</p>
          </div>
        ) : (
          <>
            <div role="radiogroup" aria-label="Art der Meldung" style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 6, marginBottom: 12 }}>
              {ARTEN.map((a) => {
                const an = form.type === a.value;
                return (
                  <button key={a.value} type="button" role="radio" aria-checked={an} className="eckig kein-akzent" onClick={() => setForm((p) => ({ ...p, type: a.value }))} style={{
                    padding: "9px 4px 8px", borderRadius: 8, cursor: "pointer", fontFamily: fonts.body,
                    border: `1px solid ${an ? colors.dark : colors.border}`, boxShadow: an ? `0 0 0 1px ${colors.dark}` : "none",
                    background: an ? "#F5F6F8" : "#fff", color: an ? colors.dark : colors.muted,
                    fontSize: 12, fontWeight: an ? 800 : 600,
                    display: "flex", flexDirection: "column", alignItems: "center", gap: 4,
                  }}>
                    <a.icon size={17} strokeWidth={an ? 2.2 : 1.8} />{a.label}
                  </button>
                );
              })}
            </div>
            <input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder={art.platzhalter} aria-label="Kurz in einem Satz" maxLength={100}
              style={{ ...feld, marginBottom: 8 }}
              onFocus={(e) => (e.target.style.borderColor = colors.dark)}
              onBlur={(e) => (e.target.style.borderColor = colors.border)} />
            <textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Details, wenn du magst" aria-label="Details" maxLength={1000}
              style={{ ...feld, fontSize: 13.5, minHeight: 84, resize: "vertical", marginBottom: 10, lineHeight: 1.45 }}
              onFocus={(e) => (e.target.style.borderColor = colors.dark)}
              onBlur={(e) => (e.target.style.borderColor = colors.border)} />
            {fehler && <div role="alert" style={{ fontSize: 12.5, color: "#C62828", marginBottom: 10 }}>{fehler}</div>}
            <button onClick={submitFeedback} disabled={!bereit} style={{
              width: "100%", padding: "12px", borderRadius: 8, border: "none",
              background: bereit ? colors.yellow : "#E5E8EC", color: bereit ? colors.dark : colors.muted,
              fontSize: 14, fontWeight: 800, cursor: bereit ? "pointer" : "default",
              fontFamily: fonts.body, display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
            }}>
              <Send size={15} /> {sendet ? "Sendet" : "Feedback senden"}
            </button>
            <div style={{ fontSize: 11.5, color: colors.muted, marginTop: 9, textAlign: "center" }}>Wir sehen dazu, auf welcher Seite du gerade bist.</div>
          </>
        )}
      </div>
    </div>
  );
}
