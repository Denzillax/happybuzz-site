"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Flame, Trophy, Target, Lock, Check, Zap, Users, Crown, TrendingUp, Loader2, Droplets, Gift, Flower2, Gamepad2 } from "lucide-react";
import { supabase } from "@/lib/supabase/supabase";
import { colors, fonts, radius } from "@/lib/theme";
import BeeIcon from "@/components/shared/BeeIcon";
import TaeglicheSpiele from "@/components/hive/TaeglicheSpiele";
import {
  BEE_LEVELS, ACHIEVEMENTS, calculateLevel, levelProgress, xpToNext,
  getUserAchievements, getChallengesWithProgress, getWeeklyLeaderboard,
  getCommunityStats, getXPHistory, touchStreak,
  ensureWeeklyChallenges, claimChallenge,
  NEKTAR_CATALOG, redeemNektar,
  convertBlueten, BLUETEN_PER_POLLEN,
} from "@/lib/gamification";

const REASON_LABEL = {
  listing_created: "Inserat erstellt",
  listing_published: "Inserat veröffentlicht",
  sale_completed: "Verkauf abgeschlossen",
  purchase_completed: "Kauf abgeschlossen",
  rating_given: "Bewertung abgegeben",
  rating_received_positive: "Gute Bewertung erhalten",
  rental_completed: "Vermietung abgeschlossen",
  daily_streak: "Täglicher Streak",
  blueten_converted: "Blüten umgewandelt",
  welcome_los: "Willkommens-Los (erstes Inserat)",
  waben_einsatz: "Wabenspiel: Einsatz",
  waben_gewinn: "Wabenspiel: Gewinn",
  pfad_einsatz: "Pollenpfad: Einsatz",
  pfad_gewinn: "Pollenpfad: Gewinn",
  pfad_wochenbonus: "Pollenpfad: Wochenbonus (Top 3)",
  poker_buyin: "Poker: Buy-in",
  poker_cashout: "Poker: Aufgestanden (Chips)",
  paar_einsatz: "Blütenpaar: Einsatz",
  paar_gewinn: "Blütenpaar: Gewinn",
};
// Beta-Feedback Michael 30.08.: "weiss nicht, wodurch ich Pollen erhalten habe".
// Erfolge und Challenges mit Namen ausschreiben statt roher Codes.
const reasonLabel = (r) => {
  if (REASON_LABEL[r]) return REASON_LABEL[r];
  if (r?.startsWith("achievement:")) {
    const key = r.slice("achievement:".length);
    return `Erfolg: ${ACHIEVEMENTS[key]?.name || key}`;
  }
  if (r?.startsWith("challenge:")) return `Challenge: ${r.slice("challenge:".length)}`;
  // Nie einen rohen Datenbank-Code zeigen (Denis 17.09.): "pfad_gewinn" -> "Pfad gewinn"
  return String(r || "").replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
};

// Katalog-Tokens (wie öffentliche Seiten)
const K = { ink: "#191615", sand: "#F5F6F8", paper: "#FFFFFF", honey: "#F8CA51", petrol: "#0B5E5C", moss: "#50804F" };
const MONO = "'Manrope', sans-serif";
const HEAD = "'General Sans','Manrope',sans-serif";

function Card({ children, style, id }) {
  return (
    <div id={id} style={{ background: "#fff", borderRadius: 8, border: "1px solid #E5E8EC", padding: "20px 22px", ...style }}>
      {children}
    </div>
  );
}
function SectionTitle({ icon: Icon, children, right }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 16 }}>
      <Icon size={19} color={K.ink} />
      <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, letterSpacing: "-0.01em", fontFamily: HEAD, color: K.ink, flex: 1 }}>{children}</h2>
      {right}
    </div>
  );
}

