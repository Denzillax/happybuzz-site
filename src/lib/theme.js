// ═══════════════════════════════════════════════════════════════
// BEEDARO Design Tokens — Single Source of Truth
// Regel seit 09.12.2026 (Denis: einheitlich, professionell): Gelb = Hauptaktion, Dunkel = alles übrige Klickbare und Text,
// Rot = Löschen/Fehler/Favoriten, Grün = Erfolg, Ocker = Warten. Türkis und Blau gibt es nicht mehr: die alten Namen
// teal/blue/green bleiben als Aliasse, damit bestehender Code weiterläuft.
// ═══════════════════════════════════════════════════════════════

export const colors = {
  // Brand (Gold = nur Marke, Logo, Featured) — Werte gemäß Brand-Spec (CLAUDE.md)
  yellow:     "#F8CA51",
  yellowSoft: "#FFF5D8",
  yellowHover:"#D9A005",
  yellowLight:"#FFF5D8",
  yellowDark: "#D9A005",

  // CTA (Teal = alles Klickbare)
  teal:       "#191615",
  tealDark:   "#191615",

  // Natur-Grün (Bee-Impact, Gratis, Naturschutz) — Brand-Spec #50804F.
  // NICHT mit `green` verwechseln: das ist ein Legacy-Alias auf Teal (s.u.).
  nature:     "#50804F",
  natureSoft: "#EAF1E9",

  // Signal (Red = Dringlichkeit, Badges, Alerts)
  red:        "#C62828",
  redSoft:    "#FDECEA",

  // Text
  dark:       "#191615",
  graphite:   "#34343B",
  muted:      "#5B626C",
  mutedLt:    "#686E78",

  // Surface
  cream:      "#F5F6F8",   // Off-White-Tint (Panels, Chips, Hover) auf weisser Seite — ersetzt frühere Sand-Fläche
  surface:    "#FFFFFF",
  warm:       "#F5F6F8",
  cloud:      "#F5F6F8",

  // Borders
  border:     "#E5E8EC",
  borderLt:   "#EEF0F3",

  // Info
  sky:        "#191615",
  skySoft:    "#F5F6F8",

  // Legacy aliases (backward compat) — ACHTUNG: green = Teal (für Verifiziert/
  // Erfolg). Für echtes Natur-Grün `nature`/`natureSoft` nutzen.
  green:      "#3D6B3C",
  greenSoft:  "#E7F3E4",
  blue:       "#191615",
  blueSoft:   "#F5F6F8",
};

export const fonts = {
  head: "'General Sans', 'Inter', system-ui, sans-serif",
  body: "'Manrope', system-ui, sans-serif",
};

// Klar-Look (Ricardo-inspiriert): weiche Rundungen statt eckigem Katalog.
// full bleibt fuer Kreise (Avatare, Punkte) erhalten.
export const radius = {
  sm: 8,
  md: 8,   // Karten, Boxen, Knöpfe und Felder einheitlich 8 (Denis 09.12.2026, vorher 12)
  lg: 8,
  xl: 8,
  full: 9999,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const shadows = {
  sm:   "0 2px 8px rgba(0,0,0,.04)",
  md:   "0 4px 16px rgba(0,0,0,.06)",
  lg:   "0 8px 30px rgba(0,0,0,.1)",
  card:      "0 4px 16px rgba(0,0,0,.05)",   // dezenter Dauer-Schatten (Karten-Ruhezustand)
  cardHover: "0 10px 30px rgba(0,0,0,.10)",  // Hover-Lift
};

export const T = { ...colors, ...fonts, ...radius, ...spacing };
