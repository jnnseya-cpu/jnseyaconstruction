import Link from "next/link";
import { capabilities, capabilitiesIntro } from "@/shared/content/capabilities";
import styles from "./SpecialistCapabilities.module.css";

/** Specialist capabilities (spec 5f): what our team leads, and what accredited specialists deliver under our control. */
export function SpecialistCapabilities({ id = "capabilities", enquiryHref = "/contact?company=construction#enquiry" }: { id?: string; enquiryHref?: string }) {
  const groups = [
    { key: "leads" as const, title: "Our team leads the work" },
    { key: "specialists" as const, title: "Specialists deliver, our team controls" },
  ];
  return (
    <section className="section" id={id} aria-labelledby={`${id}-title`}>
      <div className="container">
        <p className="label">Specialist capabilities</p>
        <h2 id={`${id}-title`}>Deep capability. Lean by design.</h2>
        <p className="lede" style={{ maxWidth: "64ch" }}>{capabilitiesIntro}</p>
        <div className={styles.groups}>
          {groups.map((g) => (
            <div key={g.key} className={`${styles.group} ${g.key === "leads" ? styles.groupLead : ""}`}>
              <h3>{g.title}</h3>
              <ul className={styles.list}>
                {capabilities
                  .filter((c) => c.group === g.key)
                  .map((c) => (
                    <li key={c.id} id={`${id}-${c.id}`} className={styles.panel}>
                      <h4>{c.name}</h4>
                      <p>{c.text}</p>
                      <span className={styles.who}>Who delivers it: {c.delivery}</span>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
        <p className={styles.note}>Lean by design: we own the method, the programme and the control, not the plant or the overhead.</p>
        <p style={{ marginTop: 16 }}>
          <Link className="btn" href={enquiryHref}>Talk to us about your package</Link>
        </p>
      </div>
    </section>
  );
}
