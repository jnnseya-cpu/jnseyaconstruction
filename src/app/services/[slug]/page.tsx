import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CtaBand } from "@/frontend/components/CtaBand";
import { JsonLd } from "@/frontend/components/JsonLd";
import { PageHero } from "@/frontend/components/PageHero";
import { EnquiryForm } from "@/frontend/components/forms/EnquiryForm";
import { getCompany, getSectors, getServicePage, getServices, servicePath } from "@/shared/cms";
import styles from "@/frontend/components/company/CompanyBlocks.module.css";
import { serviceSchema } from "@/shared/schema";

/* One page per Consultancy and Construction service (PG-07 to PG-18), from src/shared/content/service-pages.ts. ETABLIX services live on etablix.com. */

export const dynamicParams = false;

export function generateStaticParams() {
  return getServices().filter((s) => getServicePage(s.slug)).map((s) => ({ slug: s.slug }));
}

function load(slug: string) {
  const service = getServices().find((s) => s.slug === slug);
  const page = service && getServicePage(slug);
  if (!service || !page || service.company === "etablix") return null;
  return { service, page, company: getCompany(service.company) };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const found = load((await params).slug);
  if (!found) return {};
  const { service, company } = found;
  const title = `${service.name} | ${company.name}`;
  return {
    title: { absolute: title.length > 60 ? `${service.name} | Nseya` : title },
    description: service.summary.length > 158 ? `${service.summary.slice(0, 155).replace(/\s+\S*$/, "")}…` : service.summary,
    alternates: { canonical: servicePath(service) },
    openGraph: { title: service.name, description: service.summary, url: servicePath(service) },
  };
}

export default async function ServicePage({ params }: { params: Promise<{ slug: string }> }) {
  const found = load((await params).slug);
  if (!found) notFound();
  const { service, page, company } = found;
  const sectors = getSectors().filter((s) => service.sectors.includes(s.id));
  const related = page.related.map((slug) => getServices().find((s) => s.slug === slug)).filter((s) => s !== undefined);
  const path = servicePath(service);
  const crumbs = [
    { name: company.name, href: company.path },
    { name: service.name, href: path },
  ];

  return (
    <div data-company={company.id}>
      <PageHero crumbs={crumbs} label={`${company.name} · Service`} title={service.name} lede={service.summary}>
        <div className="btn-row" style={{ marginTop: 24 }}>
          <a className="btn" href="#enquiry">Ask about this service</a>
          <Link className="btn btn--ghost" href={company.path}>All {company.name} services</Link>
        </div>
      </PageHero>

      <section className="section" aria-labelledby="problem-title">
        <div className="container grid">
          <div className="span-5">
            <p className="label">The problem</p>
            <h2 id="problem-title">Why clients ask for this</h2>
            <p className="lede" style={{ color: "var(--ink)" }}>{page.problem}</p>
          </div>
          <div className="span-7">
            <h2>What we do</h2>
            <ol className="service-list">
              {page.whatWeDo.map((w, i) => (
                <li key={w}>
                  <span className="service-list__no" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                  <div><p style={{ margin: 0 }}>{w}</p></div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="section section--concrete" aria-labelledby="get-title">
        <div className="container grid">
          <div className="span-6">
            <p className="label">What you get</p>
            <h2 id="get-title">What you get</h2>
            <ul className={styles.ticks}>{page.deliverables.map((d) => <li key={d}>{d}</li>)}</ul>
          </div>
          <div className="span-6">
            <p className="label">Who does the work</p>
            <h2>Who does the work</h2>
            <p>{page.delivery}</p>
            <h2 style={{ marginTop: 32 }}>Sectors</h2>
            <p className={styles.tags}>
              {sectors.map((s) => (
                s.id === "energy-grid"
                  ? <Link key={s.id} className="tag" href="/sectors/energy">{s.name}</Link>
                  : <span key={s.id} className="tag">{s.name}</span>
              ))}
            </p>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="section section--tight" aria-labelledby="related-title">
          <div className="container">
            <h2 id="related-title">Related services</h2>
            <ul className="cards" style={{ listStyle: "none", padding: 0 }}>
              {related.map((r) => {
                const c = getCompany(r.company);
                return (
                  <li key={r.slug} data-company={r.company} style={{ margin: 0, display: "flex" }}>
                    <div className="card card--company" style={{ minHeight: 0, width: "100%" }}>
                      <span className="card__code">{c.name.toUpperCase()}</span>
                      <h3 style={{ fontSize: "1.25rem" }}>
                        <Link href={servicePath(r)} className="stretched" style={{ color: "inherit", textDecoration: "none" }}>{r.name}</Link>
                      </h3>
                      <p>{r.summary}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}

      <section className="section section--concrete" aria-labelledby="enquiry-title" id="enquiry">
        <div className="container grid">
          <div className="span-5">
            <p className="label">Enquiry</p>
            <h2 id="enquiry-title">Ask about {service.name.charAt(0).toLowerCase() + service.name.slice(1)}</h2>
            <p className="muted">Tell us about the project. We reply within one working day.</p>
          </div>
          <div className="span-7">
            <EnquiryForm company={company.id} sourcePage={path} />
          </div>
        </div>
      </section>

      <CtaBand title="Need more than one service?" text="Send one enquiry and we will bring in the right people from across the group." href="/contact" cta="Start your enquiry" />
      <JsonLd data={serviceSchema(service.name, service.summary, company.name, path)} />
    </div>
  );
}
