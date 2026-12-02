import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/frontend/components/PageHero";
import { LoginForm, RenewalForm } from "@/frontend/components/suppliers/AccountForms";
import { signOut, updateMessagePrefs } from "@/backend/actions/supplier";
import { channelsOff } from "@/backend/events/engine";
import { notificationsFor } from "@/backend/events/feed";
import { formatDate } from "@/shared/format";
import { docTypeLabels, statusLabels } from "@/shared/suppliers/catalogue";
import { activeDocs, missingDocs } from "@/shared/suppliers/checks";
import { getSignedInSupplier } from "@/backend/suppliers/data";
import { daysUntil } from "@/shared/suppliers/rules";
import { allTicketStatuses, computeOrderGates, gatedWorkFor, ticketDocTypes } from "@/shared/suppliers/tickets";

export const metadata: Metadata = {
  title: "Supplier account",
  description: "Sign in with a one-time email link to see your supplier status and update insurance and certificates.",
  alternates: { canonical: "/suppliers/account" },
};

export const dynamic = "force-dynamic";

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ prefs?: string }> }) {
  const rec = await getSignedInSupplier();
  const crumbs = [{ name: "Suppliers", href: "/suppliers" }, { name: "Supplier account", href: "/suppliers/account" }];

  if (!rec) {
    return (
      <>
        <PageHero label="Supplier account" title="Sign in" lede="No passwords. Enter your email address and we send you a link that signs you in once." crumbs={crumbs} />
        <section className="section section--tight">
          <div className="container grid">
            <div className="span-7"><LoginForm /></div>
            <aside className="span-4 start-8" aria-label="Not registered">
              <div className="notice">
                <p><strong>Not registered yet?</strong></p>
                <p><Link href="/suppliers/apply">Apply to join our supply chain</Link>.</p>
              </div>
            </aside>
          </div>
        </section>
      </>
    );
  }

  const r = rec.data;

  const [messages, off, sp] = await Promise.all([notificationsFor("supplier", rec.id, 8), channelsOff(r.email), searchParams]);

  const prefsSaved = sp.prefs === "saved";
  const docs = activeDocs(r.documents).sort((a, b) => (a.expiry ?? "9999").localeCompare(b.expiry ?? "9999"));
  const missing = missingDocs(r);
  const attention = docs.filter((d) => d.expiry && daysUntil(d.expiry) <= 30);
  const options = Object.entries(docTypeLabels).map(([value, label]) => ({ value, label }));
  // Recomputed on view so a ticket that expired since the daily job already shows as blocked.
  const gates = computeOrderGates(r);
  const blocked = gates.filter((g) => !g.eligible);
  const gatedTypes = new Set(gatedWorkFor(r.work).flatMap((g) => g.needs));
  const ticketRows = allTicketStatuses(r).filter((t) => gatedTypes.has(t.ticket.id) || t.state !== "missing");
  const firstBlockedDoc = blocked[0]?.blockedBy[0]?.docType;

  return (
    <>
      <PageHero label="Supplier account" title={r.company.legalName} lede={`Reference ${rec.ref} · ${r.email}`} crumbs={crumbs}>
        <form action={signOut} style={{ marginTop: 24 }}>
          <button type="submit" className="btn btn--ghost">Sign out</button>
        </form>
      </PageHero>

      <section className="section section--tight">
        <div className="container grid">
          <div className="span-7 stack" style={{ ["--stack" as string]: "40px" }}>
            <div>
              <h2>Status</h2>
              <dl className="dl">
                <dt>Application</dt><dd><strong>{statusLabels[r.status] ?? r.status}</strong></dd>
                <dt>New awards</dt><dd>{r.suspended ? <strong style={{ color: "var(--error)" }}>Suspended until expired documents are replaced</strong> : "Eligible"}</dd>
                {gates.length > 0 && (
                  <><dt>Ticket work</dt><dd>{blocked.length ? <strong style={{ color: "var(--error)" }}>{blocked.length} type{blocked.length === 1 ? "" : "s"} of work blocked: see below</strong> : "Eligible for all the ticket work you do"}</dd></>
                )}
                <dt>Submitted</dt><dd>{formatDate(r.submittedAt.slice(0, 10))}</dd>
              </dl>
            </div>

            {(missing.length > 0 || attention.length > 0) && (
              <div className="notice notice--draft" role="status">
                <h2 style={{ fontSize: "1.25rem" }}>What needs your attention</h2>
                <ul style={{ marginBottom: 0 }}>
                  {missing.map((m) => <li key={m.type}>Missing: {m.label}</li>)}
                  {attention.map((d) => {
                    const days = daysUntil(d.expiry!);
                    return <li key={d.id}>{d.label}: {days < 0 ? `expired on ${formatDate(d.expiry!)}` : `expires in ${days} day${days === 1 ? "" : "s"} (${formatDate(d.expiry!)})`}</li>;
                  })}
                </ul>
              </div>
            )}

            {(gates.length > 0 || ticketRows.length > 0) && (
              <div id="tickets">
                <h2>Orders and tickets</h2>
                <p className="muted">No live ticket, no order. A missing or expired ticket does not affect your registration, but we cannot send you orders for the work that needs it.</p>
                {gates.length > 0 && (
                  <ul className="stack" style={{ ["--stack" as string]: "12px", listStyle: "none", paddingLeft: 0 }}>
                    {gates.map((g) => (
                      <li key={g.work} className={g.eligible ? "notice" : "notice notice--draft"}>
                        <p style={{ margin: 0 }}>
                          <strong>{g.label}</strong>{" "}
                          {g.eligible ? <span className="tag">Can receive orders</span> : <span className="tag tag--warn">Blocked from new orders</span>}
                        </p>
                        {!g.eligible && (
                          <ul style={{ marginBottom: 0 }}>
                            {g.blockedBy.map((b) => (
                              <li key={b.ticket}>
                                {b.label}: {b.detail.toLowerCase()}. <a href="#replace">Upload {b.toUnblock}</a>.
                              </li>
                            ))}
                          </ul>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
                {ticketRows.length > 0 && (
                  <div className="table-wrap">
                    <table className="table">
                      <thead><tr><th scope="col">Ticket</th><th scope="col">Number</th><th scope="col">Status</th></tr></thead>
                      <tbody>
                        {ticketRows.map((t) => (
                          <tr key={t.ticket.id}>
                            <th scope="row">{t.ticket.label}</th>
                            <td className="mono">{t.number ?? "Not given"}</td>
                            <td>
                              {t.state === "valid" || t.state === "expiring" ? t.detail : <span className="tag tag--warn">{t.detail}</span>}
                              {t.ticket.id === "waste-carrier" && r.accreditations.tickets?.["waste-carrier"]?.register && (
                                <span className="small muted" style={{ display: "block" }}>Register check: {r.accreditations.tickets["waste-carrier"].register.detail}</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            <div>
              <h2>Your documents</h2>
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th scope="col">Document</th><th scope="col">File</th><th scope="col">Expires</th></tr></thead>
                  <tbody>
                    {docs.map((d) => {
                      const days = d.expiry ? daysUntil(d.expiry) : null;
                      return (
                        <tr key={d.id}>
                          <th scope="row">{d.label}</th>
                          <td>{d.file.name}</td>
                          <td className="mono">
                            {d.expiry ? formatDate(d.expiry) : "No expiry"}
                            {days !== null && days < 0 && <span className="tag tag--warn" style={{ marginLeft: 8 }}>Expired</span>}
                            {days !== null && days >= 0 && days <= 30 && <span className="tag tag--warn" style={{ marginLeft: 8 }}>Due soon</span>}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div id="replace">
              <h2>Replace a document</h2>
              <p className="muted">Upload a renewed insurance certificate, accreditation or ticket. It replaces the old one straight away.</p>
              <RenewalForm options={options} ticketTypes={ticketDocTypes} defaultType={attention[0]?.type ?? missing[0]?.type ?? firstBlockedDoc} />
            </div>
          </div>

          <aside className="span-4 start-8 stack" aria-label="Your details">
            <div className="notice" id="messages">
              <h2 style={{ fontSize: "1.125rem" }}>Messages</h2>
              {messages.length ? (
                <ul className="small" style={{ paddingLeft: 18, margin: 0 }}>
                  {messages.map((m) => (
                    <li key={m.id} style={{ marginBottom: 8 }}>
                      <strong>{m.data.title}</strong>
                      <br />
                      {m.data.body}
                      <br />
                      <span className="muted">{formatDate(m.createdAt.slice(0, 10))}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="small" style={{ margin: 0 }}>No messages yet.</p>
              )}
            </div>
            <div className="notice">
              <h2 style={{ fontSize: "1.125rem" }}>How we contact you</h2>
              {prefsSaved && <p className="small" role="status" style={{ marginTop: 0 }}><strong>Saved.</strong></p>}
              <form action={updateMessagePrefs} className="small">
                <p style={{ margin: "0 0 8px" }}>Email and messages here always reach you. Choose the extras for reminders:</p>
                <label className="choice" style={{ display: "flex", gap: 8, marginBottom: 6 }}>
                  <input type="checkbox" name="sms" defaultChecked={!off.includes("sms")} /> Text messages to {r.company.phone || "your mobile"}
                </label>
                <label className="choice" style={{ display: "flex", gap: 8, marginBottom: 10 }}>
                  <input type="checkbox" name="whatsapp" defaultChecked={!off.includes("whatsapp")} /> WhatsApp messages
                </label>
                <button type="submit" className="btn btn--ghost">Save</button>
                <p className="muted" style={{ margin: "10px 0 0" }}>Notices about suspension, blocked orders and sign-in always go out. Text and WhatsApp start once we switch them on.</p>
              </form>
            </div>
            <div className="notice">
              <h2 style={{ fontSize: "1.125rem" }}>Your details</h2>
              <p className="small" style={{ margin: 0 }}>
                {r.company.contactName}<br />{r.company.phone}<br />{r.company.registeredAddress}{r.company.companyNumber ? <><br />Company number {r.company.companyNumber}</> : null}
              </p>
              <p className="small" style={{ marginTop: 12, marginBottom: 0 }}>To change these, reply to any email from us with your reference number.</p>
            </div>
            <div className="notice">
              <h2 style={{ fontSize: "1.125rem" }}>Bank details</h2>
              <p className="small" style={{ margin: 0 }}>We ask for bank details only after approval, here in your account, and confirm them by a phone call to a number we already hold. We never ask for or change bank details by email.</p>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
