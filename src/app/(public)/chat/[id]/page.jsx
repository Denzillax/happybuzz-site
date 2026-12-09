"use client";
import { supabase } from "@/lib/supabase/supabase";
import { useState, useEffect, useRef } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import Link from "next/link";
import EmojiPicker, { istNurEmoji } from "@/components/shared/EmojiPicker";
import { Send, ArrowLeft, User, Package, Loader2, X, ImagePlus, ShieldCheck, Ban, Smile } from "lucide-react";
import { colors, fonts, radius } from "@/lib/theme";
import { getMessages, sendMessage, markMessagesRead, uploadChatImage, createPurchaseAtPrice, setConversationHidden } from "@/lib/listings";
import { blockUser, unblockUser, isBlockedByMe } from "@/lib/blocks";
import { maskContactInfo } from "@/lib/contactFilter";
import { getDisplayPrice } from "@/lib/formatters";
import { TYP_STREIFEN } from "@/lib/constants";

// Preis und Rolle je Format (Denis 24.09.2026: Miete zeigte "CHF 0" und "Du verkaufst", weil nur price gelesen wurde).
function preisText(listing) {
  if (!listing) return "";
  const d = getDisplayPrice(listing);
  return `${d.prefix}${d.text}${d.suffix}`;
}
function rolleText(listing, isBuyer) {
  switch (listing?.listing_type) {
    case "rent": return isBuyer ? "Du mietest" : "Du vermietest";
    case "service": return isBuyer ? "Du buchst" : "Du bietest an";
    case "auction": return isBuyer ? "Du bietest" : "Du versteigerst";
    case "free": return isBuyer ? "Du holst ab" : "Du verschenkst";
    default: return isBuyer ? "Du kaufst" : "Du verkaufst";
  }
}


function dayLabel(d) {
  const date = new Date(d); const now = new Date();
  const sameDay = (a, b) => a.toDateString() === b.toDateString();
  if (sameDay(date, now)) return "Heute";
  const y = new Date(now); y.setDate(now.getDate() - 1);
  if (sameDay(date, y)) return "Gestern";
  return date.toLocaleDateString("de-CH", { day: "numeric", month: "long", year: "numeric" });
}

