import { contact, group, groupLegalEntity, leadership, office } from "@/shared/content/settings";
import type { Faq, Vacancy } from "@/shared/content/types";
import { closingInstant, getCompanies, siteUrl } from "./cms";

const address = {
  "@type": "PostalAddress",
  streetAddress: office.streetAddress,
  addressLocality: office.locality,
  postalCode: office.postalCode,
  addressCountry: office.country,
};

export function organizationSchema() {
  const url = siteUrl();
  return [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": `${url}/#organization`,
      name: group.name,
      legalName: groupLegalEntity.legalName,
      url,
      logo: `${url}/brand/nseya-group-logo.png`,
      identifier: { "@type": "PropertyValue", propertyID: "Companies House company number", value: groupLegalEntity.companyNumber },
      address,
      description: "Construction group in Birmingham: Nseya Consultancy, ETABLIX site services and Nseya Construction, for buildings, power and data centres.",
      slogan: group.promise,
      sameAs: [group.etablixUrl, ...group.profiles],
      areaServed: { "@type": "Country", name: "United Kingdom" },
      founder: { "@type": "Person", name: leadership.name, jobTitle: leadership.role, honorificSuffix: leadership.postNominals },
      subOrganization: getCompanies().map((c) => ({ "@type": "Organization", name: c.name, url: c.externalSite?.url ?? `${url}${c.path}` })),
      ...(contact.email ? { email: contact.email } : {}),
      ...(contact.phone ? { telephone: contact.phone } : {}),
      ...(contact.email || contact.phone
        ? { contactPoint: { "@type": "ContactPoint", contactType: "customer service", areaServed: "GB", availableLanguage: "en-GB", ...(contact.email ? { email: contact.email } : {}), ...(contact.phone ? { telephone: contact.phone } : {}) } }
        : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${url}/#website`,
      name: group.name,
      url,
      inLanguage: "en-GB",
      publisher: { "@id": `${url}/#organization` },
    },
    {
      "@context": "https://schema.org",
      "@type": "GeneralContractor",
      "@id": `${url}/#birmingham-office`,
      name: `${group.name}, Birmingham`,
      parentOrganization: { "@id": `${url}/#organization` },
      address,
      url,
      image: `${url}/brand/nseya-group-logo.png`,
      areaServed: [{ "@type": "AdministrativeArea", name: "West Midlands" }, { "@type": "Country", name: "United Kingdom" }],
      ...(contact.email ? { email: contact.email } : {}),
      ...(contact.phone ? { telephone: contact.phone } : {}),
    },
  ];
}

export function faqSchema(faqs: Faq[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

export function serviceSchema(name: string, description: string, providerName: string, path: string) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name,
    description,
    url: `${siteUrl()}${path}`,
    areaServed: { "@type": "Country", name: "United Kingdom" },
    provider: { "@type": "Organization", name: providerName, parentOrganization: { "@id": `${siteUrl()}/#organization` } },
  };
}

const employmentType: Record<Vacancy["contractType"], string> = {
  permanent: "FULL_TIME",
  "fixed-term": "TEMPORARY",
  apprenticeship: "FULL_TIME",
  "part-time": "PART_TIME",
};

/** JobPosting for Google Jobs (CR-06). */
export function jobPostingSchema(v: Vacancy, description: string) {
  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: v.title,
    description,
    datePosted: v.postedDate,
    validThrough: closingInstant(v.closingDate).toISOString(),
    employmentType: employmentType[v.contractType],
    hiringOrganization: { "@type": "Organization", name: v.employer, sameAs: siteUrl(), logo: `${siteUrl()}/brand/nseya-group-logo.png` },
    jobLocation: { "@type": "Place", address: { ...address, streetAddress: undefined, addressLocality: v.location } },
    baseSalary: {
      "@type": "MonetaryAmount",
      currency: "GBP",
      value: { "@type": "QuantitativeValue", minValue: v.salary.min, maxValue: v.salary.max, unitText: v.salary.period },
    },
    directApply: true,
    url: `${siteUrl()}/careers/vacancies/${v.slug}`,
  };
}
