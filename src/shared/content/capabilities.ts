/**
 * Specialist capabilities (spec 5f, 12 Dec 2026; copy deck "Specialist
 * capabilities"). Every capability says plainly whether our own team leads it
 * or an accredited specialist delivers it under our control: about 80% of the
 * work is subcontracted and no plant is owned. Nothing is called "in-house"
 * unless Nseya employs the people who do it, and no photos, plant or projects
 * that are not Nseya's own. Evidence (certificates, records) is shown only once held.
 */

export interface Capability {
  id: string;
  name: string;
  text: string;
  /** Who delivers it, from the spec table. */
  delivery: string;
  group: "leads" | "specialists";
}

export const capabilitiesIntro =
  "Our own managers lead every job. Accredited specialists deliver the specialist work under our control, so you get the right expert for every package and one team accountable for all of it.";

export const capabilities: Capability[] = [
  {
    id: "engineering-design",
    name: "Engineering and design",
    text: "BIM coordination, interface control and constructability checks before anything is built. Permanent design comes from chartered partner engineers, coordinated by us in one model.",
    delivery: "Nseya Consultancy leads; chartered design partners",
    group: "leads",
  },
  {
    id: "building-construction",
    name: "Building construction",
    text: "From extensions and conversions to new homes and commercial buildings, run by our managers with vetted local trades.",
    delivery: "Nseya Construction leads; trade subcontractors",
    group: "leads",
  },
  {
    id: "utilities-electrical",
    name: "Utilities and electrical services",
    text: "Ducts, water, drainage, power and M&E, installed by certified firms, with contestable grid connections through NERS-accredited partners.",
    delivery: "Nseya Construction leads; NICEIC or NAPIT-certified firms; NERS-accredited partners for contestable connections",
    group: "leads",
  },
  {
    id: "testing-commissioning",
    name: "Testing and commissioning",
    text: "Inspection and test plans, hold points and test records, ending in a signed handover for every work front.",
    delivery: "Nseya Construction leads; specialist testers",
    group: "leads",
  },
  {
    id: "ground-engineering",
    name: "Ground engineering",
    text: "Investigation, piling, ground improvement and working platforms, delivered by specialist contractors and signed off against the ground-information register.",
    delivery: "Specialist subcontractors, managed by Nseya Construction",
    group: "specialists",
  },
  {
    id: "tunnelling",
    name: "Tunnelling",
    text: "Trenchless crossings under roads, rail and rivers for cable routes and utilities: directional drilling, micro-tunnelling and pipe jacking by specialist partners.",
    delivery: "Specialist subcontractors",
    group: "specialists",
  },
  {
    id: "fabrication-welding",
    name: "Fabrication and welding",
    text: "Plant and supporting steelwork and coded welding from UK structural fabricators, delivered to programme.",
    delivery: "UK structural fabricators",
    group: "specialists",
  },
  {
    id: "plant-equipment",
    name: "Plant and equipment",
    text: "The right plant for each package, hired from vetted suppliers and checked on site. We never carry idle plant, and you never pay for it.",
    delivery: "Hired from vetted suppliers, never owned",
    group: "specialists",
  },
];
