/**
 * Launch day (Phase 1 go-live, 4 January 2027). Wording that depends on whether
 * the group has started trading reads from here, so the site changes by itself
 * on the day and never says "trading" before it is true (honesty rules).
 *
 * Pages are regenerated at least daily (revalidate in src/app/layout.tsx) and the
 * daily job refreshes every page (src/app/api/cron/daily), so the switch shows on
 * the morning of 4 January without a deploy.
 */
export const LAUNCH_DATE = "2027-01-04";
/** UK midnight; in January the UK is on GMT, so this is also UTC midnight. */
const LAUNCH_AT = Date.UTC(2027, 0, 4);

export const isTrading = (now: Date = new Date()) => now.getTime() >= LAUNCH_AT;

/** Short status for hero lines and meta descriptions. */
export const tradingStatus = (now?: Date) => (isTrading(now) ? "Trading since January 2027" : "Trading from 4 January 2027");

/** One sentence for the About page's experience note. */
export const caseStudyNote = (name: string, now?: Date) =>
  isTrading(now)
    ? `${name} started trading in January 2027 and publishes its own case studies as each job completes.`
    : `${name} starts trading on 4 January 2027 and will publish its own case studies as each job completes.`;
