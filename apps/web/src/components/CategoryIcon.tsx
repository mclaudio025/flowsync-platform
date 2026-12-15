import type { LucideIcon } from "lucide-react";
import {
  Briefcase,
  Cpu,
  Hammer,
  HeartHandshake,
  Paintbrush,
  PawPrint,
  Scale,
  Scissors,
  Sparkles,
  SprayCan,
  Stethoscope,
  Wind,
  Wrench,
  Zap,
  MapPin,
} from "lucide-react";

const CATEGORY_ICON_MAP: Record<string, LucideIcon> = {
  eletronica: Cpu,
  cabeleireiro: Scissors,
  barbearia: Scissors,
  pedreiro: Hammer,
  diarista: SprayCan,
  marceneiro: Wrench,
  eletricista: Zap,
  "ar-condicionado": Wind,
  pintor: Paintbrush,
  petshop: PawPrint,
  manicure: Sparkles,
  estetica: Sparkles,
  psicologo: Stethoscope,
  advogado: Scale,
  autonomo: Briefcase,
};

export function CategoryIcon({
  slug,
  size = 16,
  color = "currentColor",
  strokeWidth = 1.65,
}: {
  slug: string;
  size?: number;
  color?: string;
  strokeWidth?: number;
}) {
  const Icon = CATEGORY_ICON_MAP[slug] ?? MapPin;
  return <Icon size={size} color={color} strokeWidth={strokeWidth} aria-hidden="true" />;
}

/**
 * Clean inline SVG markup (16x16, stroke 1.85) for MapLibre GL HTML pins.
 * Zero emojis — crisp line iconography matching lucide-react.
 */
export function getCategoryPinSvg(slug: string): string {
  const base = (inner: string) =>
    `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;

  switch (slug) {
    case "eletronica":
      return base(
        `<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>`,
      );
    case "cabeleireiro":
    case "barbearia":
      return base(
        `<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/><line x1="8.12" y1="8.12" x2="12" y2="12"/>`,
      );
    case "pedreiro":
      return base(
        `<path d="m15 12-8.373 8.373a1 1 0 1 1-3-3L12 9"/><path d="m18 15 4-4"/><path d="m21.5 11.5-1.914-1.914A2 2 0 0 1 19 8.172V7l-2.26-2.26a6 6 0 0 0-4.202-1.756L9 2.96l.92.82A6.18 6.18 0 0 1 12 8.4V10l2 2h1.172a2 2 0 0 1 1.414.586L18.5 14.5"/>`,
      );
    case "diarista":
      return base(
        `<path d="M3 3h.01M7 5h.01M11 7h.01M3 7h.01M7 9h.01M3 11h.01"/><rect width="4" height="4" x="15" y="5"/><path d="m19 9 2 2v10c0 .6-.4 1-1 1h-6c-.6 0-1-.4-1-1V11l2-2"/>`,
      );
    case "marceneiro":
      return base(
        `<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>`,
      );
    case "eletricista":
      return base(`<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>`);
    case "ar-condicionado":
      return base(
        `<path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"/><path d="M9.6 4.6A2 2 0 1 1 11 8H2"/><path d="M12.6 19.4A2 2 0 1 0 14 16H2"/>`,
      );
    case "pintor":
      return base(
        `<path d="M18.37 2.63 14 7l-1.59-1.59a2 2 0 0 0-2.82 0L8 7l9 9 1.59-1.59a2 2 0 0 0 0-2.82L17 10l4.37-4.37a2.12 2.12 0 1 0-3-3Z"/><path d="M9 8c-2 3-4 3.5-7 4l8 10c2-1 6-5 6-7"/>`,
      );
    case "petshop":
      return base(
        `<circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z"/>`,
      );
    case "psicologo":
      return base(
        `<path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3"/><path d="M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4"/><circle cx="20" cy="10" r="2"/>`,
      );
    case "advogado":
      return base(
        `<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>`,
      );
    default:
      return base(
        `<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>`,
      );
  }
}

export { HeartHandshake };
