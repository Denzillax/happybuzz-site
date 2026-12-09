"use client";
import { Heart } from "lucide-react";
import type { ComponentProps } from "react";

// Favoriten-Herz: wieder das normale Herz (Denis 09.12.2026). Vom 25.09. bis 09.12.2026 stand hier das um 90 Grad
// gedrehte Beedaro-B. Mit dem neuen Logo (Fassung 18, Linien-B) ergibt das gedrehte Zeichen kein Herz mehr.
// Die Aufrufer bleiben unverändert: gleiche Props wie das Lucide-Symbol (size, color, fill, strokeWidth, style, className).
export function HerzIcon(props: ComponentProps<typeof Heart>) {
  return <Heart {...props} />;
}
