/**
 * Energy sector page (spec 5e, 12 Dec 2026; copy deck "Energy").
 * Card text is the copy deck's; "delivers", "lead" and "how" come from the spec
 * table. Honesty: no company history, records, borrowed projects or prices;
 * authorisations shown only once held (see TO CONFIRM notes).
 */

import { founderHolds } from "./settings";

export type EnergyGroupId = "generation" | "transmission" | "engineering";
export type EnergyIconId = "power" | "substation" | "cable" | "ohl" | "converter" | "decommissioning" | "solar" | "wind" | "bess";

export interface EnergyService {
  id: string;
  icon: EnergyIconId;
  name: string;
  group: EnergyGroupId;
  /** Card and section text (copy deck). */
  text: string;
  /** What Nseya delivers (spec table). */
  delivers: string;
  lead: string;
  how: string;
}

export const energyGroups: { id: EnergyGroupId; title: string }[] = [
  { id: "generation", title: "Generation and storage" },
  { id: "transmission", title: "Transmission and distribution" },
  { id: "engineering", title: "Engineering, end of life" },
];

export const energyServices: EnergyService[] = [
  {
    id: "solar-farms",
    icon: "solar",
    name: "Solar farms",
    group: "generation",
    text: "Tracks, ducts, cable routes, fencing and substation civils, mobilised fast.",
    delivers: "Civils, ducts, tracks, fencing, cable routes, substation civils and site set-up",
    lead: "Nseya Construction and ETABLIX",
    how: "Specialist subcontractors",
  },
  {
    id: "wind-farms",
    icon: "wind",
    name: "Wind farms",
    group: "generation",
    text: "Access tracks, crane pads, cable routes and site services for onshore schemes.",
    delivers: "Onshore civils, access tracks, crane pads, cable routes and site services",
    lead: "Nseya Construction and ETABLIX",
    how: "Specialist subcontractors",
  },
  {
    id: "battery-storage",
    icon: "bess",
    name: "Battery energy storage systems",
    group: "generation",
    text: "Platforms, plinths, ducts and connection works, with contestable works through accredited partners.",
    delivers: "Platforms, plinths, ducts, drainage, fencing, connection works and commissioning support",
    lead: "Nseya Construction",
    how: "Contestable connection works by NERS-accredited partners",
  },
  {
    id: "substations",
    icon: "substation",
    name: "Substations",
    group: "transmission",
    // "With NSI 30-authorised supervision": added at Justin's written instruction, 31 Dec 2026 (Justin is a
    // National Grid Competent Person). Drops out by itself when that authorisation expires.
    get text() {
      return `Civils, foundations, ducts, buildings and M&E, supervised by teams trained for live sites${founderHolds("ng-competent-person") ? ", with NSI 30-authorised supervision" : ""}.`;
    },
    delivers: "Civils, foundations, ducts, drainage, buildings, M&E and site services",
    lead: "Nseya Construction",
    how: "Our own managers and supervisors; specialist subcontractors",
  },
  {
    id: "transmission-cabling",
    icon: "cable",
    name: "Transmission (cabling)",
    group: "transmission",
    text: "33kV and 132kV cable route civils, from trench and duct to joint bay and reinstatement.",
    delivers: "33kV and 132kV cable route civils: trenching, ducting, joint bays, crossings, reinstatement",
    lead: "Nseya Construction",
    how: "Street-works-qualified subcontractors; HV jointing by accredited partners",
  },
  {
    id: "overhead-line",
    icon: "ohl",
    name: "Transmission (overhead line)",
    group: "transmission",
    text: "Access, laydown, foundations and site services, ready for the line team.",
    delivers: "Access roads, laydown, tower and pole foundations, temporary works and site services",
    lead: "Nseya Construction and ETABLIX",
    how: "Line erection by accredited overhead-line partners",
  },
  {
    id: "converter-stations",
    icon: "converter",
    name: "Converter stations",
    group: "transmission",
    text: "Enabling works, compounds, temporary utilities and workforce welfare around the main installation.",
    delivers: "Enabling works, compounds, temporary utilities, welfare and workforce accommodation",
    lead: "ETABLIX and Nseya Construction",
    how: "Managed mobilisation; main works by the equipment manufacturer or EPC",
  },
  {
    id: "power-engineering",
    icon: "power",
    name: "Power engineering",
    group: "engineering",
    text: "Grid-connection strategy, interface registers and BIM-coordinated sequences that de-risk the build before it starts.",
    delivers: "Grid connection strategy, interface registers, constructability, BIM coordination and 4D sequences",
    lead: "Nseya Consultancy",
    how: "Our own team; specialist electrical design by partners",
  },
  {
    id: "decommissioning",
    icon: "decommissioning",
    name: "Decommissioning",
    group: "engineering",
    text: "Safe strip-out, removal and reinstatement, with waste managed and tracked.",
    // TO CONFIRM (Justin): say "under our waste carrier registration" once the registration is held (spec 5e table).
    delivers: "Strip-out, removal, waste management and reinstatement",
    lead: "Nseya Construction",
    how: "Specialist subcontractors",
  },
];

export const energyDifferent = [
  {
    title: "Ready on the day.",
    text: "Every package is built around one question: can your cranes, equipment and people start work on the planned date? We track every civil-to-electrical interface until it is signed off.",
  },
  {
    title: "One team, three companies.",
    text: "Consultancy, construction and site services under one programme, one commercial lead and one live system, priced lean with one margin and nothing padded.",
  },
  {
    // A training commitment, not a held authorisation (spec 5e: authorisations shown only once held).
    // The founder line is Justin's own authorisation and card (Justin, 31 Dec 2026), not the company's.
    title: "Authorised for live sites.",
    get text() {
      const held = [founderHolds("ng-competent-person") && "is a National Grid Competent Person", founderHolds("shea-power") && "holds an EUSR SHEA Power passport"].filter(Boolean);
      const founder = held.length ? `Our founder, Justin Nseya, ${held.join(" and ")}. ` : "";
      return `${founder}Every power-site starter is trained to SHEA Power, and substation teams progress to National Grid NSI 30.`;
    },
  },
  {
    title: "Lower carbon by design.",
    text: "We propose low-carbon concrete and recycled materials where the design allows, plan deliveries to cut wasted journeys and track every tonne of waste.",
  },
];
