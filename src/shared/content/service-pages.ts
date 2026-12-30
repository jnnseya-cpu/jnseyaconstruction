/**
 * Content for each service's own page (/services/<slug>), for Nseya Consultancy
 * and Nseya Construction. ETABLIX services stay on etablix.com (separate website).
 *
 * Honesty rules apply to every line: describe what we do and how, never past
 * company projects, records, turnover or prices; partners are named where
 * partners do the work (NERS, carded M&E subcontractors); land valuation is
 * appraisal, not RICS Red Book valuation; planning is managed end to end, not an
 * in-house planning team; acquisition is support for clients buying land.
 */
export interface ServicePage {
  /** The problem the client has, in one or two sentences. */
  problem: string;
  whatWeDo: string[];
  deliverables: string[];
  /** Who does the work. */
  delivery: string;
  /** Up to three related service slugs (Consultancy or Construction). */
  related: string[];
}

export const servicePages: Record<string, ServicePage> = {
  /* ---------------- Nseya Consultancy ---------------- */
  "land-appraisal": {
    problem: "Most schemes are won or lost on the price paid for the land. Without a residual appraisal you are guessing what a site is worth to your scheme.",
    whatWeDo: [
      "Residual land value for the scheme you want to build, tested against realistic build costs, fees and finance.",
      "Development appraisals and viability, including affordable housing and planning obligations.",
      "Sensitivity tests on sales values, build cost and programme, so you see where the scheme breaks.",
      "A clear go, renegotiate or walk-away recommendation.",
    ],
    deliverables: ["Development appraisal and residual land value", "Viability summary with sensitivity tests", "Key risks and the questions to settle before you buy"],
    delivery: "Our own team. A land appraisal is not a formal RICS Red Book valuation; we tell you when you need one.",
    related: ["site-acquisition", "feasibility-studies", "planning"],
  },
  "site-acquisition": {
    problem: "A site that looks right on a map can hide title problems, poor ground, no utility capacity or a difficult planning history.",
    whatWeDo: [
      "Site searches against your brief: size, location, access and use.",
      "Due diligence on title, ground conditions, utilities, access and planning history.",
      "Utility and grid capacity checks before you commit.",
      "Acquisition support alongside your solicitors and agents, through to completion.",
    ],
    deliverables: ["Shortlist of sites against your brief", "Due diligence report with red flags", "Acquisition checklist for your solicitors and agents"],
    delivery: "Our own team, working for you as the buyer. We do not buy land ourselves.",
    related: ["land-appraisal", "planning", "grid-connections"],
  },
  planning: {
    problem: "Planning applications stall on missing surveys, weak pre-application work and conditions nobody owns after permission.",
    whatWeDo: [
      "Site constraints and planning history reviewed before design starts.",
      "Pre-application advice with the local planning authority.",
      "The full application, with every survey and report it needs, coordinated and submitted.",
      "Discharge of conditions after permission, tracked to sign-off.",
    ],
    deliverables: ["Planning strategy and constraints summary", "Coordinated application pack", "Conditions tracker through to discharge"],
    delivery: "Managed end to end by our team, with specialist consultants for each survey and report.",
    related: ["land-appraisal", "feasibility-studies", "development-management"],
  },
  "grid-connections": {
    problem: "A grid connection can take longer than the build itself. Late applications and unmanaged wayleaves are where energisation dates are lost.",
    whatWeDo: [
      "Capacity checks and the connection application to the network operator.",
      "Offer review, acceptance and the milestones that come with it.",
      "Wayleaves and easements with landowners.",
      "The cable route, substation civils and connection works through to energisation.",
    ],
    deliverables: ["Connection strategy and programme to energisation", "Application, offer and milestone tracker", "Wayleave and easement register"],
    delivery: "Led by our team. Contestable works are carried out with NERS-accredited partners; civils by Nseya Construction.",
    related: ["hv-grid-interface-management", "cable-civils", "substation-civils"],
  },
  "hv-grid-interface-management": {
    problem: "On substation and grid projects the civils contractor, the HV equipment supplier and the network operator each work to their own programme. The energisation date slips at the handovers between them.",
    whatWeDo: [
      "An interface register: who supplies, installs, tests and certifies every item.",
      "Energisation readiness reviews against the network operator's requirements.",
      "Commissioning interfaces planned and tracked to signed handover.",
      "Subcontractor governance: permits, competence and sign-off on live sites.",
    ],
    deliverables: ["Interface register and responsibility matrix", "Energisation readiness report", "Signed handover for every work front"],
    delivery: "Our own team, led by a manager who has delivered grid and data-centre programmes.",
    related: ["grid-connections", "project-controls", "substation-civils"],
  },
  "development-management": {
    problem: "Landowners and developers often manage planning, design, procurement and build through separate advisers, and nobody owns the whole.",
    whatWeDo: [
      "One lead from appraisal to handover, reporting to you.",
      "Planning, design and procurement run to one programme and budget.",
      "Contractor selection and contract set-up.",
      "Build oversight, then handover with complete records.",
    ],
    deliverables: ["Development programme and budget", "Monthly report on cost, programme and risk", "Handover file"],
    delivery: "Our own team, with specialist consultants appointed and managed by us.",
    related: ["land-appraisal", "planning", "project-management"],
  },
  "project-management": {
    problem: "Projects drift when nobody owns the plan, decisions are made in meetings without records, and risks surface only when they cost money.",
    whatWeDo: [
      "One accountable lead from business case to handover.",
      "A single plan covering scope, programme, cost and risk.",
      "Change control, with every change priced and agreed before it is built.",
      "Weekly reporting you can act on.",
    ],
    deliverables: ["Project execution plan", "Weekly progress, cost and risk report", "Decision and change logs"],
    delivery: "Our own team.",
    related: ["project-controls", "cost-management", "tender-and-procurement"],
  },
  "cost-management": {
    problem: "Budgets are set early and lost slowly, through untracked changes and valuations nobody checks.",
    whatWeDo: [
      "Estimates and cost plans from the earliest design stage.",
      "Value engineering that keeps what matters to the scheme.",
      "Monthly valuations and change control during the build.",
      "Final accounts agreed on evidence.",
    ],
    deliverables: ["Estimate and cost plan", "Monthly cost report", "Agreed final account"],
    delivery: "Our own team.",
    related: ["project-management", "feasibility-studies", "project-controls"],
  },
  "project-controls": {
    problem: "Most projects find out they are late from the people who are late. By then the recovery costs more than the delay.",
    whatWeDo: [
      "A baseline programme everyone signs up to.",
      "Earned value, so progress is measured, not reported.",
      "Risk and change control with owners and dates.",
      "Live dashboards in CONSTRUX that you can open at any time.",
    ],
    deliverables: ["Baseline programme", "Live CONSTRUX dashboards", "Risk register and change log"],
    delivery: "Our own team.",
    related: ["project-management", "hv-grid-interface-management", "bim-information-management"],
  },
  "feasibility-studies": {
    problem: "Schemes are often designed before anyone has checked the site, the cost or the funding route.",
    whatWeDo: [
      "Site and constraints review.",
      "Options compared on cost, programme and planning risk.",
      "Order-of-cost estimate and outline programme.",
      "Funding and procurement routes set out.",
    ],
    deliverables: ["Feasibility report with recommended option", "Order-of-cost estimate", "Outline programme and next steps"],
    delivery: "Our own team, with specialist surveys where the site needs them.",
    related: ["land-appraisal", "planning", "cost-management"],
  },
  "bim-information-management": {
    problem: "Clashes found on site cost far more than clashes found in the model, and asset data lost at handover costs the client for years.",
    whatWeDo: [
      "Information requirements and the BIM execution plan to BS EN ISO 19650.",
      "A common data environment with status codes and approvals.",
      "Federated models and weekly clash review between disciplines.",
      "Asset information checked against your requirements and handed over as structured data (COBie where required).",
    ],
    deliverables: ["BIM execution plan", "Clash reports and resolved-issues log", "Asset information model at handover"],
    delivery: "Our own team.",
    related: ["project-controls", "building-safety", "project-management"],
  },
  "building-safety": {
    problem: "Higher-risk buildings now need evidence at each gateway, and missing information stops a project at the gateway, not before it.",
    whatWeDo: [
      "Gateway 2 and Gateway 3 readiness reviews.",
      "The golden thread of building information, set up and kept current.",
      "CDM client advice: duties, appointments and the information clients must provide.",
      "Change control that keeps the safety case intact.",
    ],
    deliverables: ["Gateway readiness review", "Golden thread structure and checks", "CDM client duties checklist"],
    delivery: "Our own team.",
    related: ["bim-information-management", "project-management", "tender-and-procurement"],
  },
  "tender-and-procurement": {
    problem: "A weak procurement strategy or an unclear tender pack leads to poor bids, challenges and disputes that last the whole contract.",
    whatWeDo: [
      "Procurement strategy and contract choice.",
      "Tender packs with clear scope, interfaces and evaluation criteria.",
      "Clarifications, evaluation and moderation that stand up under the Procurement Act 2023.",
      "Contract award and set-up.",
    ],
    deliverables: ["Procurement strategy", "Tender pack and evaluation model", "Evaluation report and award recommendation"],
    delivery: "Our own team. Nseya Construction never bids a tender that Nseya Consultancy runs for a client.",
    related: ["project-management", "cost-management", "bid-on"],
  },
  "bid-on": {
    problem: "Good SME contractors lose framework and tender places on paperwork: prequalification questions, policies and evidence they have never had to write.",
    whatWeDo: [
      "Prequalification and framework applications.",
      "Tender responses written to the client's evaluation criteria.",
      "Policies and evidence packs that buyers in energy and the public sector ask for.",
      "A bid library you keep and reuse.",
    ],
    deliverables: ["Prequalification or tender submission", "Policy and evidence pack", "Reusable bid library"],
    delivery: "Our own team, for contractors entering energy and public-sector supply chains.",
    related: ["tender-and-procurement", "building-safety", "project-controls"],
  },

  /* ---------------- Nseya Construction ---------------- */
  "site-enabling-works": {
    problem: "Land is rarely ready to build on. Clearance, contamination, levels and utilities decide whether the main build starts on time.",
    whatWeDo: [
      "Site clearance and demolition.",
      "Remediation and earthworks.",
      "Roads, drainage and utility connections.",
      "Temporary works and site set-up for the main build.",
    ],
    deliverables: ["Enabling works programme", "Weekly progress and cost report", "Handover of a site ready to build on"],
    delivery: "Led by our own managers and supervisors; works by vetted subcontractors.",
    related: ["design-and-build-housing", "substation-civils", "commercial-and-mixed-use"],
  },
  "renovations-and-extensions": {
    problem: "Homeowners want a fixed price, one person to call and a builder who turns up when they said they would.",
    whatWeDo: [
      "Single and double storey, side return and wrap-around extensions.",
      "Loft, garage and basement conversions.",
      "Renovations and refurbishment.",
      "Weekly progress updates and photos.",
    ],
    deliverables: ["A written fixed-price quote before you commit", "A named manager for your job", "Weekly updates and photos"],
    delivery: "Led by our own managers; work by vetted local trades. This service is on jnseya.co.uk until it moves to this site during 2027.",
    related: ["design-and-build-housing", "mechanical-electrical-hvac", "site-enabling-works"],
  },
  "design-and-build-housing": {
    problem: "Small housing sites carry the same risks as large ones, with less room to absorb them.",
    whatWeDo: [
      "Design development from planning drawings to construction issue.",
      "BIM-checked drawings before work starts.",
      "Construction through to completion and handover.",
      "Building control and warranty inspections managed for you.",
    ],
    deliverables: ["Design and build programme", "Weekly progress and cost report", "Completion with handover file"],
    delivery: "Led by our own managers; about 80% of the work by vetted subcontractors.",
    related: ["site-enabling-works", "mechanical-electrical-hvac", "renovations-and-extensions"],
  },
  "commercial-and-mixed-use": {
    problem: "Commercial and public buildings stay in use while they are improved, so programme and disruption matter as much as the build.",
    whatWeDo: [
      "Fit-out and refurbishment, including occupied buildings.",
      "New build for commercial and mixed-use schemes and the public estate.",
      "Phasing and logistics planned around the people using the building.",
      "Testing, commissioning and handover with asset data.",
    ],
    deliverables: ["Phasing and logistics plan", "Weekly progress and cost report", "Handover file and asset data"],
    delivery: "Led by our own managers as principal contractor under CDM 2015; works by vetted subcontractors.",
    related: ["mechanical-electrical-hvac", "site-enabling-works", "design-and-build-housing"],
  },
  "substation-civils": {
    problem: "Substation and generation sites have fixed equipment delivery dates. Foundations and access that are not ready hold up the electrical installation.",
    whatWeDo: [
      "Foundations, plinths and transformer bunds.",
      "Cable trenches and ductbanks.",
      "Control-building shells.",
      "Access roads, drainage and fencing.",
    ],
    deliverables: ["Civils programme tied to the equipment delivery dates", "Inspection and test records for every work front", "Signed handover to the electrical contractor"],
    delivery: "Led by our own managers and supervisors, trained to EUSR SHEA Power; works by vetted subcontractors.",
    related: ["cable-civils", "hv-grid-interface-management", "grid-connections"],
  },
  "cable-civils": {
    problem: "Cable routes cross roads, rivers and other people's land. Each crossing and joint bay is a point where the programme can slip.",
    whatWeDo: [
      "Cable-route trenching and ducting for 33kV and 132kV circuits.",
      "HDD crossings and their interfaces.",
      "Joint bays and link boxes.",
      "Reinstatement to the highway authority's or landowner's standard.",
    ],
    deliverables: ["Route programme with crossing and joint-bay dates", "As-laid records", "Reinstatement sign-off"],
    delivery: "Street-works-qualified subcontractors led by our managers. Work on assets a network operator will adopt runs under a NERS-accredited partner until we hold NERS ourselves; HV jointing by accredited partners.",
    related: ["substation-civils", "grid-connections", "hv-grid-interface-management"],
  },
  "data-centre-construction": {
    problem: "Data-centre campuses run to hard power-on dates, with many packages working around each other on one site.",
    whatWeDo: [
      "Groundworks and drainage.",
      "Cable ducting and containment routes.",
      "Substation bases and plinths.",
      "Site services packages, coordinated with the main contractor's programme.",
    ],
    deliverables: ["Package programme aligned to the main contractor's", "Inspection and test records", "Signed handover for every work front"],
    delivery: "As a package contractor to the main contractor; led by our own managers, works by vetted subcontractors.",
    related: ["substation-civils", "mechanical-electrical-hvac", "cable-civils"],
  },
  "mechanical-electrical-hvac": {
    problem: "Building services are where coordination problems surface last and cost most: clashes, late testing and missing certificates at handover.",
    whatWeDo: [
      "Mechanical and electrical installation.",
      "Heating, ventilation and air conditioning.",
      "Coordination in the model before installation.",
      "Testing, commissioning and certificates for handover.",
    ],
    deliverables: ["Coordinated services installation", "Test and commissioning records", "Certificates and O&M information at handover"],
    delivery: "Through approved, carded subcontractors, managed by our own team.",
    related: ["commercial-and-mixed-use", "data-centre-construction", "design-and-build-housing"],
  },
};
