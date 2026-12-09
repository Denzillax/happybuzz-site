import Link from 'next/link'
import { MARKE_B, MARKE_STRICH, WORT_PFADE, VB_LOGO, LOGO_VERH } from '@/components/shared/LogoMarke'

// Logo Fassung 18 (Denis 09.12.2026): Linien-B mit Strich und Wortmarke als Pfade, siehe LogoMarke.js.
// Ganz in Ink, auf dunklem Grund weiss (white). width ist wie bisher die Gesamtbreite, damit alle Aufrufer
// (Header, Fuss, Admin, Login, Sperrbildschirm) unverändert passen.
export function Logo({ width = 400, white = false }: { width?: number, white?: boolean }) {
  return (
    <Link href="/" aria-label="BEEDARO, zur Startseite" className="bd-logo flex items-center shrink-0"
      style={{ width, color: white ? '#fff' : '#191615', textDecoration: 'none' }}>
      <svg width={width} height={width * LOGO_VERH} viewBox={VB_LOGO} aria-hidden="true" style={{ display: 'block' }}>
        <path d={MARKE_STRICH} fill="currentColor" />
        <path d={MARKE_B} fill="currentColor" />
        {WORT_PFADE.map((d, i) => <path key={i} d={d} fill="currentColor" />)}
      </svg>
    </Link>
  )
}
