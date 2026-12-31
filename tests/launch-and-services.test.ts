import { describe, expect, it } from "vitest";
import { getServicePage, getServices, servicePath } from "@/shared/cms";
import { servicePages } from "@/shared/content/service-pages";
import { caseStudyNote, isTrading, tradingStatus } from "@/shared/launch";

const BANNED = /cutting-edge|seamless|unlock|empower|elevate|world-class|\bsolutions\b/i;

describe("launch switch", () => {
  it("says 'from 4 January' until midnight UK time on launch day", () => {
    expect(isTrading(new Date("2027-01-03T23:59:59Z"))).toBe(false);
    expect(tradingStatus(new Date("2026-12-30T12:00:00Z"))).toBe("Trading from 4 January 2027");
    expect(caseStudyNote("X", new Date("2027-01-03T12:00:00Z"))).toMatch(/starts trading on 4 January 2027/);
  });
  it("says 'since January 2027' from launch day", () => {
    expect(isTrading(new Date("2027-01-04T00:00:00Z"))).toBe(true);
    expect(tradingStatus(new Date("2027-03-01T09:00:00Z"))).toBe("Trading since January 2027");
    expect(caseStudyNote("X", new Date("2027-01-04T08:00:00Z"))).toMatch(/started trading in January 2027/);
  });
});

describe("service pages", () => {
  it("every Consultancy and Construction service has its own page, ETABLIX none", () => {
    for (const s of getServices()) {
      if (s.company === "etablix") {
        expect(getServicePage(s.slug)).toBeUndefined();
        expect(servicePath(s)).toBe(`/etablix#${s.slug}`);
      } else {
        expect(getServicePage(s.slug), s.slug).toBeDefined();
        expect(servicePath(s)).toBe(`/services/${s.slug}`);
      }
    }
  });
  it("has no page content for unknown services, and related links resolve", () => {
    const slugs = new Set(getServices().map((s) => s.slug));
    for (const [slug, p] of Object.entries(servicePages)) {
      expect(slugs.has(slug), slug).toBe(true);
      for (const r of p.related) expect(slugs.has(r) && r !== slug, `${slug} -> ${r}`).toBe(true);
    }
    expect(getServicePage("constructor")).toBeUndefined();
  });
  it("keeps to the copy rules: no banned words, no prices", () => {
    const text = JSON.stringify(servicePages);
    expect(text).not.toMatch(BANNED);
    expect(text).not.toMatch(/£\s?\d/);
  });
});

describe("founder authorisations", () => {
  it("show to the end of December 2029, then drop out with the lines that depend on them", async () => {
    const { founderHolds } = await import("@/shared/content/settings");
    expect(founderHolds("ng-competent-person", new Date("2029-12-31T12:00:00Z"))).toBe(true);
    expect(founderHolds("shea-power", new Date("2030-01-01T00:00:01Z"))).toBe(false);
  });
});
