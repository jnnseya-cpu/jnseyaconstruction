import { describe, expect, it } from "vitest";
import { spamContentReason } from "@/backend/forms/spam-content";

const form = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};

describe("spam content filter", () => {
  it("blocks the reported SEO pitch from a look-alike domain", () => {
    const f = form({
      name: "Sondra Hoover",
      email: "domains@search-nseyagroup.com",
      message: "Submit nseyagroup.com in Google's Search Index and have it be visible in online search results! Register here: indexsubmit.live",
    });
    expect(spamContentReason(f)).toBe("lookalike-domain");
  });

  it("blocks SEO pitches and throwaway links from any address", () => {
    expect(spamContentReason(form({ email: "x@gmail.com", message: "We offer SEO services and backlinks" }))).toBe("seo-pitch");
    expect(spamContentReason(form({ email: "x@gmail.com", message: "Register at indexsubmit.live today" }))).toBe("spam-link");
    expect(spamContentReason(form({ email: "x@gmail.com", message: "see https://a.com https://b.com www.c.com" }))).toBe("too-many-links");
  });

  it("lets real enquiries through, including our own addresses and one link", () => {
    expect(spamContentReason(form({ email: "justin.n@nseyagroup.com", message: "Test" }))).toBeNull();
    expect(
      spamContentReason(
        form({
          email: "pm@council.gov.uk",
          message: "We need a grid connection and substation civils for a 5 MW site. Drawings: https://example.org/plans. Can you index the costs against the BCIS rates?",
          organisation: "Example Council",
        }),
      ),
    ).toBeNull();
    expect(spamContentReason(form({ email: "info@etablix.com", message: "Site cabins for a data-centre campus" }))).toBeNull();
  });
});
