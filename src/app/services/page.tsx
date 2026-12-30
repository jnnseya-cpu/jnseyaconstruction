import type { Metadata } from "next";
import { CtaBand } from "@/frontend/components/CtaBand";
import { ExternalLink } from "@/frontend/components/company/CompanyBlocks";
import { ServicesFilter } from "@/frontend/components/modules/ServicesFilter";
import { ServicesMatrix } from "@/frontend/components/modules/ServicesMatrix";
import { PageHero } from "@/frontend/components/PageHero";
import { getCompanies, getSectors, getServices, servicePath } from "@/shared/cms";

export const metadata: Metadata = {
  title: "All services across the group",
  description: "Every service from Nseya Consultancy, ETABLIX and Nseya Construction, filterable by company and sector, with a services-by-sector matrix.",
  alternates: { canonical: "/services" },
};

export default function ServicesPage() {
  const services = getServices();
  const companies = getCompanies();
  const sectors = getSectors();
  const hrefs = Object.fromEntries(services.map((s) => [s.slug, servicePath(s)]));
  return (
    <>
      <PageHero
        crumbs={[{ name: "Services", href: "/services" }]}
        label="Services index"
        title="Every service across the three companies"
        lede={`${services.length} services from Nseya Consultancy, ETABLIX and Nseya Construction. Filter by company or sector, or use the matrix to see which services we offer in each sector.`}
      />
      <section className="section" aria-labelledby="list-title">
        <div className="container">
          <h2 id="list-title" className="visually-hidden">Services</h2>
          <ServicesFilter services={services} companies={companies} sectors={sectors} hrefs={hrefs} />
        </div>
      </section>
      <section className="section section--concrete" aria-labelledby="matrix-title">
        <div className="container">
          <p className="label">Services and sectors</p>
          <h2 id="matrix-title">Which services we offer in each sector</h2>
          <p className="muted">Select a marked cell to open that service.</p>
          <ServicesMatrix services={services} companies={companies} sectors={sectors} hrefs={hrefs} />
          <p className="small muted" style={{ marginTop: 16 }}>ETABLIX services are described in full on ETABLIX&apos;s own website. <ExternalLink href="https://etablix.com">Visit etablix.com</ExternalLink></p>
        </div>
      </section>
      <CtaBand title="Not sure which company you need?" text="Send one enquiry and we will pass it to the right team within one working day." href="/contact" cta="Start your enquiry" />
    </>
  );
}
