import type { EnergyIconId } from "@/shared/content/energy";

/** Line icons for the nine energy services, drawn in code (our own, no icon library). Decorative: the card title carries the meaning. */
export function EnergyIcon({ icon }: { icon: EnergyIconId }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const shapes: Record<EnergyIconId, React.ReactNode> = {
    power: (
      <>
        <circle cx="20" cy="20" r="14" />
        <path d="M22 8 L14 22 H20 L18 32 L26 18 H20 Z" />
      </>
    ),
    substation: (
      <>
        <path d="M6 34 H34" />
        <rect x="9" y="24" width="22" height="10" />
        <circle cx="16" cy="17" r="6" />
        <circle cx="24" cy="17" r="6" />
        <path d="M16 6 V11 M24 6 V11" />
      </>
    ),
    cable: (
      <>
        <path d="M4 10 H36" strokeDasharray="3 3" />
        <path d="M8 10 V32 H32 V10" />
        <circle cx="14" cy="26" r="3" />
        <circle cx="20" cy="26" r="3" />
        <circle cx="26" cy="26" r="3" />
        <path d="M10 18 H30" strokeDasharray="2 2" />
      </>
    ),
    ohl: (
      <>
        <path d="M14 36 L18 6 H22 L26 36" />
        <path d="M16 22 H24 M15 29 H25 M17 14 H23" />
        <path d="M8 10 H32 M8 10 V13 M32 10 V13" />
        <path d="M15 22 L25 29 M25 22 L15 29" />
      </>
    ),
    converter: (
      <>
        <rect x="6" y="9" width="28" height="22" />
        <path d="M20 9 V31" />
        <path d="M9 20 C11 16 13 16 14.5 20 C16 24 18 24 18 20" />
        <path d="M23 18 H31 M23 22 H31" />
      </>
    ),
    decommissioning: (
      <>
        <rect x="8" y="16" width="16" height="16" />
        <path d="M24 24 H34 M30 20 L34 24 L30 28" />
        <path d="M8 22 L24 32 M24 16 L8 32" strokeDasharray="2 2" />
        <path d="M12 16 V10 H20 V16" />
      </>
    ),
    solar: (
      <>
        <circle cx="30" cy="9" r="4" />
        <path d="M30 2 V3 M37 9 H36 M35 4 L34 5" />
        <path d="M5 30 L11 16 H29 L23 30 Z" />
        <path d="M8 23 H26 M14 16 L10 30 M20 16 L16 30" />
        <path d="M17 30 V36 M12 36 H22" />
      </>
    ),
    wind: (
      <>
        <path d="M20 16 V36 M15 36 H25" />
        <circle cx="20" cy="14" r="2" />
        <path d="M20 12 L19 3 M21.7 15 L30 19 M18.3 15 L10 19" />
      </>
    ),
    bess: (
      <>
        <rect x="6" y="12" width="26" height="18" rx="2" />
        <path d="M32 18 H35 V24 H32" />
        <path d="M18 15 L13 22 H19 L16 28" />
        <path d="M24 17 V25 M28 17 V25" />
      </>
    ),
  };
  return (
    <svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true" focusable="false" {...common}>
      {shapes[icon]}
    </svg>
  );
}
