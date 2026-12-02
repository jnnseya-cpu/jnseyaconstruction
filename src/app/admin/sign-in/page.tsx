import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requestStaffLink } from "@/backend/actions/admin";
import { getStaff } from "@/backend/admin/auth";
import { PageHero } from "@/frontend/components/PageHero";
import { Honeypot, Turnstile } from "@/frontend/components/forms/Fields";

export const metadata: Metadata = { title: "Staff sign-in", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function StaffSignIn({ searchParams }: { searchParams: Promise<{ sent?: string; expired?: string }> }) {
  if (await getStaff()) redirect("/admin/communications");
  const { sent, expired } = await searchParams;
  return (
    <>
      <PageHero label="Staff" title="Staff sign-in" lede="No passwords. Enter your work email address and we send you a link that signs you in once." crumbs={[{ name: "Staff sign-in", href: "/admin/sign-in" }]} />
      <section className="section section--tight">
        <div className="container" style={{ maxWidth: 560 }}>
          {sent && (
            <div className="notice" role="status" style={{ marginBottom: 24 }}>
              <p>If that address is on the staff list, a sign-in link is on its way. It works once and expires in 15 minutes.</p>
            </div>
          )}
          {expired && (
            <div className="notice notice--draft" role="alert" style={{ marginBottom: 24 }}>
              <p>That link has expired or has already been used. Ask for a new one below.</p>
            </div>
          )}
          <form action={requestStaffLink} className="form">
            <Honeypot />
            <div className="field">
              <label htmlFor="staff-email">Work email address</label>
              <input className="input" id="staff-email" name="email" type="email" autoComplete="email" inputMode="email" required />
            </div>
            <Turnstile />
            <div style={{ marginTop: 16 }}>
              <button type="submit" className="btn">Email me a sign-in link</button>
            </div>
          </form>
        </div>
      </section>
    </>
  );
}
