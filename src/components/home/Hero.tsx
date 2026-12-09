'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase/supabase'
import { ArrowRight, Plus, MessageSquareHeart, Flower2 } from 'lucide-react'

// Hero mit Bild (Denis 09.12.2026: "etwas Bildliches, kein 0815-Marktplatzding", Wahl: der Turm, Fassung C).
// Rechts ein Foto: ein Stapel aus Secondhand-Dingen (Sessel, Radio, Bücher, Kamera, Spielkonsole, Lampe, Pflanze, Gitarre),
// an jedem hängt ein Anhänger in einer der fünf Formatfarben. Links Satz, EIN gelber Hauptknopf, Nebenknopf, echte Zahl.
// Das Foto (public/hero-turm.jpg, 1415 x 800) ist erzeugt, sein Hintergrund ist das Beige der Fläche (#F0E0D1). Der linke
// Bildrand blendet per Maske aus, damit Foto und Fläche ohne Kante ineinander übergehen.
// Am Handy steht das Foto unter dem Text, auf den Stapel zugeschnitten. Keine Bewegung im Bild, nur der Text kommt herein.
// Im style-Block stehen keine Kind-Selektoren und keine Anführungszeichen (Hydration).
export function Hero() {
  const [online, setOnline] = useState(0)
  useEffect(() => {
    supabase.from('listings').select('id', { count: 'exact', head: true }).eq('status', 'active')
      .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
      .then(({ count }) => { if (count && count > 0) setOnline(count) })
  }, [])

  return (
    <section className="ht">
      <style>{`
        .ht { position: relative; overflow: hidden; background: #F0E0D1; border-bottom: 1px solid #E5E8EC; }
        .ht-bild { position: absolute; right: 0; bottom: 0; height: 100%; width: auto; max-width: none; display: block; -webkit-mask-image: linear-gradient(to right, transparent 0, #000 22%); mask-image: linear-gradient(to right, transparent 0, #000 22%); pointer-events: none; user-select: none; }
        .ht-reihe { position: relative; z-index: 1; max-width: 1280px; margin: 0 auto; padding: 0 24px; box-sizing: border-box; min-height: clamp(440px, 42vw, 600px); display: flex; align-items: center; }
        .ht-text { display: flex; flex-direction: column; align-items: flex-start; max-width: 560px; padding: 40px 0; }
        .ht-zweck { display: inline-flex; align-items: center; gap: 7px; margin-bottom: 22px; padding: 6px 13px; border-radius: 8px; background: rgba(255,255,255,.8); border: 1px solid rgba(25,22,21,.1); color: #191615; font-size: 12px; font-weight: 700; text-decoration: none; animation: htAuf .7s cubic-bezier(.2,.7,.2,1) both; }
        .ht-titel { margin: 0 0 18px; font-size: clamp(34px, 4.4vw, 62px); font-weight: 800; letter-spacing: -.035em; line-height: 1.03; color: #191615; }
        .ht-titel .z1, .ht-titel .z2 { display: block; animation: htAuf .8s cubic-bezier(.2,.7,.2,1) both; }
        .ht-titel .z2 { animation-delay: .1s; }
        .ht-marker { background: linear-gradient(transparent 62%, #F4C03F 62%, #F4C03F 94%, transparent 94%); padding: 0 .06em; margin: 0 -.06em; -webkit-box-decoration-break: clone; box-decoration-break: clone; }
        .ht-unter { margin: 0 0 28px; max-width: 25em; font-size: clamp(16px, 1.5vw, 18.5px); line-height: 1.5; font-weight: 500; color: #4A433B; animation: htAuf .8s cubic-bezier(.2,.7,.2,1) .2s both; }
        .ht-knoepfe { display: flex; gap: 10px; flex-wrap: wrap; animation: htAuf .8s cubic-bezier(.2,.7,.2,1) .3s both; }
        .ht-knopf { display: inline-flex; align-items: center; gap: 8px; padding: 15px 26px; border-radius: 8px; font-size: 15.5px; font-weight: 800; text-decoration: none; color: #191615; background: #fff; border: 1px solid rgba(25,22,21,.12); }
        .ht-knopf.haupt { background: #F4C03F; border-color: #F4C03F; }
        .ht-zeile { display: flex; align-items: center; gap: 8px 22px; flex-wrap: wrap; margin: 22px 0 0; font-size: 13px; font-weight: 600; color: #4A433B; animation: htAuf .8s cubic-bezier(.2,.7,.2,1) .4s both; }
        .ht-live { display: inline-flex; align-items: center; gap: 8px; }
        .ht-punkt { width: 8px; height: 8px; border-radius: 50%; background: #3D6B3C; flex-shrink: 0; }
        .ht-betalink { display: inline-flex; align-items: center; gap: 6px; color: #4A433B; text-decoration: underline; text-underline-offset: 3px; }
        @keyframes htAuf { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
        /* Tablet: das Foto rückt nach rechts hinaus, damit der Text frei bleibt */
        @media (max-width: 1100px) { .ht-bild { right: -14%; } .ht-text { max-width: 470px; } }
        /* Handy: Text oben, Foto darunter, auf den Stapel zugeschnitten */
        @media (max-width: 767px) {
          .ht-reihe { display: block; min-height: 0; padding: 0 16px; }
          .ht-text { max-width: none; padding: 26px 0 8px; }
          .ht-bild { position: static; width: 100%; height: auto; aspect-ratio: 4 / 3.6; object-fit: cover; object-position: 80% bottom; -webkit-mask-image: linear-gradient(to bottom, transparent 0, #000 14%); mask-image: linear-gradient(to bottom, transparent 0, #000 14%); }
        }
        @media (prefers-reduced-motion: reduce) { .ht-zweck, .ht-titel .z1, .ht-titel .z2, .ht-unter, .ht-knoepfe, .ht-zeile { animation: none; } }
      `}</style>
      <div className="ht-reihe">
        <div className="ht-text">
          {/* Beta-Feedback Tacocat 08.09.: der gute Zweck steht zuoberst, als eigene Zeile über dem Titel */}
          <Link href="/impact" className="ht-zweck">
            <Flower2 size={14} color="#3D6B3C" /> 20% jeder Gebühr fliessen in den Bienenschutz
            <ArrowRight size={13} strokeWidth={2.4} />
          </Link>
          <h1 className="ht-titel"><span className="z1">Was du suchst,</span><span className="z2"><span className="ht-marker">hat schon jemand.</span></span></h1>
          <p className="ht-unter">Kaufen, bieten, mieten oder gratis mitnehmen. Die Gebühr wählst du selbst, ab 3 Prozent. Ein Fünftel davon geht an die Bienen.</p>
          <div className="ht-knoepfe">
            <Link href="/listings/new" className="ht-knopf haupt cta-pill"><Plus size={17} strokeWidth={2.4} /> Inserieren</Link>
            <Link href="/search" className="ht-knopf cta-pill">Stöbern <ArrowRight size={16} strokeWidth={2.4} /></Link>
          </div>
          <p className="ht-zeile">
            {online > 0 && <span className="ht-live"><span className="ht-punkt" /> {online.toLocaleString('de-CH')} Inserate gerade online</span>}
            <Link href="/beta" className="ht-betalink"><MessageSquareHeart size={14} /> Geschlossene Beta: so testest du mit</Link>
          </p>
        </div>
      </div>
      {/* Foto nach dem Text im Quelltext: am Handy steht es darunter, am Desktop liegt es absolut rechts hinter dem Text */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="ht-bild" src="/hero-turm.jpg" width={1415} height={800} alt="Ein Stapel gebrauchter Dinge auf einem roten Sessel: Radio, Bücher, Kamera, Spielkonsole, Lampe und Pflanze, daneben eine Gitarre. An jedem hängt ein farbiger Anhänger." />
    </section>
  )
}
