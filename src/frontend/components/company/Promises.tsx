import Link from "next/link";
import styles from "@/frontend/components/home/home.module.css";
import { commitments, lean, reasons, zeroHarm } from "@/shared/content/commitments";

/** Four reasons to choose us (spec 7b: every company page, in this order). */
export function Reasons({ title = "Why clients choose us" }: { title?: string }) {
  return (
    <section className="section section--concrete drawing-grid--light" aria-labelledby="why-title">
      <div className="container">
        <p className="label">Why clients choose us</p>
        <h2 id="why-title">{title}</h2>
        <div className={styles.reasons}>
          {reasons.map((r) => (
            <div key={r.title} data-reveal>
              <h3>{r.title}</h3>
              <p>{r.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** The six published commitments (spec 7b: every company page), then "Lean is the way" and the Zero Harm policy. */
export function Commitments() {
  return (
    <section className="section section--dark drawing-grid" aria-labelledby="promises-title">
      <div className="container">
        <p className="label">Our promises to you</p>
        <h2 id="promises-title">Our promises to you</h2>
        <ul className={styles.promises}>
          {commitments.map(([a, b, c]) => (
            <li key={b} data-reveal>{a}<strong>{b}</strong>{c}</li>
          ))}
        </ul>
        <p className={styles.zeroHarm} data-reveal>
          <strong>{lean.title}</strong> {lean.lines.join(" ")}
        </p>
        <p className={styles.zeroHarm} data-reveal>
          <strong>{zeroHarm.title}</strong> {zeroHarm.text} <Link href="/about/zero-harm">Our four rules</Link>
        </p>
      </div>
    </section>
  );
}
