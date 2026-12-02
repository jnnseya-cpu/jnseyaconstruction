import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { sendTestEvent, staffSignOut } from "@/backend/actions/admin";
import { getStaff } from "@/backend/admin/auth";
import { BRANDS, isBrandCompany } from "@/backend/events/branding";
import { preview } from "@/backend/events/engine";
import { deliveryStats, notificationsFor, recentDeliveries } from "@/backend/events/feed";
import styles from "@/frontend/components/admin/admin.module.css";
import { PageHero } from "@/frontend/components/PageHero";
import { CATEGORIES, CHANNELS, EVENTS, LIVE_CHANNELS, type BrandCompany } from "@/shared/events/catalogue";

export const metadata: Metadata = { title: "Communication events", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const fmt = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" });

export default async function CommunicationsPage({ searchParams }: { searchParams: Promise<{ event?: string; company?: string; tested?: string }> }) {
  const staff = await getStaff();
  if (!staff) redirect("/admin/sign-in");
  const sp = await searchParams;
  const selected = EVENTS.some((e) => e.key === sp.event) ? sp.event! : EVENTS[0].key;
  const company: BrandCompany = isBrandCompany(sp.company) ? sp.company : "group";
  const [stats, deliveries, feed] = await Promise.all([deliveryStats(30), recentDeliveries(30), notificationsFor("staff", undefined, 8)]);
  const pv = preview(selected, company);
  const mandatory = EVENTS.filter((e) => e.mandatory).length;
  const tested = sp.tested && sp.tested !== "invalid" ? sp.tested.split(",").map((x) => x.split(":")) : null;

  return (
    <>
      <PageHero
        label="Staff"
        title="Communication events"
        lede={`One event engine: ${EVENTS.length} events fan out across email, in-app, SMS, WhatsApp and push. Signed in as ${staff.data.email}.`}
        crumbs={[{ name: "Communication events", href: "/admin/communications" }]}
      >
        <form action={staffSignOut} style={{ marginTop: 16 }}>
          <button type="submit" className="btn btn--ghost">Sign out on every device</button>
        </form>
      </PageHero>

      <section className="section section--tight" aria-labelledby="summary-title">
        <div className="container">
          <h2 id="summary-title" className="visually-hidden">Summary</h2>
          <ul className={styles.tiles}>
            <li className={styles.tile}><span className={styles.tileValue}>{EVENTS.length}</span><span className={styles.tileLabel}>Catalogue events</span><span className={styles.tileNote}>{CATEGORIES.length} categories</span></li>
            <li className={styles.tile}><span className={styles.tileValue}>{mandatory}</span><span className={styles.tileLabel}>Mandatory notices</span><span className={styles.tileNote}>ignore channel opt-outs</span></li>
            <li className={styles.tile}><span className={styles.tileValue}>{stats.sent}</span><span className={styles.tileLabel}>Messages delivered</span><span className={styles.tileNote}>of {stats.attempted} attempted, last 30 days{stats.failed ? ` · ${stats.failed} failed` : ""}</span></li>
            <li className={styles.tile}><span className={styles.tileValue}>{LIVE_CHANNELS.length}/{CHANNELS.length}</span><span className={styles.tileLabel}>Channels live</span><span className={styles.tileNote}>{LIVE_CHANNELS.join(" · ")} live; others in sandbox</span></li>
          </ul>
        </div>
      </section>

      <section className="section section--tight" aria-labelledby="coverage-title">
        <div className="container">
          <h2 id="coverage-title">Channel coverage</h2>
          <p className="muted">How many catalogue events fire on each channel by default, and how many were delivered in the last 30 days.</p>
          <ul className={styles.coverage}>
            {CHANNELS.map((c) => {
              const n = EVENTS.filter((e) => e.channels.includes(c)).length;
              const live = LIVE_CHANNELS.includes(c);
              return (
                <li key={c} className={styles.coverageRow}>
                  <span className={styles.coverageName}>{c}</span>
                  <span className={styles.bar} aria-hidden="true"><span className={live ? styles.barFill : styles.barFillSandbox} style={{ width: `${(n / EVENTS.length) * 100}%` }} /></span>
                  <span>{n} events · {live ? `${stats.perChannel[c] ?? 0} sent` : "sandbox"}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="section section--tight section--concrete" id="qa" aria-labelledby="qa-title">
        <div className="container">
          <h2 id="qa-title">Template QA</h2>
          <p className="muted">Preview exactly what a recipient receives, with the chosen company&apos;s logo, colour and legal details, or fire the event to yourself across its channels. SMS, WhatsApp and push are recorded in sandbox until a provider is connected.</p>
          <form method="get" action="/admin/communications#qa" className={styles.qaForm}>
            <div className="field">
              <label htmlFor="qa-event">Event</label>
              <select className="select" id="qa-event" name="event" defaultValue={selected}>
                {CATEGORIES.map((cat) => (
                  <optgroup key={cat} label={cat}>
                    {EVENTS.filter((e) => e.category === cat).map((e) => (
                      <option key={e.key} value={e.key}>{e.title} — {e.key}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="qa-company">Company branding</label>
              <select className="select" id="qa-company" name="company" defaultValue={company}>
                {(Object.keys(BRANDS) as BrandCompany[]).map((c) => (
                  <option key={c} value={c}>{BRANDS[c].name}</option>
                ))}
              </select>
            </div>
            <div><button type="submit" className="btn btn--ghost">Preview email</button></div>
          </form>
          <form action={sendTestEvent} style={{ marginTop: 12 }}>
            <input type="hidden" name="event" value={selected} />
            <input type="hidden" name="company" value={company} />
            <button type="submit" className="btn">Send test to me</button>
          </form>
          {tested && (
            <div className="notice" role="status" style={{ marginTop: 16 }}>
              <p><strong>Test fired:</strong> {tested.map(([ch, st]) => `${ch} ${st}`).join(" · ")}. Check your inbox and the deliveries below.</p>
            </div>
          )}
          {pv && (
            <div className="stack" style={{ marginTop: 24 }}>
              <p className="small"><strong>Subject:</strong> {pv.subject}</p>
              <iframe className={styles.preview} title={`Email preview: ${pv.def.title}`} srcDoc={pv.html} sandbox="" />
              <p className="small"><strong>In-app, SMS, WhatsApp and push text:</strong></p>
              <p className={styles.short}>{pv.short}</p>
            </div>
          )}
        </div>
      </section>

      <section className="section section--tight" aria-labelledby="feed-title">
        <div className="container">
          <h2 id="feed-title">Staff notifications</h2>
          {feed.length ? (
            <ul className="small" style={{ paddingLeft: 18 }}>
              {feed.map((n) => (
                <li key={n.id} style={{ marginBottom: 6 }}><strong>{n.data.title}</strong> <span className="muted">· {fmt(n.createdAt)}</span></li>
              ))}
            </ul>
          ) : (
            <p className="muted">No staff notifications yet.</p>
          )}
        </div>
      </section>

      <section className="section section--tight" aria-labelledby="deliveries-title">
        <div className="container">
          <h2 id="deliveries-title">Recent deliveries</h2>
          <p className="muted">Every event × channel × recipient with its status. Recipients are masked; deliveries are kept for 90 days.</p>
          {deliveries.length ? (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr><th scope="col">When</th><th scope="col">Event</th><th scope="col">Channel</th><th scope="col">To</th><th scope="col">Status</th><th scope="col">Via</th></tr>
                </thead>
                <tbody>
                  {deliveries.map((d) => (
                    <tr key={d.id}>
                      <td>{fmt(d.createdAt)}</td>
                      <td className={styles.mono}>{d.data.event}{d.data.test ? " (test)" : ""}</td>
                      <td>{d.data.channel}</td>
                      <td>{d.data.to}</td>
                      <td><span className={`${styles.status} ${styles[d.data.status]}`}>{d.data.status}</span>{d.data.reason ? <><br /><span className="muted">{d.data.reason}</span></> : null}</td>
                      <td>{d.data.provider}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="muted">Nothing sent yet.</p>
          )}
        </div>
      </section>

      <section className="section section--tight section--concrete" aria-labelledby="catalogue-title">
        <div className="container">
          <h2 id="catalogue-title">Event catalogue</h2>
          {CATEGORIES.map((cat) => {
            const list = EVENTS.filter((e) => e.category === cat);
            return (
              <div key={cat} className={styles.category}>
                <h3>{cat} <span className="muted small">· {list.length} events</span></h3>
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr><th scope="col">Event</th><th scope="col">Key</th><th scope="col">For</th><th scope="col">Severity</th><th scope="col">Channels</th></tr>
                    </thead>
                    <tbody>
                      {list.map((e) => (
                        <tr key={e.key}>
                          <td>{e.title}{e.mandatory ? <><br /><span className={`${styles.status} ${styles.mandatory}`}>mandatory</span></> : null}</td>
                          <td className={styles.mono}>{e.key}</td>
                          <td>{e.audience}</td>
                          <td>{e.severity}</td>
                          <td><span className={styles.chips}>{e.channels.map((c) => <span key={c} className="tag">{c}</span>)}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
