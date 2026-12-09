'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase/supabase'
import { TYP_STREIFEN } from '@/lib/constants'
import { ArrowRight, Plus, Flower2 } from 'lucide-react'

// Hero mit der Megafon-Biene (Denis 09.12.2026: "mit den Bienen etwas Witziges, so ähnlich wie die mit Megafon", Wahl: Fassung A).
// Rechts steht die Foto-Biene (public/bee-megafon-foto.webp, dieselbe wie in der Challenge) auf einer flachen gelben Scheibe und
// ruft Inserate aus: fünf Zettel, einer pro Format, jeder mit seinem Formatstreifen. Die Zettel zeigen echte, aktive Inserate
// (das neueste pro Format) und führen dorthin. Gibt es in einem Format keines, steht dort das Format selbst und führt zur Suche.
// Nichts im Bild ist eine erzeugte Szene (die KI-Bilder mit Sessel und Auktionshammer lehnte Denis ab: "nicht so KI-mässig").
// Der Turm (public/hero-turm.jpg) ist damit abgelöst. Masse der Bühne in Prozent, Schrift der Zettel über Container-Einheiten.
// Unter 1024 px steht die Bühne unter dem Text, die Zettel als umbrechende Reihe unter der Biene.
// Im style-Block stehen keine Kind-Selektoren und keine Anführungszeichen (Hydration).
type Zettel = { typ: Typ; titel: string; zeile: string; href: string }
type Typ = 'sell' | 'auction' | 'rent' | 'free' | 'service'
const REIHE: Typ[] = ['sell', 'auction', 'rent', 'free', 'service']
const LEER: Record<Typ, { titel: string; zeile: string }> = {
  sell: { titel: 'Festpreis', zeile: 'Kaufen zum fixen Preis' },
  auction: { titel: 'Auktion', zeile: 'Bieten ab CHF 1' },
  rent: { titel: 'Miete', zeile: 'Leihen statt kaufen' },
  free: { titel: 'Gratis', zeile: 'Zum Mitnehmen' },
  service: { titel: 'Service', zeile: 'Hilfe aus der Nachbarschaft' },
}
const PERIODE: Record<string, string> = { hour: 'Stunde', day: 'Tag', week: 'Woche', month: 'Monat' }
const chf = (n: number) => `CHF ${n.toLocaleString('de-CH', { minimumFractionDigits: n % 1 ? 2 : 0 })}`
const kurz = (s: string) => (s.length > 26 ? `${s.slice(0, 25).trimEnd()}…` : s)
function zeileFuer(l: any): string {
  const name = LEER[l.listing_type as Typ].titel
  if (l.listing_type === 'free') return 'Gratis'
  if (l.listing_type === 'auction') return 'Auktion · jetzt bieten'
  if (l.listing_type === 'sell') return l.price > 0 ? `${name} · ${chf(Number(l.price))}` : name
  const p = Number(l.rent_price || l.price || 0)
  return p > 0 ? `${name} · ${chf(p)}${l.rent_period && PERIODE[l.rent_period] ? ` pro ${PERIODE[l.rent_period]}` : ''}` : name
}

