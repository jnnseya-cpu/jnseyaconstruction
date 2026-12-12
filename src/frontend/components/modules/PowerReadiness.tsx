import Link from "next/link";
import styles from "./PowerReadiness.module.css";

/**
 * The power-sector offer (spec section 7b, revision of 7 Dec 2026), on the
 * Construction power section and the Consultancy page. Leads buyers in power
 * and data centres up one ladder: Site Readiness Review → Preconstruction
 * Agreement → bounded enabling or site-services package → programme call-offs.
 * Headline, body and button wording are the spec's. No prices; method only,
 * no claim of completed commissions.
 */

const ladder = [
  { name: "Site Readiness Review", text: "A paid, fixed-fee review of your site against the installation date: what is ready, what is not, and who closes each gap." },
  { name: "Preconstruction Agreement", text: "Surveys, interfaces, programme and price agreed in writing before anything is built." },
  { name: "Enabling or site-services package", text: "A bounded scope — civils, temporary utilities, compound and welfare — delivered to a signed handover." },
  { name: "Programme call-offs", text: "The same scope, controls and weekly reporting, called off site by site across your programme." },
];

const controls = [
  { name: "Ground and access", text: "Ground conditions, levels, access routes and laydown, checked before plant arrives." },
  { name: "Civil-to-electrical interfaces", text: "Bases, ducts, earthing and cable routes matched to the equipment and its supplier." },
  { name: "Temporary infrastructure", text: "Power, water, welfare and compound in place before the trades start." },
  { name: "Quality and completion", text: "Inspection and test plans, records and handover packs, signed off as each area completes." },
  { name: "Programme and change", text: "One live programme; every change priced and agreed in writing before it is built." },
];

/** The four-stage ladder (readiness review, preconstruction, package, programme call-offs). Also used on the Energy page. */
export function ReadinessLadder({ headingLevel = 4 }: { headingLevel?: 3 | 4 }) {
  const H = headingLevel === 3 ? "h3" : "h4";
  return (
    <ol className={styles.ladder}>
      {ladder.map((s, i) => (
        <li key={s.name}>
          {i === 0 && <span className={styles.start}>Start here</span>}
          <H>{s.name}</H>
          <p>{s.text}</p>
        </li>
      ))}
    </ol>
  );
}

export function PowerReadiness({ company, id = "readiness" }: { company: "construction" | "consultancy"; id?: string }) {
  return (
    <section className="section" id={id} aria-labelledby={`${id}-title`}>
      <div className="container">
        <p className="label">Power and data centres</p>
        <h2 id={`${id}-title`}>Your installation date is fixed. Is your site ready for it?</h2>
        <p className="lede" style={{ maxWidth: "62ch" }}>
          If the civils handover, temporary utilities or compound plan is still moving, we work through those interfaces with your team, price the agreed scope and
          deliver it to a signed handover.
        </p>

        <h3 style={{ marginTop: 32 }}>One ladder, one step at a time</h3>
        <ReadinessLadder />

        <div className={styles.controls}>
          <h3>Five technical controls</h3>
          <p className="muted" style={{ maxWidth: "62ch" }}>Every review, package and call-off is run against the same five controls, through to one signed handover.</p>
          <div className={styles.controlsGrid}>
            <ol className={styles.controlList} aria-label="The five technical controls">
              {controls.map((c, i) => (
                <li key={c.name} className={styles.control}>
                  <span className={styles.code} aria-hidden="true">C{i + 1}</span>
                  <h4>{c.name}</h4>
                  <p>{c.text}</p>
                </li>
              ))}
            </ol>
            <div className={styles.handover}>
              <strong>Signed handover</strong>
              <span>Your site is ready for the installation date, with the records to prove it.</span>
            </div>
          </div>
        </div>

        <p style={{ marginTop: 32 }}>
          <Link className="btn" href={`/contact?company=${company}&type=readiness-review#enquiry`}>Get a fixed-fee readiness review proposal in 5 working days</Link>
        </p>
      </div>
    </section>
  );
}
