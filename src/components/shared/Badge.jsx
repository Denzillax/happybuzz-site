import { colors, fonts } from "@/lib/theme";
import { TYP_FARBEN } from "@/lib/constants";

export function Badge({ children, bg = colors.warm, color = colors.muted, style = {} }) {
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 4,
      padding: "3px 10px", borderRadius: 999,
      background: bg, color, fontSize: 11, fontWeight: 700,
      fontFamily: fonts.body, letterSpacing: ".03em",
      lineHeight: 1.4, whiteSpace: "nowrap", ...style,
    }}>
      {children}
    </span>
  );
}

// Format-Schild, app-weit dasselbe (Denis 09.12.2026): helle Formatfarbe, dunkle Schrift, Grossbuchstaben, 3px Ecken.
// Farben aus TYP_FARBEN (constants.js), dieselben wie Streifen und Inseratkarte. Kantig = Format, rund = Zustand.
const TYP_NAME = { sell: "Festpreis", auction: "Auktion", rent: "Miete", free: "Gratis", service: "Service" };
export function TypeBadge({ type, style = {} }) {
  const f = TYP_FARBEN[type] || TYP_FARBEN.sell;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", padding: "3px 8px", borderRadius: 3,
      background: f.bg, color: f.fg, fontSize: 10.5, fontWeight: 800, fontFamily: fonts.body,
      letterSpacing: ".06em", textTransform: "uppercase", lineHeight: 1.4, whiteSpace: "nowrap", flexShrink: 0, ...style,
    }}>
      {TYP_NAME[type] || TYP_NAME.sell}
    </span>
  );
}

export function StatusBadge({ status }) {
  const config = {
    active:   { bg: "#E8F5E9", color: "#2E7D32", label: "Aktiv" },
    draft:    { bg: colors.warm, color: colors.muted, label: "Entwurf" },
    paused:   { bg: "#FFF3E0", color: "#CD3800", label: "Pausiert" },
    sold:     { bg: "#E3F2FD", color: "#1565C0", label: "Verkauft" },
    rented:   { bg: "#E3F2FD", color: "#1565C0", label: "Vermietet" },
    inactive: { bg: colors.warm, color: colors.muted, label: "Inaktiv" },
  };
  const c = config[status] || config.draft;
  return <Badge bg={c.bg} color={c.color}>{c.label}</Badge>;
}
