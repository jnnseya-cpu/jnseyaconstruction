import styles from "./HeroDrawing.module.css";

/**
 * DWG NGC-010. Engineering-style cross-section drawn in code: a substation
 * compound on its foundation slab on the left, a cable-route trench in
 * section (ducts, bedding, marker tape, reinstatement) on the right, joined
 * by the cable route. Illustrative only; it does not show a Nseya project.
 */
export function EnergyDrawing() {
  return (
    <figure className={`${styles.figure} draw-in`}>
      <svg viewBox="0 0 640 400" role="img" aria-labelledby="dwg10-title dwg10-desc" className={`${styles.svg} draw`}>
        <title id="dwg10-title">Illustrative cross-section: substation and cable route</title>
        <desc id="dwg10-desc">
          A line drawing of a substation with a transformer, busbar gantry and control building on a foundation slab, connected by a buried
          cable route to a trench cross-section showing three ducts in bedding sand, marker tape and reinstated ground.
        </desc>

        {/* Ground line and levels */}
        <g className={styles.thin}>
          <line data-draw x1="10" y1="260" x2="630" y2="260" />
          <line data-draw x1="30" y1="350" x2="330" y2="350" />
          <line x1="30" y1="344" x2="30" y2="356" />
          <line x1="330" y1="344" x2="330" y2="356" />
          <line data-draw x1="380" y1="350" x2="560" y2="350" />
          <line x1="380" y1="344" x2="380" y2="356" />
          <line x1="560" y1="344" x2="560" y2="356" />
        </g>
        <g className={styles.note}>
          <text x="180" y="368" textAnchor="middle">A · SUBSTATION · SECTION</text>
          <text x="470" y="368" textAnchor="middle">B · CABLE TRENCH · SECTION</text>
          <text x="20" y="254">±0.00</text>
        </g>

        {/* A: foundation slab and plinth below ground */}
        <g className={styles.line} style={{ ["--delay" as string]: "0.1s" }}>
          <rect data-draw x="40" y="260" width="280" height="22" />
          <rect data-draw x="120" y="246" width="110" height="14" />
          {/* transformer */}
          <rect data-draw x="132" y="186" width="86" height="60" />
          <line data-draw x1="132" y1="206" x2="218" y2="206" className={styles.thin} />
          <line data-draw x1="132" y1="226" x2="218" y2="226" className={styles.thin} />
          {/* bushings */}
          <path data-draw d="M150 186 V164 M175 186 V160 M200 186 V164" />
          <circle data-draw cx="150" cy="160" r="4" />
          <circle data-draw cx="175" cy="156" r="4" />
          <circle data-draw cx="200" cy="160" r="4" />
          {/* gantry */}
          <path data-draw d="M70 260 V120 M100 260 V120 M60 120 H250 M250 120 V260 M280 260 V120 M240 120 H290" />
          <path data-draw d="M70 150 L100 180 M100 150 L70 180 M250 150 L280 180 M280 150 L250 180" className={styles.thin} />
          {/* control building */}
          <rect data-draw x="270" y="206" width="44" height="40" />
          <rect data-draw x="282" y="222" width="12" height="24" className={styles.thin} />
          {/* fence */}
          <path data-draw d="M40 260 V228 M320 260 V228 M40 232 H60 M300 232 H320" className={styles.thin} />
        </g>

        {/* Cable route from the substation to the trench */}
        <g className={styles.accent}>
          <path data-draw d="M175 282 V300 H400" strokeDasharray="6 5" />
        </g>

        {/* B: trench cross-section */}
        <g className={styles.line} style={{ ["--delay" as string]: "0.3s" }}>
          <polyline data-draw points="400,260 410,330 530,330 540,260" />
          <line data-draw x1="406" y1="296" x2="534" y2="296" className={styles.thin} />
          <line data-draw x1="404" y1="278" x2="536" y2="278" strokeDasharray="4 3" className={styles.thin} />
        </g>
        <g className={styles.accent}>
          <circle data-draw cx="443" cy="314" r="9" />
          <circle data-draw cx="470" cy="314" r="9" />
          <circle data-draw cx="497" cy="314" r="9" />
        </g>
        <g className={styles.note}>
          <text className={styles.side} x="556" y="282">MARKER TAPE</text>
          <text className={styles.side} x="556" y="300">BACKFILL</text>
          <text className={styles.side} x="556" y="318">DUCTS IN SAND</text>
          <text className={styles.side} x="556" y="250">REINSTATEMENT</text>
          <text x="70" y="112" textAnchor="middle">①</text>
          <text x="280" y="112" textAnchor="middle">②</text>
        </g>
        <g className={styles.thin}>
          <path data-draw d="M538 280 H552 M534 298 H552 M507 316 H552 M540 254 H552" />
        </g>
      </svg>
      <figcaption className={styles.titleBlock}>
        <span>DWG NGC-010</span>
        <span>Energy · Section</span>
        <span>Illustrative · NTS</span>
      </figcaption>
    </figure>
  );
}