export default function ChatConversation() {
  const params = useParams();
  const router = useRouter();
  const [blockiert, setBlockiert] = useState(false);
  const [messages, setMessages] = useState([]);
  const [newMsg, setNewMsg] = useState("");
  const msgInputRef = useRef(null); // Emoji-Auswahl fuegt an der Cursorposition ein (EmojiPicker)
  const [user, setUser] = useState(null);
  const [conv, setConv] = useState(null);
  const [dealActive, setDealActive] = useState(false);
  const [myViolations, setMyViolations] = useState(0);
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [lightbox, setLightbox] = useState(null);
  const bottomRef = useRef(null);
  const fileRef = useRef(null);
  // Vorbereiteter Text aus der Buchungs- oder Bestellseite (?text=...): einmal ins leere Feld, nie automatisch senden.
  const suchparameter = useSearchParams();
  useEffect(() => {
    const t = suchparameter?.get("text");
    if (t && t.length <= 500) setNewMsg((alt) => alt || t);
  }, [suchparameter]);

  useEffect(() => {
  }, []);


  useEffect(() => {
    async function load() {
      try {
        const { data: { user: u } } = await supabase.auth.getUser();
        if (!u) { window.location.href = "/login"; return; }
        setUser(u);
        supabase.from("profiles").select("contact_violations").eq("id", u.id).maybeSingle().then(({ data }) => setMyViolations(data?.contact_violations || 0)).catch(() => {});
        const { data: c } = await supabase
          .from("conversations")
          .select("*, listing:listings(id, title, price, rent_price, rent_period, start_price, listing_type, listing_images(*)), buyer:profiles!conversations_buyer_id_fkey(id, display_name, avatar_url), seller:profiles!conversations_seller_id_fkey(id, display_name, avatar_url)")
          .eq("id", params.id)
          .maybeSingle();
        setConv(c);
        if (c?.listing_id && c?.buyer_id) {
          const { data: deals } = await supabase.from("purchases").select("id").eq("listing_id", c.listing_id).eq("buyer_id", c.buyer_id).neq("status", "cancelled").limit(1);
          setDealActive(!!(deals && deals.length));
        }
        const msgs = await getMessages(params.id);
        setMessages(msgs);
        await markMessagesRead(params.id, u.id);
        // Glocke: die "Neue Nachricht"-Meldungen zu diesem Chat sind damit erledigt
        supabase.from("notifications").update({ is_read: true })
          .eq("user_id", u.id).eq("is_read", false).like("link", `%/chat/${params.id}%`)
          .then(() => window.dispatchEvent(new Event("beedaro-notifs")));
      } catch (err) { console.error(err); }
      finally { setLoading(false); }
    }
    load();
  }, [params.id]);

  useEffect(() => {
    const channel = supabase
      .channel(`chat-${params.id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${params.id}` },
        (payload) => {
          setMessages((prev) => prev.some((m) => m.id === payload.new.id) ? prev : [...prev, payload.new]);
          if (user && payload.new.sender_id !== user.id) markMessagesRead(params.id, user.id);
        }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [params.id, user]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  // Gesendete Nachricht sofort anzeigen (Realtime dedupliziert per id).
  const appendMsg = (m) => { if (m) setMessages((prev) => prev.some((x) => x.id === m.id) ? prev : [...prev, m]); };

  const sendText = async (text) => {
    let t = (text ?? newMsg).trim();
    if (!t || sending) return;
    if (!dealActive) { const r = maskContactInfo(t); t = r.masked; if (r.hadContact) setMyViolations((v) => v + 1); }
    setSending(true);
    try { const m = await sendMessage(params.id, user.id, t); appendMsg(m); if (text === undefined) setNewMsg(""); }
    catch (err) { console.error(err); toast.error(err?.message || "Nachricht konnte nicht gesendet werden."); }
    finally { setSending(false); }
  };
  const handleSend = () => sendText();

  const onPickImage = async (e) => {
    const file = e.target.files?.[0];
    if (e.target) e.target.value = "";
    if (!file || !file.type.startsWith("image/") || uploading) return;
    setUploading(true);
    try {
      const url = await uploadChatImage(params.id, file);
      const m = await sendMessage(params.id, user.id, "", { imageUrl: url });
      appendMsg(m);
    } catch (err) { console.error(err); toast.error("Bild konnte nicht gesendet werden."); }
    finally { setUploading(false); }
  };

  // ── Preisvorschlag-Aktionen ──
  const acceptOffer = async (amount) => {
    if (sending || !conv?.listing?.id) return;
    setSending(true);
    try {
      await createPurchaseAtPrice(conv.buyer_id, conv.listing.id, amount);
      appendMsg(await sendMessage(params.id, user.id, `Preisvorschlag über CHF ${Number(amount).toLocaleString("de-CH")} angenommen. Bestellung wurde erstellt.`, { messageType: "system" }));
    } catch (e) { console.error(e); await sendMessage(params.id, user.id, "Vorschlag konnte nicht angenommen werden (Inserat evtl. nicht mehr verfügbar).", { messageType: "system" }).then(appendMsg).catch(() => {}); }
    finally { setSending(false); }
  };
  const rejectOffer = async (amount) => {
    if (sending) return; setSending(true);
    try { appendMsg(await sendMessage(params.id, user.id, `Preisvorschlag über CHF ${Number(amount).toLocaleString("de-CH")} abgelehnt.`, { messageType: "system" })); }
    catch (e) { console.error(e); toast.error("Aktion fehlgeschlagen. Bitte erneut versuchen."); } finally { setSending(false); }
  };
  const counterOffer = async () => {
    // Band 70-99% des Inseratpreises, wie beim Erst-Vorschlag; serverseitig
    // erzwingt es zusaetzlich der messages-Trigger
    const preis = Number(conv?.listing?.price || 0);
    const band = conv?.listing?.listing_type === "sell" && preis > 0
      ? { min: Math.round(preis * 70) / 100, max: Math.round(preis * 99) / 100 }
      : null;
    const hinweis = band ? ` — erlaubt: ${band.min.toFixed(2)} bis ${band.max.toFixed(2)}` : "";
    const raw = (window.prompt(`Dein Gegenvorschlag (CHF)${hinweis}:`) || "").replace(",", ".");
    const v = parseFloat(raw);
    if (!v || v <= 0 || sending) return;
    if (band && (v < band.min || v > band.max)) {
      toast.error(`Der Vorschlag muss zwischen CHF ${band.min.toFixed(2)} und CHF ${band.max.toFixed(2)} liegen.`);
      return;
    }
    setSending(true);
    try { appendMsg(await sendMessage(params.id, user.id, `Preisvorschlag: CHF ${v.toLocaleString("de-CH")}`, { messageType: "offer", offerAmount: v })); }
    catch (e) { console.error(e); toast.error(e?.message?.includes("Preisvorschlag") || e?.message?.includes("blockiert") ? e.message : "Aktion fehlgeschlagen. Bitte erneut versuchen."); } finally { setSending(false); }
  };

  // ── Blockieren: Kontakt + Kaufen/Bieten (serverseitig durchgesetzt) ──
  const doBlock = async () => {
    const other = conv ? (conv.buyer_id === user?.id ? conv.seller : conv.buyer) : null;
    if (!other?.id) return;
    if (!window.confirm(`${other.display_name || "Diesen Nutzer"} blockieren? Er kann dir dann nicht mehr schreiben, nichts von dir kaufen und nicht auf deine Auktionen bieten. Entsperren geht jederzeit in den Einstellungen.`)) return;
    try {
      await blockUser(other.id);
      await setConversationHidden(conv.id, user.id, true).catch(() => {});
      toast.success(`${other.display_name || "Nutzer"} blockiert.`);
      router.push("/chat");
    } catch (e) { console.error(e); toast.error("Blockieren fehlgeschlagen."); }
  };
  const doUnblock = async () => {
    const other = conv ? (conv.buyer_id === user?.id ? conv.seller : conv.buyer) : null;
    if (!other?.id) return;
    try { await unblockUser(other.id); setBlockiert(false); toast.success("Sperre aufgehoben."); }
    catch (e) { console.error(e); toast.error("Entsperren fehlgeschlagen."); }
  };
  useEffect(() => {
    const other = conv ? (conv.buyer_id === user?.id ? conv.seller : conv.buyer) : null;
    if (other?.id) isBlockedByMe(other.id).then(setBlockiert).catch(() => {});
  }, [conv, user?.id]);

  if (loading) return <div style={{ fontFamily: fonts.body, background: colors.cream, flex: 1, minHeight: 0, display: "flex", alignItems: "center", justifyContent: "center" }}><Loader2 size={24} color={colors.muted} style={{ animation: "spin 1s linear infinite" }} /><style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style></div>;

  const otherUser = conv ? (conv.buyer_id === user?.id ? conv.seller : conv.buyer) : null;
  const isBuyer = conv?.buyer_id === user?.id;
  const offerMsgs = messages.filter((m) => m.message_type === "offer");
  const lastOffer = offerMsgs[offerMsgs.length - 1] || null;
  const offerResolved = lastOffer && messages.some((m) => m.message_type === "system" && new Date(m.created_at) >= new Date(lastOffer.created_at));
  const canCounter = offerMsgs.length < 3;

  return (
    <div style={{ fontFamily: fonts.body, background: colors.surface, flex: 1, minHeight: 0, display: "flex", flexDirection: "row", color: colors.dark }}>
      <div className="chat-thread-col" style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", background: colors.cream }}>

      {/* Eine kompakte Leiste: Was (Inserat) + Wer (Gegenüber) */}
      <div style={{ background: colors.surface, borderTop: `4px solid ${TYP_STREIFEN[conv?.listing?.listing_type] || "transparent"}`, borderBottom: `1px solid ${colors.border}`, padding: "10px 16px", display: "flex", alignItems: "center", gap: 10, position: "sticky", top: 0, zIndex: 10 }}>
        <Link href="/chat" className="chat-thread-back" style={{ color: colors.muted, display: "flex", flexShrink: 0 }}><ArrowLeft size={20} /></Link>

        {/* Inserat (Anker) */}
        <Link href={conv?.listing ? `/listing/${conv.listing.id}` : "#"} style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 10, textDecoration: "none", color: "inherit" }}>
          <div style={{ width: 40, height: 40, borderRadius: 8, background: colors.warm, overflow: "hidden", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
            {conv?.listing?.listing_images?.[0]?.url ? <img src={conv.listing.listing_images[0].url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <Package size={17} color={colors.mutedLt} />}
          </div>
          <div style={{ minWidth: 0 }}>
            <p style={{ margin: 0, fontSize: 14, fontWeight: 800, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{conv?.listing?.title || "Gelöschtes Inserat"}</p>
            <p style={{ margin: "1px 0 0", fontSize: 12, color: colors.muted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {conv?.listing && <span style={{ color: colors.teal, fontWeight: 700 }}>{preisText(conv.listing)} · </span>}
              {rolleText(conv?.listing, isBuyer)}
            </p>
          </div>
        </Link>

        {/* Gegenüber (Profil) */}
        <Link href={otherUser?.id ? `/user/${otherUser.id}` : "#"} style={{ display: "flex", alignItems: "center", gap: 8, textDecoration: "none", color: "inherit", flexShrink: 0 }}>
          <div style={{ textAlign: "right", maxWidth: 110 }}>
            <p style={{ margin: 0, fontSize: 13, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{otherUser?.display_name || "Benutzer"}</p>
            <p style={{ margin: 0, fontSize: 11, color: colors.muted }}>Profil ansehen</p>
          </div>
          <div style={{ width: 36, height: 36, borderRadius: "50%", background: colors.yellowSoft, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", flexShrink: 0 }}>
            {otherUser?.avatar_url ? <img src={otherUser.avatar_url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <User size={18} color={colors.yellow} />}
          </div>
        </Link>

        {/* Blockieren/Entsperren: Sperre wirkt serverseitig auf Chat, Kauf und Gebote */}
        <button
          onClick={blockiert ? doUnblock : doBlock}
          title={blockiert ? "Sperre aufheben" : "Nutzer blockieren"}
          aria-label={blockiert ? "Sperre aufheben" : "Nutzer blockieren"}
          style={{
            flexShrink: 0, width: 34, height: 34, display: "flex", alignItems: "center", justifyContent: "center",
            border: `1px solid ${blockiert ? colors.red : colors.border}`, background: blockiert ? colors.redSoft : "#fff",
            color: blockiert ? colors.red : colors.muted, cursor: "pointer", borderRadius: 8,
          }}
        >
          <Ban size={15} />
        </button>
      </div>

      {!dealActive && (myViolations >= 2 ? (
        <div style={{ background: colors.redSoft, borderBottom: `1px solid #F3C0C0`, padding: "8px 16px", fontSize: 12, fontWeight: 700, color: colors.red, display: "flex", alignItems: "center", justifyContent: "center", gap: 7, textAlign: "center" }}>
          <ShieldCheck size={14} style={{ flexShrink: 0 }} /> Kontakt- oder Zahlungsdaten vor dem Kauf auszutauschen verstösst gegen die AGB und kann zur Kontosperre führen.
        </div>
      ) : (
        <div style={{ background: "#F5F6F8", borderBottom: `1px solid ${colors.borderLt}`, padding: "8px 16px", fontSize: 12, fontWeight: 600, color: colors.tealDark, display: "flex", alignItems: "center", justifyContent: "center", gap: 7, textAlign: "center" }}>
          <ShieldCheck size={14} style={{ flexShrink: 0 }} /> Über BEEDARO abwickeln: der Ablauf ist festgehalten und ihr könnt euch bewerten. Kontakt- und Zahlungsdaten (IBAN, Telefon, Mail) erscheinen erst nach Abschluss.
        </div>
      ))}

      {/* Messages */}
      <div className="chat-scroll" style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "12px 18px", maxWidth: 800, margin: "0 auto", width: "100%" }}>
        {messages.length === 0 && (
          <div style={{ textAlign: "center", padding: 40, color: colors.muted, fontSize: 13 }}>Schreibe die erste Nachricht.</div>
        )}
        {messages.map((msg, i) => {
          const isMe = msg.sender_id === user?.id;
          const prev = messages[i - 1];
          const showDay = !prev || new Date(prev.created_at).toDateString() !== new Date(msg.created_at).toDateString();
          const isImage = msg.message_type === "image" || (!!msg.image_url && !msg.content);
          const isOffer = msg.message_type === "offer";
          const isSystem = msg.message_type === "system";
          // Kompakt (Denis, 16.09.): Folge-Nachrichten derselben Person innerhalb
          // 3 Minuten ruecken zusammen, nur die letzte zeigt die Uhrzeit
          const next = messages[i + 1];
          const folgt = next && next.sender_id === msg.sender_id && next.message_type !== "offer" && next.message_type !== "system"
            && (new Date(next.created_at) - new Date(msg.created_at)) < 180000;
          const nurEmoji = istNurEmoji(msg.content);
          const dayChip = showDay && (
            <div style={{ textAlign: "center", margin: "12px 0" }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: colors.muted, background: colors.surface, border: `1px solid ${colors.borderLt}`, padding: "3px 12px", borderRadius: 8 }}>{dayLabel(msg.created_at)}</span>
            </div>
          );
          if (isSystem) {
            return (
              <div key={msg.id || i}>
                {dayChip}
                <div style={{ textAlign: "center", margin: "8px 0" }}>
                  <span style={{ fontSize: 12, color: colors.muted, background: colors.surface, border: `1px solid ${colors.borderLt}`, padding: "6px 14px", borderRadius: 8 }}>{msg.content}</span>
                </div>
              </div>
            );
          }
          if (isOffer) {
            const amount = Number(msg.offer_amount || 0);
            const showActions = lastOffer && msg.id === lastOffer.id && !offerResolved && !isMe;
            return (
              <div key={msg.id || i}>
                {dayChip}
                <div style={{ display: "flex", justifyContent: isMe ? "flex-end" : "flex-start", marginBottom: 5 }}>
                  <div style={{ maxWidth: "80%", padding: "12px 16px", borderRadius: 8, background: "#FFF9E6", border: `1.5px solid ${colors.yellow}`, borderBottomRightRadius: isMe ? 4 : 16, borderBottomLeftRadius: isMe ? 16 : 4 }}>
                    <p style={{ margin: 0, fontSize: 11, fontWeight: 800, letterSpacing: ".04em", textTransform: "uppercase", color: colors.yellowDark }}>Preisvorschlag</p>
                    <p style={{ margin: "2px 0 0", fontSize: 20, fontWeight: 900, color: colors.dark, fontFamily: fonts.head }}>CHF {amount.toLocaleString("de-CH")}</p>
                    {showActions && (
                      <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                        <button onClick={() => acceptOffer(amount)} disabled={sending} style={{ padding: "7px 14px", borderRadius: 8, border: "none", background: "#F4C03F", color: "#191615", fontSize: 12, fontWeight: 700, fontFamily: fonts.body, cursor: "pointer" }}>Annehmen</button>
                        {canCounter && <button onClick={counterOffer} disabled={sending} style={{ padding: "7px 14px", borderRadius: 8, border: `1.5px solid ${colors.border}`, background: "#fff", color: colors.dark, fontSize: 12, fontWeight: 700, fontFamily: fonts.body, cursor: "pointer" }}>Gegenvorschlag</button>}
                        <button onClick={() => rejectOffer(amount)} disabled={sending} style={{ padding: "7px 14px", borderRadius: 8, border: `1.5px solid ${colors.border}`, background: "#fff", color: colors.red, fontSize: 12, fontWeight: 700, fontFamily: fonts.body, cursor: "pointer" }}>Ablehnen</button>
                      </div>
                    )}
                    <p style={{ margin: "8px 0 0", fontSize: 10, color: colors.mutedLt, textAlign: "right" }}>{new Date(msg.created_at).toLocaleTimeString("de-CH", { hour: "2-digit", minute: "2-digit" })}</p>
                  </div>
                </div>
              </div>
            );
          }
          return (
            <div key={msg.id || i}>
              {dayChip}
              <div style={{ display: "flex", justifyContent: isMe ? "flex-end" : "flex-start", marginBottom: folgt ? 2 : 6 }}>
                <div style={{
                  maxWidth: "70%", padding: isImage ? 4 : (nurEmoji ? "2px 6px" : "6px 11px"), borderRadius: 8,
                  background: isImage || nurEmoji ? "transparent" : (isMe ? colors.teal : colors.surface),
                  boxShadow: (isImage || isMe || nurEmoji) ? "none" : "0 1px 2px rgba(0,0,0,.08)",
                  borderBottomRightRadius: isMe && !folgt ? 4 : 12, borderBottomLeftRadius: !isMe && !folgt ? 4 : 12,
                }}>
                  {isImage ? (
                    <img src={msg.image_url} alt="Bild" onClick={() => setLightbox(msg.image_url)}
                      style={{ maxWidth: 220, maxHeight: 260, borderRadius: 8, cursor: "pointer", display: "block" }} />
                  ) : (
                    <p style={{ margin: 0, fontSize: nurEmoji ? 30 : 13.5, lineHeight: nurEmoji ? 1.2 : 1.45, color: isMe ? "#fff" : colors.dark, whiteSpace: "pre-wrap" }}>
                      {msg.content}
                      {/* Uhrzeit klein am Ende der letzten Zeile statt in eigener Zeile */}
                      {!folgt && !nurEmoji && (
                        <span style={{ fontSize: 10, color: isMe ? "rgba(255,255,255,.7)" : colors.mutedLt, marginLeft: 8, whiteSpace: "nowrap", float: "right", position: "relative", top: 5 }}>
                          {new Date(msg.created_at).toLocaleTimeString("de-CH", { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      )}
                    </p>
                  )}
                  {nurEmoji && !folgt && (
                    <p style={{ margin: 0, fontSize: 10, color: colors.mutedLt, textAlign: isMe ? "right" : "left" }}>
                      {new Date(msg.created_at).toLocaleTimeString("de-CH", { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div style={{ background: colors.surface, borderTop: `1px solid ${colors.border}`, padding: "8px 14px", position: "sticky", bottom: 0 }}>
        <div style={{ maxWidth: 800, margin: "0 auto", display: "flex", gap: 8, alignItems: "center", position: "relative" }}>
          <input ref={fileRef} type="file" accept="image/*" onChange={onPickImage} style={{ display: "none" }} />
          <EmojiPicker value={newMsg} onChange={setNewMsg} inputRef={msgInputRef} />
          <button onClick={() => fileRef.current?.click()} disabled={uploading} title="Bild senden"
            style={{ width: 38, height: 38, borderRadius: "50%", border: `1.5px solid ${colors.border}`, background: colors.cream, cursor: uploading ? "default" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            {uploading ? <Loader2 size={18} color={colors.muted} style={{ animation: "spin 1s linear infinite" }} /> : <ImagePlus size={18} color={colors.muted} />}
          </button>
          <input
            ref={msgInputRef}
            type="text" value={newMsg}
            onChange={(e) => setNewMsg(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            placeholder="Nachricht schreiben..."
            style={{ flex: 1, minWidth: 0, padding: "9px 16px", borderRadius: 999, border: `1.5px solid ${colors.border}`, outline: "none", fontSize: 14, fontFamily: fonts.body, background: colors.cream }}
          />
          <button onClick={handleSend} disabled={!newMsg.trim() || sending}
            style={{ width: 38, height: 38, borderRadius: "50%", border: "none", background: newMsg.trim() ? colors.yellow : colors.warm, cursor: newMsg.trim() ? "pointer" : "default", display: "flex", alignItems: "center", justifyContent: "center", transition: "all .15s", flexShrink: 0 }}>
            <Send size={18} color={newMsg.trim() ? colors.dark : colors.mutedLt} />
          </button>
        </div>
      </div>
      </div>

      {/* ── Inserat-Info (rechte Spalte, ab Desktop) ── */}
      {conv?.listing && (
        <aside className="chat-info" style={{ width: 280, flexShrink: 0, borderLeft: `1px solid ${colors.borderLt}`, background: colors.surface, padding: 18, overflowY: "auto", display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: ".5px", textTransform: "uppercase", color: colors.mutedLt }}>Inserat</div>
          <Link href={`/listing/${conv.listing.id}`} style={{ display: "block", width: "100%", aspectRatio: "4 / 3", borderRadius: 8, overflow: "hidden", background: colors.warm }}>
            {conv.listing.listing_images?.[0]?.url
              ? <img src={conv.listing.listing_images[0].url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              : <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}><Package size={32} color={colors.mutedLt} /></div>}
          </Link>
          <div>
            <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: colors.dark, lineHeight: 1.3 }}>{conv.listing.title}</p>
            <p style={{ margin: "4px 0 0", fontSize: 18, fontWeight: 900, fontFamily: fonts.head, color: colors.dark }}>{preisText(conv.listing)}</p>
            <p style={{ margin: "6px 0 0", fontSize: 12, color: colors.muted }}>{rolleText(conv.listing, isBuyer)}</p>
          </div>
          <Link href={`/listing/${conv.listing.id}`} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "10px 14px", borderRadius: 8, background: "#F4C03F", color: "#191615", fontSize: 13, fontWeight: 700, fontFamily: fonts.body, textDecoration: "none" }}>Zum Inserat</Link>
          {otherUser?.id && (
            <Link href={`/user/${otherUser.id}`} style={{ display: "flex", alignItems: "center", gap: 10, borderTop: `1px solid ${colors.borderLt}`, paddingTop: 14, textDecoration: "none", color: "inherit" }}>
              <div style={{ width: 38, height: 38, borderRadius: "50%", background: colors.yellowSoft, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", flexShrink: 0 }}>
                {otherUser.avatar_url ? <img src={otherUser.avatar_url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <User size={18} color={colors.yellow} />}
              </div>
              <div style={{ minWidth: 0 }}>
                <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: colors.dark, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{otherUser.display_name || "Benutzer"}</p>
                <p style={{ margin: 0, fontSize: 11, color: colors.teal }}>Profil ansehen</p>
              </div>
            </Link>
          )}
        </aside>
      )}

      {/* Lightbox */}
      {lightbox && (
        <div onClick={() => setLightbox(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.85)", zIndex: 10000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
          <img src={lightbox} alt="Bild" style={{ maxWidth: "100%", maxHeight: "100%", borderRadius: 8 }} />
          <button onClick={() => setLightbox(null)} style={{ position: "absolute", top: 16, right: 16, width: 40, height: 40, borderRadius: "50%", border: "none", background: "rgba(255,255,255,.15)", color: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><X size={20} /></button>
        </div>
      )}
    </div>
  );
}
