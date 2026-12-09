import { CreditCard, Clock, CheckCircle, Truck, MapPin, Star, X, AlertTriangle } from "lucide-react";

// Einzige Quelle für Bestell-/Kauf-Status (Label, Farbe, Icon).
// Superset über alle Flows (Kauf, Miete/Rückgabe, Service). Genutzt von
// /purchases, /sales und /order/[id].
// Vier Zustandstöne, überall gleich (Denis 09.12.2026): wartet Ocker, unterwegs Dunkel, erledigt Grün, Problem Rot.
// bg ist die helle Fläche für das runde Zustands-Schild (rund = Zustand, kantig = Format).
export const PURCHASE_STATUS = {
  confirmed:       { label: "Warten auf Zahlung", color: "#8A5A00", bg: "#FFF4D6", icon: CreditCard },
  pending_payment: { label: "Warten auf Zahlung", color: "#8A5A00", bg: "#FFF4D6", icon: CreditCard },
  payment_pending: { label: "Warten auf Zahlung", color: "#8A5A00", bg: "#FFF4D6", icon: CreditCard },
  payment_marked:  { label: "Zahlung markiert",   color: "#8A5A00", bg: "#FFF4D6", icon: Clock },
  paid:            { label: "Bezahlt",            color: "#3D6B3C", bg: "#E7F3E4", icon: CheckCircle },
  shipped:         { label: "Versendet",          color: "#191615", bg: "#ECEEF1", icon: Truck },
  picked_up:       { label: "Übergeben",          color: "#191615", bg: "#ECEEF1", icon: MapPin },
  delivered:       { label: "Empfangen",          color: "#3D6B3C", bg: "#E7F3E4", icon: CheckCircle },
  completed:       { label: "Abgeschlossen",      color: "#3D6B3C", bg: "#E7F3E4", icon: Star },
  cancelled:       { label: "Storniert",          color: "#C62828", bg: "#FDECEA", icon: X },
  disputed:        { label: "Beanstandet",        color: "#C62828", bg: "#FDECEA", icon: AlertTriangle },
  return_pending:  { label: "Rückgabe markiert",  color: "#8A5A00", bg: "#FFF4D6", icon: Clock },
  returned:        { label: "Zurückgegeben",      color: "#3D6B3C", bg: "#E7F3E4", icon: CheckCircle },
  damage_reported: { label: "Schaden gemeldet",   color: "#C62828", bg: "#FDECEA", icon: AlertTriangle },
};