export default function HivePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [me, setMe] = useState(null);
  const [profile, setProfile] = useState(null);
  const [achievements, setAchievements] = useState([]);
  const [challenges, setChallenges] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [community, setCommunity] = useState({ totalImpact: 0, hiveMembers: 0, weekXp: 0 });
  const [history, setHistory] = useState([]);
  const [redeemReward, setRedeemReward] = useState(null); // catalog item being redeemed
  const [pickerListings, setPickerListings] = useState(null); // null=not loaded, []=none
  const [pickedListing, setPickedListing] = useState(null);
  const [redeeming, setRedeeming] = useState(false);
  const [redeemError, setRedeemError] = useState("");
  const [converting, setConverting] = useState(false);
  const [convertMsg, setConvertMsg] = useState("");

  async function convertAll() {
    const bal = profile?.blueten || 0;
    const convertible = Math.floor(bal / BLUETEN_PER_POLLEN) * BLUETEN_PER_POLLEN;
    if (convertible < BLUETEN_PER_POLLEN || converting) return;
    setConverting(true); setConvertMsg("");
    try {
      const res = await convertBlueten(convertible);
      if (res?.ok) {
        setProfile((p) => ({ ...p, blueten: res.blueten, xp_total: res.xp_total }));
        setConvertMsg(`+${res.pollen_gained} Pollen`);
        window.dispatchEvent(new Event("beedaro:nektar"));
      } else {
        setConvertMsg("Umwandlung fehlgeschlagen.");
      }
    } catch { setConvertMsg("Umwandlung fehlgeschlagen."); }
    finally { setConverting(false); }
  }

  async function startRedeem(reward) {
    if ((profile?.nektar || 0) < reward.cost) return;
    setRedeemError(""); setPickedListing(null); setRedeemReward(reward);
    if (reward.needsListing) {
      setPickerListings(null);
      const { data } = await supabase.from("listings")
        .select("id, title").eq("user_id", me).eq("status", "active").order("created_at", { ascending: false });
      setPickerListings(data || []);
    } else {
      setPickerListings(undefined);
    }
  }

  async function confirmRedeem() {
    if (!redeemReward || redeeming) return;
    if (redeemReward.needsListing && !pickedListing) { setRedeemError("Bitte ein Inserat wählen."); return; }
    setRedeeming(true); setRedeemError("");
    try {
      const res = await redeemNektar(redeemReward.key, redeemReward.cost, redeemReward.needsListing ? pickedListing : null, redeemReward.durationHours || 0);
      if (res?.ok) {
        setProfile((p) => ({ ...p, nektar: res.new_balance }));
        setRedeemReward(null);
      } else {
        setRedeemError(res?.error === "insufficient" ? "Nicht genug Nektar." : "Einlösen fehlgeschlagen.");
      }
    } catch { setRedeemError("Einlösen fehlgeschlagen."); }
    finally { setRedeeming(false); }
  }

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/login"); return; }
      setMe(user.id);

      // Tages-Streak ticken (zählt den Besuch)
      await touchStreak(user.id);

      // Wochen-Rotation: der erste Besucher der Woche legt die
      // Wochen-Challenges aus den Vorlagen an (idempotent).
      await ensureWeeklyChallenges();

      const [{ data: p }, ach, chs, lb, comm, hist] = await Promise.all([
        supabase.from("profiles").select("display_name, xp_total, nektar, blueten, bee_level, current_streak, longest_streak, bee_impact_total").eq("id", user.id).maybeSingle(),
        getUserAchievements(user.id),
        getChallengesWithProgress(user.id),
        getWeeklyLeaderboard(10),
        getCommunityStats(),
        getXPHistory(user.id, 15),
      ]);
      setProfile(p);
      setAchievements(ach);
      // Fertige Challenges automatisch einloesen; bei Erfolg sofort das
      // "+X Pollen gutgeschrieben"-Haekchen zeigen und den Pollen-Stand mitziehen.
      let bonus = 0;
      const fresh = [];
      for (const c of chs) {
        if (c.done && !c.claimed) {
          const res = await claimChallenge(c.id);
          if (res.ok) { bonus += res.amount || 0; fresh.push({ ...c, claimed: true }); continue; }
        }
        fresh.push(c);
      }
      setChallenges(fresh);
      if (bonus > 0 && p) setProfile({ ...p, xp_total: (p.xp_total || 0) + bonus });
      setLeaderboard(lb);
      setCommunity(comm);
      setHistory(hist);
      setLoading(false);
    }
    load();
  }, [router]);

  if (loading) return (
    <div style={{ fontFamily: fonts.body, background: K.paper, minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Loader2 size={26} color={colors.muted} style={{ animation: "spin 1s linear infinite" }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );

  const xp = profile?.xp_total || 0;
  const level = calculateLevel(xp);
  const lvlIdx = BEE_LEVELS.indexOf(level);
  const next = BEE_LEVELS[lvlIdx + 1] || null;
  const progress = Math.round(levelProgress(xp) * 100);
  const toNext = xpToNext(xp);
  const nektar = profile?.nektar || 0;
  const blueten = profile?.blueten || 0;
  const convertiblePollen = Math.floor(blueten / BLUETEN_PER_POLLEN);
  const unlockedKeys = new Set(achievements.map(a => a.achievement_key));
  const streak = profile?.current_streak || 0;

  const achTotal = Object.keys(ACHIEVEMENTS).length;
  const zahl = (n) => Number(n || 0).toLocaleString("de-CH");

  return (
    <div style={{ fontFamily: fonts.body, background: "var(--bd-grund)", minHeight: "100vh", color: K.ink }}>
      <div className="bd-seite hv">

        {/* ── BÜHNE: Level, Pollen und der Weg durch die fünf Level als Waben ── */}
        <section className="hv-buehne">
          <div className="hv-kopf">
            <div style={{ minWidth: 0 }}>
              <p className="hv-eyebrow">Dein Hive</p>
              <h1 className="hv-level">{level.name}</h1>
              <p className="hv-naechst">
                {next ? <>Noch <b>{zahl(toNext)} Pollen</b> bis {next.name}</> : "Höchstes Level erreicht."}
              </p>
            </div>
            <div className="hv-pollen"><b>{zahl(xp)}</b><span>Pollen</span></div>
          </div>
          <ol className="hv-pfad" aria-label="Level">
            {BEE_LEVELS.map((l, i) => {
              const erreicht = i < lvlIdx, jetzt = i === lvlIdx;
              const fuell = i <= lvlIdx ? 100 : i === lvlIdx + 1 ? progress : 0;
              return (
                <li key={l.key} className={"hv-stufe" + (erreicht ? " erreicht" : jetzt ? " jetzt" : "")} aria-current={jetzt ? "step" : undefined}>
                  {i > 0 && <span className="hv-linie"><span style={{ width: `${fuell}%` }} /></span>}
                  <span className="hv-wabe">
                    {jetzt ? <BeeIcon size={24} color="#191615" /> : erreicht ? <Check size={16} strokeWidth={3} /> : <Lock size={14} />}
                  </span>
                  <span className="hv-stufenname">{l.name}</span>
                  <span className="hv-ab">{l.minXp === 0 ? "Start" : `ab ${zahl(l.minXp)}`}</span>
                </li>
              );
            })}
          </ol>
          {next && <p className="hv-perk"><Gift size={14} /> Mit {next.name} bekommst du: {next.perk}</p>}
        </section>

        {/* ── DREI STÄNDE: Streak, Blüten, Nektar ── */}
        <div className="hv-drei">
          <div className="hv-stand" style={{ "--hv-streifen": "#F4A26B" }}>
            <span className="hv-standkopf"><Flame size={16} /> Streak</span>
            <b className="hv-standzahl">{streak} <small>{streak === 1 ? "Tag" : "Tage"}</small></b>
            <span className="hv-standtext">{streak > 0 ? "Komm morgen wieder, dann läuft er weiter." : "Sei heute aktiv, dann startet er."} Längster: {profile?.longest_streak || 0}.</span>
          </div>
          <div className="hv-stand" style={{ "--hv-streifen": "#84CC8C" }}>
            <span className="hv-standkopf"><Flower2 size={16} /> Blüten</span>
            <b className="hv-standzahl">{zahl(blueten)}</b>
            <span className="hv-standtext">Dein Bienenschutz-Beitrag aus Verkäufen. {BLUETEN_PER_POLLEN} Blüten geben 1 Pollen.</span>
            {convertiblePollen >= 1 ? (
              <button onClick={convertAll} disabled={converting} className="hv-knopf eckig">
                {converting ? "Wird umgewandelt" : `In ${zahl(convertiblePollen)} Pollen umwandeln`}
              </button>
            ) : (
              <span className="hv-standtext">Noch {zahl(BLUETEN_PER_POLLEN - blueten)} bis zum ersten Pollen.</span>
            )}
            {convertMsg && <span role="status" style={{ fontSize: 12.5, fontWeight: 800, color: "#3D6B3C" }}>{convertMsg}</span>}
          </div>
          <div className="hv-stand" style={{ "--hv-streifen": "#F8CA51" }}>
            <span className="hv-standkopf"><Droplets size={16} /> Nektar</span>
            <b className="hv-standzahl">{zahl(nektar)}</b>
            <span className="hv-standtext">Gibt es für neue Level, Verkaufs-Meilensteine und 5-Sterne-Bewertungen. Damit holst du dir Boosts und Abzeichen.</span>
            <a href="#belohnungen" className="hv-knopf">Belohnungen ansehen</a>
          </div>
        </div>

        {/* So hängt alles zusammen: zugeklappt, damit die Seite nicht mit einer Textwand beginnt */}
        <details className="hv-erklaer">
          <summary>So funktioniert dein Hive</summary>
          <div className="hv-erklaer-drei">
            <p><b>Pollen</b> sammelst du durch Aktivität: Inserate, Käufe, Logins, Challenges. Sie bestimmen dein Level. Ein höheres Level bringt das Abzeichen auf deinem Profil und ab Hive Builder einen Ranking-Boost für deine Inserate.</p>
            <p><b>Blüten</b> sind dein Bienenschutz-Beitrag aus Verkäufen. Sie zahlen aufs Level ein. Ohne Verkäufe ist 0 Blüten völlig normal.</p>
            <p><b>Nektar</b> bekommst du für neue Level, Verkaufs-Meilensteine, 5-Sterne-Bewertungen und eine hohe Bee-Rate. Du gibst ihn bei den Belohnungen aus: Inserat-Boosts, bessere Sichtbarkeit, Abzeichen.</p>
          </div>
        </details>

        {/* ── CHALLENGES ── */}
        <Card style={{ marginBottom: 16 }}>
          <SectionTitle icon={Target} right={<span className="hv-rechts">Jede Woche neu</span>}>Challenges</SectionTitle>
          {challenges.length === 0 ? (
            <p style={{ fontSize: 13.5, color: colors.muted, margin: 0 }}>Diese Woche läuft keine Challenge. Schau am Montag wieder rein.</p>
          ) : (
            <div className="hv-raster2">
              {challenges.map(c => {
                const pct = Math.min(100, Math.round((c.progress / c.target_value) * 100));
                return (
                  <div key={c.id} className={"hv-challenge" + (c.done ? " fertig" : "")}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
                      <span style={{ fontSize: 14.5, fontWeight: 800 }}>{c.title}</span>
                      <span className="hv-lohn"><Zap size={12} /> {c.xp_reward}</span>
                    </div>
                    <p style={{ margin: "3px 0 10px", fontSize: 12.5, color: colors.muted, lineHeight: 1.4 }}>{c.description}{c.category?.name ? ` · Kategorie: ${c.category.name}` : ""}</p>
                    <div className="hv-balken"><span style={{ width: `${pct}%` }} /></div>
                    <p style={{ margin: "5px 0 0", fontSize: 12, fontWeight: 700, color: c.done ? "#3D6B3C" : colors.muted }}>
                      {c.claimed ? `Geschafft, +${c.xp_reward} Pollen gutgeschrieben` : c.done ? "Geschafft" : `${c.progress} von ${c.target_value}`}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* ── TAEGLICHE SPIELE (Denis 16.09.): Waben, Bienenflug, Bluetenpaar,
            jedes einmal pro Tag mit Pollen-Einsatz ── */}
        <Card style={{ marginBottom: 16 }}>
          <SectionTitle icon={Gamepad2} right={<span className="hv-rechts">Jedes einmal pro Tag</span>}>Tägliche Spiele</SectionTitle>
          <TaeglicheSpiele pollen={xp} onPollen={(n) => setProfile((p) => ({ ...p, xp_total: n }))} />
        </Card>

        {/* ── NEKTAR-BELOHNUNGEN (Katalog) ── */}
        <Card style={{ marginBottom: 16, scrollMarginTop: 150 }} id="belohnungen">
          <SectionTitle icon={Gift} right={<span className="hv-rechts stark"><Droplets size={13} /> {zahl(nektar)} Nektar</span>}>Belohnungen</SectionTitle>
          <div className="hv-raster3">
            {NEKTAR_CATALOG.map(r => {
              const affordable = nektar >= r.cost;
              const pct = Math.min(100, Math.round((nektar / r.cost) * 100));
              return (
                <div key={r.key} className={"hv-lohnkarte" + (affordable ? " drin" : "")}>
                  <span className="hv-gruppe">{r.group}</span>
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
                    <span style={{ fontSize: 14.5, fontWeight: 800 }}>{r.name}</span>
                    <span className="hv-preis"><Droplets size={12} /> {zahl(r.cost)}</span>
                  </div>
                  <span style={{ fontSize: 12.5, color: colors.muted, lineHeight: 1.4, flex: 1 }}>{r.desc}</span>
                  {affordable ? (
                    <button onClick={() => startRedeem(r)} className="hv-einloesen eckig">Einlösen</button>
                  ) : (
                    <>
                      <div className="hv-balken duenn"><span style={{ width: `${pct}%` }} /></div>
                      <span style={{ fontSize: 12, fontWeight: 600, color: colors.muted }}>Noch {zahl(r.cost - nektar)} Nektar</span>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </Card>

        {/* ── ERFOLGE als Waben ── */}
        <Card style={{ marginBottom: 16 }}>
          <SectionTitle icon={Trophy} right={<span className="hv-rechts stark">{unlockedKeys.size} von {achTotal}</span>}>Erfolge</SectionTitle>
          <div className="hv-balken duenn" style={{ marginBottom: 16 }}><span style={{ width: `${Math.round((unlockedKeys.size / achTotal) * 100)}%` }} /></div>
          <div className="hv-erfolge">
            {Object.entries(ACHIEVEMENTS).map(([key, a]) => {
              const unlocked = unlockedKeys.has(key);
              return (
                <div key={key} className={"hv-erfolg" + (unlocked ? " offen" : "")}>
                  <span className="hv-wabe klein">{unlocked ? <Trophy size={17} /> : <Lock size={14} />}</span>
                  <div style={{ minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: 13.5, fontWeight: 800 }}>{a.name}</p>
                    <p style={{ margin: "2px 0 0", fontSize: 12, color: colors.muted, lineHeight: 1.35 }}>{a.desc}</p>
                    <p style={{ margin: "4px 0 0", fontSize: 12, fontWeight: 700, color: unlocked ? "#3D6B3C" : colors.muted }}>{unlocked ? "Geschafft · " : ""}+{a.xp} Pollen</p>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* ── RANGLISTE links, Community und Pollen-Verlauf rechts ── */}
        <div className="hv-zwei">
          <Card>
            <SectionTitle icon={Crown} right={<span className="hv-rechts">Diese Woche</span>}>Rangliste</SectionTitle>
            {leaderboard.length === 0 ? (
              <p style={{ fontSize: 13.5, color: colors.muted, margin: 0 }}>Noch keine Pollen diese Woche. Sei die Erste oder der Erste.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                {leaderboard.map(row => {
                  const isMe = row.userId === me;
                  return (
                    <div key={row.userId} className={"hv-rang" + (isMe ? " ich" : "") + (row.rank <= 3 ? " podest" : "")}>
                      <span className="hv-platz">{row.rank}</span>
                      <div style={{ width: 30, height: 30, borderRadius: "50%", background: row.avatar_url ? `url(${row.avatar_url}) center/cover` : "#ECEEF1", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 800, flexShrink: 0 }}>
                        {!row.avatar_url && (row.display_name || "?")[0].toUpperCase()}
                      </div>
                      <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 14, fontWeight: isMe ? 800 : 600 }}>{row.display_name || "Benutzer"}{isMe && " (du)"}</span>
                      <span style={{ fontSize: 13, fontWeight: 800, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{zahl(row.weekXp)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
          <div style={{ display: "flex", flexDirection: "column", gap: 16, minWidth: 0 }}>
            <Card>
              <SectionTitle icon={Users}>Alle zusammen</SectionTitle>
              <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                <Stat label="Für den Bienenschutz" value={`CHF ${community.totalImpact.toLocaleString("de-CH", { minimumFractionDigits: 2 })}`} />
                <Stat label="Aktive Mitglieder" value={zahl(community.hiveMembers)} />
                <Stat label="Pollen diese Woche" value={zahl(community.weekXp)} />
              </div>
            </Card>
            {/* Beta-Feedback Michael 30.08.: Herkunft der Pollen war unklar, deshalb der Verlauf */}
            {history.length > 0 && (
              <Card>
                <SectionTitle icon={TrendingUp}>Dafür gab es Pollen</SectionTitle>
                <div style={{ display: "flex", flexDirection: "column" }}>
                  {history.slice(0, 8).map(h => (
                    <div key={h.id} className="hv-verlauf">
                      <span style={{ fontWeight: 800, color: h.amount < 0 ? "#C62828" : "#3D6B3C", minWidth: 44, fontVariantNumeric: "tabular-nums" }}>{h.amount < 0 ? `−${Math.abs(h.amount)}` : `+${h.amount}`}</span>
                      <span style={{ flex: 1, minWidth: 0 }}>{reasonLabel(h.reason)}</span>
                      <span style={{ fontSize: 12, color: colors.muted, whiteSpace: "nowrap" }}>{new Date(h.created_at).toLocaleDateString("de-CH", { day: "numeric", month: "short" })}</span>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>
        </div>

      </div>

      {/* ── EINLÖSE-MODAL ── */}
      {redeemReward && (
        <div onClick={() => !redeeming && setRedeemReward(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", zIndex: 10000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: "#fff", borderRadius: 8, padding: "24px 26px", maxWidth: 380, width: "100%", fontFamily: fonts.body }}>
            <h3 style={{ margin: "0 0 4px", fontSize: 17, fontWeight: 800, color: colors.dark }}>{redeemReward.name} einlösen</h3>
            <p style={{ margin: "0 0 16px", fontSize: 13, color: colors.muted }}>
              <b style={{ color: "#A66700" }}>{redeemReward.cost} Nektar</b> ausgeben?{redeemReward.confirm ? ` ${redeemReward.confirm}` : ""}
            </p>
            {redeemReward.needsListing && (
              pickerListings === null ? (
                <p style={{ fontSize: 13, color: colors.muted, marginBottom: 14 }}>Lade deine Inserate…</p>
              ) : pickerListings.length === 0 ? (
                <p style={{ fontSize: 13, color: colors.red, marginBottom: 14 }}>Du hast keine aktiven Inserate für diesen Boost.</p>
              ) : (
                <select value={pickedListing || ""} onChange={(e) => setPickedListing(e.target.value)}
                  style={{ width: "100%", padding: "11px 12px", borderRadius: 8, border: `1.5px solid ${colors.border}`, fontSize: 14, fontFamily: fonts.body, marginBottom: 14, background: "#fff", outline: "none" }}>
                  <option value="">Auf welches Inserat?</option>
                  {pickerListings.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
                </select>
              )
            )}
            {redeemError && <p style={{ fontSize: 12, color: colors.red, margin: "0 0 12px" }}>{redeemError}</p>}
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={confirmRedeem} disabled={redeeming || (redeemReward.needsListing && (!pickerListings?.length || !pickedListing))}
                style={{ flex: 1, padding: 13, borderRadius: 8, border: "none", background: colors.yellow, color: colors.dark, fontSize: 14, fontWeight: 800, fontFamily: fonts.body, cursor: "pointer", opacity: (redeeming || (redeemReward.needsListing && (!pickerListings?.length || !pickedListing))) ? 0.5 : 1 }}>
                {redeeming ? "Einlösen…" : "Einlösen"}
              </button>
              <button onClick={() => setRedeemReward(null)} disabled={redeeming} style={{ padding: "13px 18px", borderRadius: 8, border: `1.5px solid ${colors.border}`, background: "#fff", color: colors.muted, fontSize: 13, cursor: "pointer", fontFamily: fonts.body }}>Abbrechen</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
      <span style={{ fontSize: 13.5, color: colors.muted }}>{label}</span>
      <span style={{ fontSize: 16, fontWeight: 800, color: colors.dark, fontFamily: fonts.head, fontVariantNumeric: "tabular-nums" }}>{value}</span>
    </div>
  );
}
