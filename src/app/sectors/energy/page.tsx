import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/frontend/components/PageHero";
import { CtaBand } from "@/frontend/components/CtaBand";
import { JsonLd } from "@/frontend/components/JsonLd";
import { ExternalLink } from "@/frontend/components/company/CompanyBlocks";
import { EnquiryForm } from "@/frontend/components/forms/EnquiryForm";
import { EnergyDrawing } from "@/frontend/components/modules/EnergyDrawing";
import { EnergyIcon } from "@/frontend/components/modules/EnergyIcon";
import { ReadinessLadder } from "@/frontend/components/modules/PowerReadiness";
import { SpecialistCapabilities } from "@/frontend/components/modules/SpecialistCapabilities";
import styles from "@/frontend/components/sectors/energy.module.css";
import { energyDifferent, energyGroups, energyServices } from "@/shared/content/energy";
import { group } from "@/shared/content/settings";
import { serviceSchema } from "@/shared/schema";

/* Copy: copy deck "Energy" and spec 5e (12 Dec 2026). */

export const metadata: Metadata = {
  title: { absolute: "Energy and grid construction | Nseya Group" },
  description: "Substations, cable routes, solar, wind and battery storage. We define the site, build the civils and run it, so your energisation date holds.",
  alternates: { canonical: "/sectors/energy" },
};

const readinessHref = "/contact?company=construction&type=readiness-review#enquiry";

export default function EnergyPage() {
  return (
    <div data-company="group">
      <PageHero
        crumbs={[{ name: "Sectors", href: "/services" }, { name: "Energy", href: "/sectors/energy" }]}
        label="Sectors · Energy"
        title="Grid-ready sites. Energised on time."
        lede="Substations, cable routes, renewables and battery storage. We work through the interfaces, build the civils and run the site, so your installation team arrives to a site that is ready."
        aside={<EnergyDrawing />}
      >
        <div className="btn-row" style={{ marginTop: 24 }}>
          <Link className="btn" href={readinessHref}>Get a readiness review proposal in 5 working days</Link>
          <a className="btn btn--ghost" href="#services">See our energy services</a>
        </div>
      </PageHero>

      <section className="section" aria-labelledby="what-title">
        <div className="container grid">
          <div className="span-4">
            <p className="label">What we do</p>
            <h2 id="what-title">One team at the civil-to-electrical interface</h2>
          </div>
          <div className="span-8">
            <p className="lede" style={{ color: "var(--ink)" }}>
              Nseya Group Construction is one team at the point where most power projects slip: the handover between civil works, temporary
              infrastructure and the electrical installation. Nseya Consultancy defines what the site needs, Nseya Construction builds the enabling,
              civils and M&amp;E packages, and ETABLIX runs the compound, welfare and temporary utilities.
            </p>
            <p>
              We work for grid owners, EPCs, equipment manufacturers and renewable and battery developers on regulated and private projects. You get
              one accountable partner, one live programme in CONSTRUX and a signed handover for every work front.
            </p>
            <ul style={{ listStyle: "none", padding: 0, margin: "20px 0 0", display: "grid", gap: 10 }}>
              <li><Link className="link-arrow" href="/construction#power">Power and digital at Nseya Construction</Link></li>
              <li><Link className="link-arrow" href="/consultancy#grid-connections">Grid connections at Nseya Consultancy</Link></li>
              <li>
                <Link className="link-arrow" href="/etablix">ETABLIX site services</Link>{" "}
                <ExternalLink href={group.etablixUrl}>Visit etablix.com</ExternalLink>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section className="section section--concrete" id="services" aria-labelledby="services-title">
        <div className="container">
          <p className="label">Key services</p>
          <h2 id="services-title">Nine services in three groups</h2>
          <div className={styles.groups}>
            {energyGroups.map((g) => (
              <div key={g.id} className={styles.group}>
                <h3>{g.title}</h3>
                <ul className={styles.cards}>
                  {energyServices.filter((s) => s.group === g.id).map((s) => (
                    <li key={s.id}>
                      <a className={styles.card} href={`#${s.id}`}>
                        <EnergyIcon icon={s.icon} />
                        <h4>{s.name}</h4>
                        <p>{s.text}</p>
                        <span className={styles.more} aria-hidden="true">Details ↓</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className={styles.note}>
            Delivered by Consultancy, ETABLIX and Construction · about 80% through vetted, accredited specialists, led by our own managers.
          </p>
        </div>
      </section>

      <section className="section" aria-labelledby="detail-title">
        <div className="container grid">
          <div className="span-4">
            <p className="label">Service detail</p>
            <h2 id="detail-title">Who does what</h2>
            <p className="muted">For each service: what we deliver, which company leads it and how it is delivered.</p>
          </div>
          <ul className={`span-8 ${styles.details}`}>
            {energyServices.map((s) => (
              <li key={s.id} id={s.id} className={styles.detail}>
                <h3><EnergyIcon icon={s.icon} />{s.name}</h3>
                <p>{s.text}</p>
                <dl className="dl">
                  <dt>What we deliver</dt><dd>{s.delivers}</dd>
                  <dt>Lead company</dt><dd>{s.lead}</dd>
                  <dt>Delivered how</dt><dd>{s.how}</dd>
                </dl>
                <JsonLd data={serviceSchema(s.name, s.text, group.name, `/sectors/energy#${s.id}`)} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section section--dark drawing-grid" aria-labelledby="different-title">
        <div className="container">
          <p className="label">What makes us different</p>
          <h2 id="different-title">Built around your energisation date</h2>
          <ul className={styles.tiles}>
            {energyDifferent.map((t) => (
              <li key={t.title} className={styles.tile}>
                <h3>{t.title}</h3>
                <p>{t.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section" id="how-we-work" aria-labelledby="how-title">
        <div className="container">
          <p className="label">How we work with you</p>
          <h2 id="how-title">Four steps, starting with a readiness review</h2>
          <ReadinessLadder headingLevel={3} />
          <div className="btn-row" style={{ marginTop: 24 }}>
            <Link className="btn" href={readinessHref}>Get a readiness review proposal in 5 working days</Link>
          </div>
        </div>
      </section>

      <SpecialistCapabilities id="energy-capabilities" enquiryHref="#energy-enquiry" />

      <section className="section section--concrete" aria-labelledby="projects-title">
        <div className="container">
          <p className="label">Energy projects</p>
          <h2 id="projects-title">Energy projects</h2>
          <div className={styles.empty}>
            <p>Our first energy projects will appear here.</p>
            <a className="btn btn--ghost" href="#energy-enquiry">Ask us about your programme</a>
          </div>
        </div>
      </section>

      <CtaBand
        title="Have a fixed installation date and a site still moving?"
        text="We will tell you what it takes to be ready."
        href={readinessHref}
        cta="Start your readiness review"
      />

      <section className="section section--concrete" id="energy-enquiry" aria-labelledby="energy-enquiry-title">
        <div className="container grid">
          <div className="span-5">
            <p className="label">Enquiry</p>
            <h2 id="energy-enquiry-title">Tell us about your energy project</h2>
            <p className="muted">A named director will reply by the end of the next working day.</p>
          </div>
          <div className="span-7">
            <EnquiryForm types={["grid", "energy", "readiness-review"]} enquiryType="energy" sourcePage="/sectors/energy" />
          </div>
        </div>
      </section>
    </div>
  );
}
