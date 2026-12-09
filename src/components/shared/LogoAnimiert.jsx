"use client";
import { MARKE_B, MARKE_STRICH, WORT_PFADE, VB_MARKE, VB_WORT } from "@/components/shared/LogoMarke";

// Animiertes Logo (Denis 25.09.2026, seit 09.12.2026 mit dem Logo Fassung 18): das B steht, der Strich links davor
// springt herein, danach wischt sich die Wortmarke von links auf. Einmal im App-Splash, in Schleife als Ladeanzeige
// im Admin (schleife: der Strich kommt und geht). Farbe über currentColor (white = weiss auf dunklem Grund).
// Keyframes und Klassen la-* in globals.css. Bei "weniger Bewegung" steht das Logo sofort fertig.
export function LogoAnimiert({ width = 190, white = false, schleife = false }) {
  const h = (width * 194) / 957;
  return (
    <span className={"la" + (schleife ? " la-schleife" : "")} aria-label="BEEDARO" role="img"
      style={{ display: "inline-flex", alignItems: "center", gap: (width * 11) / 957, color: white ? "#fff" : "#191615" }}>
      <svg width={(h * 204) / 194} height={h} viewBox={VB_MARKE} aria-hidden="true" style={{ display: "block", flexShrink: 0 }}>
        <path className="la-kachel" d={MARKE_STRICH} fill="currentColor" style={{ animationDelay: "150ms" }} />
        <path d={MARKE_B} fill="currentColor" />
      </svg>
      <span className="la-wort" style={{ display: "block", lineHeight: 0 }}>
        <svg width={(h * 742) / 194} height={h} viewBox={VB_WORT} aria-hidden="true" style={{ display: "block" }}>
          {WORT_PFADE.map((d, i) => <path key={i} d={d} fill="currentColor" />)}
        </svg>
      </span>
    </span>
  );
}