export function Hero() {
  const [online, setOnline] = useState(0)
  const [zettel, setZettel] = useState<Zettel[]>(REIHE.map(typ => ({ typ, ...LEER[typ], href: `/search?type=${typ}` })))
  useEffect(() => {
    const jetzt = new Date().toISOString()
    supabase.from('listings').select('id', { count: 'exact', head: true }).eq('status', 'active')
      .or(`expires_at.is.null,expires_at.gt.${jetzt}`)
      .then(({ count }) => { if (count && count > 0) setOnline(count) })
    supabase.from('listings').select('id, title, listing_type, price, rent_price, rent_period').eq('status', 'active')
      .or(`expires_at.is.null,expires_at.gt.${jetzt}`).order('created_at', { ascending: false }).limit(60)
      .then(({ data }) => {
        if (!data || !data.length) return
        setZettel(REIHE.map(typ => {
          const l = data.find((x: any) => x.listing_type === typ && x.title)
          return l ? { typ, titel: kurz(l.title), zeile: zeileFuer(l), href: `/listing/${l.id}` } : { typ, ...LEER[typ], href: `/search?type=${typ}` }
        }))
      })
  }, [])

  return (
    <section className="ht">
      <style>{`
        .ht { position: relative; overflow: hidden; background: #F6F4EF; border-bottom: 1px solid #E5E8EC; }
        .ht-reihe { position: relative; z-index: 1; max-width: 1280px; margin: 0 auto; padding: 0 24px; box-sizing: border-box; min-height: clamp(440px, 40vw, 560px); display: flex; align-items: center; gap: 24px; }
        .ht-text { display: flex; flex-direction: column; align-items: flex-start; flex: 0 1 500px; min-width: 0; padding: 40px 0; }
        .ht-zweck { display: inline-flex; align-items: center; gap: 7px; margin-bottom: 22px; padding: 6px 13px; border-radius: 8px; background: rgba(255,255,255,.8); border: 1px solid rgba(25,22,21,.1); color: #191615; font-size: 12px; font-weight: 700; text-decoration: none; animation: htAuf .7s cubic-bezier(.2,.7,.2,1) both; }
        .ht-titel { margin: 0 0 18px; font-size: clamp(34px, 4vw, 56px); font-weight: 800; letter-spacing: -.035em; line-height: 1.03; color: #191615; }
        .ht-titel .z1, .ht-titel .z2 { display: block; animation: htAuf .8s cubic-bezier(.2,.7,.2,1) both; }
        .ht-titel .z2 { animation-delay: .1s; }
        /* Betonung über das Gewicht statt über einen gelben Strich (Denis 09.12.2026): erste Zeile leicht, zweite fett */
        .ht-titel .z1 { font-weight: 500; color: #4A433B; }
        .ht-unter { margin: 0 0 28px; max-width: 25em; font-size: clamp(16px, 1.5vw, 18.5px); line-height: 1.5; font-weight: 500; color: #4A433B; animation: htAuf .8s cubic-bezier(.2,.7,.2,1) .2s both; }
        .ht-knoepfe { display: flex; gap: 10px; flex-wrap: wrap; animation: htAuf .8s cubic-bezier(.2,.7,.2,1) .3s both; }
        .ht-knopf { display: inline-flex; align-items: center; gap: 8px; padding: 15px 26px; border-radius: 8px; font-size: 15.5px; font-weight: 800; text-decoration: none; color: #191615; background: #fff; border: 1px solid rgba(25,22,21,.12); }
        .ht-knopf.haupt { background: #F8CA51; border-color: #F8CA51; }
        .ht-zeile { display: flex; align-items: center; gap: 8px 22px; flex-wrap: wrap; margin: 22px 0 0; font-size: 13px; font-weight: 600; color: #4A433B; animation: htAuf .8s cubic-bezier(.2,.7,.2,1) .4s both; }
        .ht-live { display: inline-flex; align-items: center; gap: 8px; }
        .ht-punkt { width: 8px; height: 8px; border-radius: 50%; background: #3D6B3C; flex-shrink: 0; }
        @keyframes htAuf { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
        /* Bühne: Scheibe, Biene und Zettel. Alle Masse in Prozent der Bühne (Entwurf 870 x 470) */
        .hb { position: relative; flex: 1 1 0; min-width: 0; max-width: 800px; aspect-ratio: 870 / 470; container-type: inline-size; margin-right: -24px; }
        .hb-scheibe { position: absolute; left: 3.4%; top: 6.4%; width: 49.4%; aspect-ratio: 1; border-radius: 50%; background: #F8CA51; }
        .hb-biene { position: absolute; left: 0; top: 2.1%; width: 52.9%; height: auto; display: block; pointer-events: none; user-select: none; animation: hbRuf 3.2s ease-in-out 1.4s infinite, hbSchweb 2.7s ease-in-out infinite; transform-origin: 40% 60%; }
        /* Die Biene schwebt dauernd leicht auf und ab (translate), alle 3.2 s ruft sie: Ruck nach vorn (transform), die Scheibe
           pulst mit und aus dem Megafon laufen drei Schallbögen. */
        .hb-scheibe { animation: hbPuls 3.2s ease-out 1.4s infinite; }
        .hb-schall { position: absolute; left: 51.2%; top: 33%; width: 7%; height: 26%; pointer-events: none; }
        .hb-schall i { position: absolute; top: 50%; left: 0; aspect-ratio: .42; border: 2.5px solid transparent; border-right-color: #191615; border-radius: 50%; translate: 0 -50%; opacity: 0; transform-origin: 0 50%; animation: hbSchall 3.2s ease-out 1.4s infinite; }
        .hb-schall i:nth-child(1) { height: 42%; }
        .hb-schall i:nth-child(2) { height: 68%; left: 22%; animation-delay: 1.5s; }
        .hb-schall i:nth-child(3) { height: 96%; left: 44%; animation-delay: 1.6s; }
        .hb-zettel { position: absolute; display: block; background: #fff; border: 1px solid #191615; border-radius: 3px; padding: .65em .95em .7em 1.1em; font-size: max(11.5px, 1.72cqw); font-weight: 800; line-height: 1.25; color: #191615; text-decoration: none; white-space: nowrap; overflow: hidden; animation: hbRaus .55s cubic-bezier(.2,1.3,.4,1) both; }
        .hb-zettel:hover { background: #F6F4EF; }
        .hb-streifen { position: absolute; left: 0; top: 0; bottom: 0; width: 6px; }
        .hb-klein { display: block; font-size: .86em; font-weight: 500; color: #4A433B; }
        .hb-zettel.n1 { left: 55.2%; top: 12.8%; rotate: -9deg; animation-delay: .5s; }
        .hb-zettel.n2 { left: 65.5%; top: 29.8%; rotate: -3deg; animation-delay: .62s; }
        .hb-zettel.n3 { left: 58.6%; top: 48.5%; rotate: 2deg; animation-delay: .74s; }
        .hb-zettel.n4 { left: 67.8%; top: 66%; rotate: 7deg; animation-delay: .86s; }
        .hb-zettel.n5 { left: 54%; top: 81.7%; rotate: 12deg; animation-delay: .98s; }
        @keyframes hbRaus { from { opacity: 0; transform: translateX(-60px) scale(.5); } to { opacity: 1; transform: none; } }
        @keyframes hbRuf { 0%, 24%, 100% { transform: none; } 4% { transform: translateX(-1.2%) rotate(1.5deg) scale(.985); } 9% { transform: translateX(1.8%) rotate(-3deg) scale(1.035); } 15% { transform: translateX(.4%) rotate(1deg); } }
        @keyframes hbSchweb { 0%, 100% { translate: 0 0; } 50% { translate: 0 -2.4%; } }
        @keyframes hbPuls { 0%, 22%, 100% { scale: 1; } 9% { scale: 1.035; } }
        @keyframes hbSchall { 0%, 5% { opacity: 0; transform: translateX(-30%) scale(.6); } 10% { opacity: .85; } 24%, 100% { opacity: 0; transform: translateX(60%) scale(1.15); } }
        /* Unter 1024 px: Text oben, Biene darunter, Zettel als umbrechende Reihe */
        /* Unter 1024: Text links, Biene rechts daneben, die Zettel als eine wischbare Reihe darunter.
           Unter 640: alles untereinander, die Biene kleiner. */
        @media (max-width: 1023px) {
          .ht-reihe { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 42%); align-items: center; gap: 0 12px; min-height: 0; padding: 0 16px; }
          .ht-text { padding: 26px 0 18px; }
          .hb { display: contents; }
          .hb-kopf { position: relative; grid-column: 2; grid-row: 1; aspect-ratio: 1.12; }
          .hb-scheibe { left: 14%; top: 6%; width: 72%; }
          .hb-biene { left: 8%; top: 0; width: 80%; }
          .hb-schall { left: 85.5%; top: 27%; width: 10%; height: 28%; }
          .hb-zettel-reihe { grid-column: 1 / -1; display: flex; gap: 8px; overflow-x: auto; margin: 0 -16px; padding: 2px 16px 24px; scrollbar-width: none; scroll-snap-type: x proximity; }
          .hb-zettel-reihe::-webkit-scrollbar { display: none; }
          .hb-zettel, .hb-zettel.n1, .hb-zettel.n2, .hb-zettel.n3, .hb-zettel.n4, .hb-zettel.n5 { position: relative; left: auto; top: auto; rotate: none; flex: 0 0 auto; font-size: 12.5px; max-width: 230px; scroll-snap-align: start; animation: none; }
        }
        @media (max-width: 639px) {
          .ht-reihe { grid-template-columns: minmax(0, 1fr); }
          .ht-text { padding: 24px 0 4px; }
          .hb-kopf { grid-column: 1; grid-row: 2; width: 100%; max-width: 290px; margin: 0 auto 10px; }
        }
        @media (min-width: 1024px) { .hb-zettel-reihe { display: contents; } }
        @media (min-width: 1024px) { .hb-kopf { position: static; } }
        @media (prefers-reduced-motion: reduce) { .hb-zettel, .hb-biene, .hb-scheibe, .hb-schall i { animation: none; } }
        @media (prefers-reduced-motion: reduce) { .ht-zweck, .ht-titel .z1, .ht-titel .z2, .ht-unter, .ht-knoepfe, .ht-zeile { animation: none; } }
      `}</style>
      <div className="ht-reihe">
        <div className="ht-text">
          {/* Beta-Feedback Tacocat 08.09.: der gute Zweck steht zuoberst, als eigene Zeile über dem Titel */}
          <Link href="/impact" className="ht-zweck">
            <Flower2 size={14} color="#3D6B3C" /> 20% jeder Gebühr fliessen in den Bienenschutz
            <ArrowRight size={13} strokeWidth={2.4} />
          </Link>
          <h1 className="ht-titel"><span className="z1">Was du suchst,</span><span className="z2">hat schon jemand.</span></h1>
          <p className="ht-unter">Kaufen, bieten, mieten oder gratis mitnehmen. Die Gebühr wählst du selbst, ab 3 Prozent. Ein Fünftel davon geht an die Bienen.</p>
          <div className="ht-knoepfe">
            <Link href="/listings/new" className="ht-knopf haupt cta-pill"><Plus size={17} strokeWidth={2.4} /> Inserieren</Link>
            <Link href="/search" className="ht-knopf cta-pill">Stöbern <ArrowRight size={16} strokeWidth={2.4} /></Link>
          </div>
          {online > 0 && <p className="ht-zeile"><span className="ht-live"><span className="ht-punkt" /> {online.toLocaleString('de-CH')} Inserate gerade online</span></p>}
        </div>
        <div className="hb">
          <div className="hb-kopf">
            <span className="hb-scheibe" aria-hidden="true" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="hb-biene" src="/bee-megafon-foto.webp" width={1254} height={1254} alt="Eine Biene ruft durch ein Megafon." />
            <span className="hb-schall" aria-hidden="true"><i /><i /><i /></span>
          </div>
          <div className="hb-zettel-reihe">
            {zettel.map((z, i) => (
              <Link key={z.typ} href={z.href} className={`hb-zettel eckig n${i + 1}`}>
                <span className="hb-streifen" style={{ background: (TYP_STREIFEN as Record<string, string>)[z.typ] }} />
                {z.titel}
                <span className="hb-klein">{z.zeile}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
