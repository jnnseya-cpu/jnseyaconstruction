import type { Metadata } from "next";
import { consumeStaffLogin } from "@/backend/actions/admin";
import { PageHero } from "@/frontend/components/PageHero";

export const metadata: Metadata = { title: "Staff sign-in", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** The emailed link lands here; signing in needs a button press (link scanners do not submit forms). */
export default async function StaffVerify({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const valid = !!token && /^[A-Za-z0-9_-]{20,100}$/.test(token);
  return (
    <>
      <PageHero label="Staff" title={valid ? "Sign in to the staff area" : "This link is not valid"} crumbs={[{ name: "Staff sign-in", href: "/admin/sign-in" }]} />
      <section className="section section--tight">
        <div className="container" style={{ maxWidth: 560 }}>
          {valid ? (
            <form action={consumeStaffLogin}>
              <input type="hidden" name="token" value={token} />
              <button type="submit" className="btn">Sign in</button>
            </form>
          ) : (
            <p><a href="/admin/sign-in">Ask for a new sign-in link</a></p>
          )}
        </div>
      </section>
    </>
  );
}
