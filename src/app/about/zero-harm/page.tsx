import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/frontend/components/PageHero";

/*
 * Zero Harm (spec 5g, 12 Dec 2026). Copy: copy deck "Zero Harm", word for word.
 * Kept off this page on purpose: statistics of any kind, injury records or
 * accident-free claims, pay or stand-down arrangements, Mental Health First
 * Aider coverage and the head-check procedure (internal procedures and BD plan).
 */

export const metadata: Metadata = {
  title: { absolute: "Zero Harm | Nseya Group Construction" },
  description: "Everyone home safe and well, every day. Four rules, a head check every shift, and support, never blame.",
  alternates: { canonical: "/about/zero-harm" },
};

const rules = [
  { title: "Fit in body and mind.", text: "Nobody starts a task they are not fit to do safely today." },
  { title: "No briefing, no start.", text: "Every task starts with a briefing, and every briefing starts with a head check." },
  { title: "See it, say it, log it.", text: "Anyone can report anything unsafe, at any time, without blame." },
  { title: "Something changes, we stop.", text: "New task, new conditions, new team, or someone not feeling right: we stop and re-brief." },
];

export default function ZeroHarmPage() {
  return (
    <div data-company="group">
      <PageHero
        crumbs={[{ name: "About", href: "/about" }, { name: "Zero Harm", href: "/about/zero-harm" }]}
        label="Zero Harm"
        title="Everyone home safe and well. Every day."
        lede={<><strong>N — No harm, ever</strong> is the first of our <Link href="/about#values">five values</Link>, for a reason.</>}
      >
        <p className="lede">A safe site is not luck. It is planned, briefed and checked every shift, by every person on it, whoever they work for.</p>
      </PageHero>

      <section className="section" aria-labelledby="rules-title">
        <div className="container">
          <h2 id="rules-title">Four rules, no exceptions</h2>
          <ol className="cards cards--2" style={{ listStyle: "none", padding: 0, marginTop: 24 }}>
            {rules.map((r, i) => (
              <li key={r.title} className="card" data-reveal>
                <p className="mono small" style={{ color: "var(--accent-text)", margin: "0 0 8px" }}>{String(i + 1).padStart(2, "0")}</p>
                <h3 style={{ fontSize: "1.25rem" }}>{r.title}</h3>
                <p style={{ margin: 0 }}>{r.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section section--concrete" aria-labelledby="feel-title">
        <div className="container" style={{ maxWidth: 820 }}>
          <h2 id="feel-title">How you feel is a safety issue</h2>
          <p className="lede">
            Tiredness, rushing, worry and frustration pull eyes and minds off the job. So every briefing starts with a simple check on how people are, and anyone who
            is not right to work safely that day gets support, not blame.
          </p>
        </div>
      </section>

      <section className="section" aria-labelledby="support-title">
        <div className="container grid">
          <div className="span-6">
            <h2 id="support-title">Support, any time</h2>
            <p>
              Need to talk? The Lighthouse Construction Industry Charity&apos;s 24/7 helpline is free and confidential:{" "}
              <a href="tel:03456051956">0345 605 1956</a>, or text HARDHAT to <a href="sms:85258?body=HARDHAT">85258</a>.
            </p>
          </div>
          <div className="span-6">
            <h2>For our subcontractors</h2>
            <p>The same four rules apply to everyone on our sites, whoever they work for.</p>
            <div className="btn-row">
              <Link className="btn" href="/suppliers/code-and-policies#health-and-safety">Read our health and safety policy</Link>
              <Link className="btn btn--ghost" href="/suppliers">Work with us</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
