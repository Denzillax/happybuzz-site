import { redirect } from "next/navigation";

// Die Tester-Seite (Checklisten, Reparatur-Log, Melder-Rangliste) ist seit 09.12.2026 abgelöst (Denis: alle
// Betatester-Infos entfernen). Alte Links, etwa aus Mails, landen auf der Startseite. Der frühere Inhalt steht
// in der Git-Historie (bis Commit b7cd4e2). Feedback geht über den schwebenden Knopf (BetaFeedback.jsx).
export default function BetaSeite() {
  redirect("/");
}
