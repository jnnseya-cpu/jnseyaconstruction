import type { Metadata } from "next";
import Link from "next/link";
import { confirmFromForm } from "@/backend/actions/newsletter";

export const metadata: Metadata = { title: "Confirm subscription", robots: { index: false } };

/**
 * Opening the emailed link shows a button; the subscription is confirmed only
 * when a person presses it (email link scanners open links but do not submit forms).
 */
export default async function Confirm({ searchParams }: { searchParams: Promise<{ token?: string; done?: string; expired?: string }> }) {
  const { token, done, expired } = await searchParams;
  const valid = !!token && /^[A-Za-z0-9_-]{20,100}$/.test(token);
  return (
    <section className="section">
      <div className="container">
        {done ? (
          <>
            <h1>You are subscribed</h1>
            <p>Thank you. You can unsubscribe from any email we send.</p>
          </>
        ) : expired || !valid ? (
          <>
            <h1>This link has expired</h1>
            <p>Sign up again from the bottom of any page.</p>
          </>
        ) : (
          <>
            <h1>Confirm your subscription</h1>
            <p>Press the button to start receiving field notes from Nseya Group Construction, about once a month.</p>
            <form action={confirmFromForm} style={{ margin: "24px 0" }}>
              <input type="hidden" name="token" value={token} />
              <button type="submit" className="btn">Confirm my subscription</button>
            </form>
          </>
        )}
        <Link className="link-arrow" href="/">Back to the home page</Link>
      </div>
    </section>
  );
}
