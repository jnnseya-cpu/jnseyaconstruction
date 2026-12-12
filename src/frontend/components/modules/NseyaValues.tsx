import Link from "next/link";
import { nseyaValues } from "@/shared/content/values";
import styles from "./NseyaValues.module.css";

/** The five NSEYA values as cards with the large letter (spec 5h). Real text, drawn in code; stacks on phones. */
export function NseyaValueCards({ voice = "about", headingLevel = 3 }: { voice?: "about" | "team"; headingLevel?: 3 | 4 }) {
  const H = headingLevel === 4 ? "h4" : "h3";
  return (
    <ul className={styles.cards} aria-label="Our values spell our name: NSEYA">
      {nseyaValues.map((v) => (
        <li key={v.letter} className={styles.card} data-reveal>
          <span className={styles.letter} aria-hidden="true">{v.letter}</span>
          <div>
            <H>{v.name}</H>
            <p>{voice === "team" ? v.team : v.about}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Slim NSEYA strip above the footer on the home page (spec 5h, copy deck "Values strip"). */
export function NseyaValuesStrip() {
  return (
    <section className={styles.strip} aria-label="Our values">
      <div className={`container ${styles.stripInner}`}>
        <ul className={styles.stripList}>
          {nseyaValues.map((v) => (
            <li key={v.letter}><b aria-hidden="true">{v.letter}</b>{v.name}</li>
          ))}
        </ul>
        <Link className="link-arrow" href="/about#values">Our values</Link>
      </div>
    </section>
  );
}
